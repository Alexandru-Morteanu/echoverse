'use server';

import { z } from 'zod';
import type { Result } from '@/lib/types';
import { getDb } from '@/lib/db';
import { getMyArtist } from '@/lib/db/queries';
import { allPlaces } from '@/lib/geo';
import { fold, primaryGenre } from '@/lib/scoring/genre';
import { computePopularity, type Popularity } from '@/lib/scoring/popularity';
import { fetchArtistStats } from './artist-stats';
import { aiJson } from './client';

/**
 * "Completează cu AI" on /artist/profile. Ported from soundbridge-radar (radar/enrich.py, genre.py, popularity.py):
 * - with SERPER_API_KEY, a web search grounds the answer and the city is kept only if it appears in the results;
 *   without it, the model answers from its own knowledge and the result is marked as unconfirmed;
 * - the primary genre family comes from the genres, the popularity score from real numbers only
 *   (YouTube / Spotify APIs via Wikidata, the app's appearances and stats, press domains in the search results).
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
  genre: { primary: string | null; color: string };
  popularity: Popularity;
}

interface Snippet { title: string; snippet: string; url: string }

const QUERIES = ['"{name}" artist muzică', '"{name}" trupă OR cântăreț OR cântăreață concert'];

/** Not press: social networks, streaming and ticketing platforms. */
const NOT_PRESS = ['facebook.com', 'instagram.com', 'tiktok.com', 'youtube.com', 'spotify.com', 'apple.com', 'deezer.com',
  'soundcloud.com', 'twitter.com', 'x.com', 'linkedin.com', 'wikipedia.org', 'wikidata.org', 'iticket.ro', 'iabilet.ro',
  'eventim.ro', 'bilete.ro', 'shazam.com', 'genius.com', 'last.fm', 'discogs.com', 'musicbrainz.org'];

const AutofillSchema = z.object({
  is_music_artist: z.enum(['yes', 'no', 'unsure']),
  bio: z.string().max(900),
  genres: z.array(z.string()).max(6),
  city: z.string().nullable(),
  debut_year: z.number().int().nullable(),
  note: z.string().max(400),
});

const INSTRUCTIONS = `Completezi profilul unui artist muzical din România sau Republica Moldova pe platforma SoundBridge.
Primești numele de scenă și, dacă există, rezultatele unei căutări web (titlu, fragment, adresă).
Răspunzi cu JSON: {"is_music_artist": "yes"|"no"|"unsure", "bio": string, "genres": string[], "city": string|null, "debut_year": number|null, "note": string}.
Reguli:
1. is_music_artist: "yes" dacă știi sau rezultatele arată un artist ori o trupă cu numele ăsta; "no" dacă numele e altceva; "unsure" altfel.
2. bio: 2–3 propoziții la persoana a III-a, ton neutru, despre stil, debut, piese sau colaborări cunoscute. Când ai rezultate de căutare, folosește DOAR faptele din ele. Fără cifre inventate. Șir gol dacă nu știi nimic sigur.
3. genres: cel mult 3 genuri muzicale, cel principal primul, cu litere mici, în română sau engleză (pop, rock, hip hop, manele, folk, electronic, muzică populară…).
4. city: orașul de origine sau de bază, doar dacă e cunoscut; altfel null.
5. debut_year: anul debutului sau al înființării trupei, doar dacă apare în rezultatele căutării; altfel null.
6. note: o propoziție despre cât de sigur ești și de unde vin informațiile.`;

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
  return out;
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
};

function pressDomains(snippets: Snippet[], name: string): number {
  const n = fold(name);
  const hosts = snippets
    .filter((s) => fold(`${s.title} ${s.snippet}`).includes(n))
    .map((s) => hostOf(s.url))
    .filter((h): h is string => !!h && !NOT_PRESS.some((d) => h === d || h.endsWith(`.${d}`)));
  return new Set(hosts).size;
}

export async function autofillArtistProfile(input: { stageName?: string } = {}): Promise<Result<AutofillSuggestion>> {
  const artist = await getMyArtist();
  if (!artist) return { ok: false, error: 'Nu ai un profil de artist' };
  if (!process.env.OPENAI_API_KEY && process.env.AI_CACHE_MODE !== 'cache_only') {
    return { ok: false, error: 'AI-ul nu este configurat pe acest server (lipsește OPENAI_API_KEY).' };
  }
  const name = (input.stageName ?? artist.stage_name).trim();
  if (name.length < 2) return { ok: false, error: 'Completează întâi numele de scenă' };

  const [snippets, stats, db] = await Promise.all([webSnippets(name), fetchArtistStats(name), getDb()]);
  const grounded = snippets.length > 0;
  const res = await aiJson({
    kind: 'artist_autofill',
    input: { name, web_results: grounded ? snippets.slice(0, 12) : 'fără căutare web: răspunde din ce știi și spune în note că nu e confirmat' },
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
  const genres = [...new Set(a.genres.map((g) => g.trim().toLowerCase()).filter(Boolean))].slice(0, 3);
  const thisYear = new Date().getFullYear();
  const aiDebut = grounded && a.debut_year && a.debut_year >= 1950 && a.debut_year <= thisYear && text.includes(String(a.debut_year)) ? a.debut_year : null;

  // The artist's own data in the app (appearances, stats), when the name is one we know.
  const known = db.artists.find((x) => fold(x.stage_name) === fold(name));
  const appearances = known ? db.appearances.filter((x) => x.artist_id === known.id) : [];
  const latest = known
    ? db.artist_stats.filter((s) => s.artist_id === known.id).sort((x, y) => y.recorded_at.localeCompare(x.recorded_at))[0]
    : undefined;

  const popularity = computePopularity({
    spotify_monthly_listeners: latest?.monthly_listeners ?? null,
    spotify_followers: stats.spotify_followers,
    spotify_popularity: stats.spotify_popularity,
    youtube_subscribers: stats.youtube_subscribers ?? latest?.youtube_subscribers ?? null,
    youtube_recent_median_views: stats.youtube_recent_median_views,
    instagram_followers: latest?.instagram_followers ?? null,
    tiktok_followers: latest?.tiktok_followers ?? null,
    press_domains: pressDomains(snippets, name),
    debut_year: stats.debut_year ?? known?.debut_year ?? aiDebut,
    appearances,
  });
  const genre = primaryGenre(genres.length ? genres : known?.genres ?? []);

  return {
    ok: true,
    data: {
      bio: a.bio.trim(),
      genres,
      city,
      grounded,
      sure: a.is_music_artist === 'yes',
      note: a.note.trim(),
      sources: snippets.slice(0, 5).map(({ title, url }) => ({ title, url })),
      genre: { primary: genre.primary, color: genre.color },
      popularity,
    },
  };
}
