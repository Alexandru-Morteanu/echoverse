'use server';

import { z } from 'zod';
import type { Result } from '@/lib/types';
import { getMyArtist } from '@/lib/db/queries';
import { allPlaces } from '@/lib/geo';
import { aiJson } from './client';

/**
 * "Completează cu AI" on /artist/profile. Ported from soundbridge-radar (radar/enrich.py):
 * with SERPER_API_KEY, a web search grounds the answer and the city is kept only if it appears in the results;
 * without it, the model answers from its own knowledge and the result is marked as unconfirmed.
 * Nothing is saved here: the form is pre-filled and the artist decides.
 */

export interface AutofillSuggestion {
  bio: string;
  genres: string[];
  city: string | null;
  grounded: boolean;
  sure: boolean;
  note: string;
  sources: { title: string; url: string }[];
}

interface Snippet { title: string; snippet: string; url: string }

const QUERIES = ['"{name}" artist muzică', '"{name}" trupă OR cântăreț OR cântăreață concert'];

const AutofillSchema = z.object({
  is_music_artist: z.enum(['yes', 'no', 'unsure']),
  bio: z.string().max(900),
  genres: z.array(z.string()).max(6),
  city: z.string().nullable(),
  note: z.string().max(400),
});

const INSTRUCTIONS = `Completezi profilul unui artist muzical din România sau Republica Moldova pe platforma SoundBridge.
Primești numele de scenă și, dacă există, rezultatele unei căutări web (titlu, fragment, adresă).
Răspunzi cu JSON: {"is_music_artist": "yes"|"no"|"unsure", "bio": string, "genres": string[], "city": string|null, "note": string}.
Reguli:
1. is_music_artist: "yes" dacă știi sau rezultatele arată un artist ori o trupă cu numele ăsta; "no" dacă numele e altceva; "unsure" altfel.
2. bio: 2–3 propoziții la persoana a III-a, ton neutru, despre stil, debut, piese sau colaborări cunoscute. Când ai rezultate de căutare, folosește DOAR faptele din ele. Fără cifre inventate. Șir gol dacă nu știi nimic sigur.
3. genres: cel mult 3 genuri muzicale, cel principal primul, cu litere mici, în română sau engleză (pop, rock, hip hop, manele, folk, electronic, muzică populară…).
4. city: orașul de origine sau de bază, doar dacă e cunoscut; altfel null.
5. note: o propoziție despre cât de sigur ești și de unde vin informațiile.`;

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

async function serperSearch(query: string, key: string): Promise<Snippet[]> {
  const res = await fetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: { 'X-API-KEY': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: query, gl: 'ro', hl: 'ro', num: 10 }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`Serper ${res.status}`);
  const data = (await res.json()) as { organic?: { title?: string; link?: string; snippet?: string }[] };
  return (data.organic ?? []).filter((r) => r.link).map((r) => ({ title: r.title ?? '', snippet: r.snippet ?? '', url: r.link! }));
}

async function webSnippets(name: string): Promise<Snippet[]> {
  const key = process.env.SERPER_API_KEY;
  if (!key) return [];
  const settled = await Promise.allSettled(QUERIES.map((q) => serperSearch(q.replace('{name}', name), key)));
  const seen = new Set<string>();
  const out: Snippet[] = [];
  for (const r of settled) {
    if (r.status === 'rejected') {
      console.warn('[ai] artist_autofill: search failed', r.reason instanceof Error ? r.reason.message : r.reason);
      continue;
    }
    for (const s of r.value) if (!seen.has(s.url)) { seen.add(s.url); out.push(s); }
  }
  return out.slice(0, 12);
}

export async function autofillArtistProfile(input: { stageName?: string } = {}): Promise<Result<AutofillSuggestion>> {
  const artist = await getMyArtist();
  if (!artist) return { ok: false, error: 'Nu ai un profil de artist' };
  if (!process.env.OPENAI_API_KEY && process.env.AI_CACHE_MODE !== 'cache_only') {
    return { ok: false, error: 'AI-ul nu este configurat pe acest server (lipsește OPENAI_API_KEY).' };
  }
  const name = (input.stageName ?? artist.stage_name).trim();
  if (name.length < 2) return { ok: false, error: 'Completează întâi numele de scenă' };

  const snippets = await webSnippets(name);
  const grounded = snippets.length > 0;
  const res = await aiJson({
    kind: 'artist_autofill',
    input: { name, web_results: grounded ? snippets : 'fără căutare web: răspunde din ce știi și spune în note că nu e confirmat' },
    instructions: INSTRUCTIONS,
    schema: AutofillSchema,
  });
  if (!res) return { ok: false, error: 'AI-ul nu a răspuns. Încearcă din nou peste câteva secunde.' };
  const a = res.data;
  if (a.is_music_artist === 'no') return { ok: false, error: `AI-ul nu a găsit un artist muzical cu numele „${name}”. ${a.note}`.trim() };

  // City: only one of the app's known places; with search, only if it appears in the results (as in radar/enrich.py).
  const text = fold(snippets.map((s) => `${s.title} ${s.snippet}`).join(' '));
  const place = a.city ? allPlaces().find((p) => fold(p.city) === fold(a.city!)) : undefined;
  const city = place && (!grounded || text.includes(fold(place.city))) ? place.city : null;

  return {
    ok: true,
    data: {
      bio: a.bio.trim(),
      genres: [...new Set(a.genres.map((g) => g.trim().toLowerCase()).filter(Boolean))].slice(0, 3),
      city,
      grounded,
      sure: a.is_music_artist === 'yes',
      note: a.note.trim(),
      sources: snippets.slice(0, 5).map(({ title, url }) => ({ title, url })),
    },
  };
}
