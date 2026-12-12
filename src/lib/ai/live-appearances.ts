import 'server-only';
import { z } from 'zod';
import { allPlaces } from '@/lib/geo';
import { fold } from '@/lib/scoring/genre';
import type { LiveEventType } from '@/lib/scoring/popularity';
import { aiJson } from './client';
import { hostOf, isBlocked, webSearch, type Snippet } from './web-search';

/**
 * Concerts and festivals found on the web, a light version of soundbridge-radar (radar/search.py + extract.py):
 * targeted searches, then one AI call that extracts appearances from the result snippets only (pages are not read).
 * Radar rules kept: the evidence quote is copied from the snippet and names the artist; the city and the year
 * must appear in the same result; homonyms and cancelled events are dropped.
 */

export interface FoundAppearance {
  event_name: string;
  event_type: LiveEventType;
  date: string; // YYYY-MM-DD, YYYY-MM or YYYY, as precise as the source
  city: string;
  county: string | null;
  role: 'headliner' | 'special_guest' | 'opening' | 'lineup' | 'unknown';
  status: 'took_place' | 'announced' | 'unknown';
  quote: string;
  source_url: string;
  source_name: string;
}

const TYPE_MAP: Record<string, LiveEventType> = {
  festival: 'festival', local_celebration: 'zilele_orasului', own_concert: 'own_concert', club: 'club', corporate: 'corporate', other: 'other',
};

const ExtractSchema = z.object({
  appearances: z.array(z.object({
    source: z.number().int(),
    is_target_artist: z.enum(['yes', 'no', 'unsure']),
    event_name: z.string().nullable(),
    event_type: z.enum(['festival', 'local_celebration', 'own_concert', 'club', 'corporate', 'other']),
    date: z.string().nullable(),
    city: z.string().nullable(),
    role: z.enum(['headliner', 'special_guest', 'opening', 'lineup', 'unknown']),
    status: z.enum(['took_place', 'announced', 'cancelled', 'postponed', 'unknown']),
    evidence_quote: z.string(),
  })).max(15),
});

const INSTRUCTIONS = `Extragi concertele și aparițiile live ale unui artist muzical din România din rezultatele unei căutări web.
Primești numele artistului și o listă de rezultate numerotate (source, titlu, fragment, adresă, dată). Citești DOAR titlul și fragmentul.
Răspunzi cu JSON: {"appearances": [{"source": number, "is_target_artist": "yes"|"no"|"unsure", "event_name": string|null, "event_type": "festival"|"local_celebration"|"own_concert"|"club"|"corporate"|"other", "date": string|null, "city": string|null, "role": "headliner"|"special_guest"|"opening"|"lineup"|"unknown", "status": "took_place"|"announced"|"cancelled"|"postponed"|"unknown", "evidence_quote": string}]}.
Reguli:
1. Doar evenimentele la care artistul cântă sau apare pe scenă. Ignoră lansări de albume, premii, interviuri și alți artiști.
2. Folosește doar ce scrie în titlu și fragment. Ce lipsește e null sau "unknown". Nu completa din ce știi.
3. is_target_artist: "no" dacă pare altă persoană sau trupă cu același nume, "unsure" dacă nu poți decide.
4. date: AAAA-LL-ZZ, AAAA-LL sau AAAA, cât de precis scrie în rezultat. Null dacă nu apare anul.
5. city: localitatea evenimentului, cum scrie în rezultat. Null dacă nu apare.
6. event_type: "festival"; "local_celebration" pentru zilele orașului sau ale comunei, Revelion în piață, 1 Iunie, 1 Decembrie, rugi; "own_concert" pentru concertul sau turneul artistului; "club"; "corporate"; "other".
7. role: "headliner" (cap de afiș), "special_guest" (invitat special), "opening" (deschidere), "lineup" (doar pe listă), altfel "unknown".
8. status: "took_place" doar dacă textul relatează la trecut; un anunț e "announced"; "cancelled"/"postponed" doar dacă scrie explicit.
9. evidence_quote: copiat caracter cu caracter din titlu sau fragment, maximum 120 de caractere, și conține numele artistului.
11. Cel mult 15 apariții, cele mai recente întâi.
10. Un eveniment care apare în mai multe rezultate se scrie o singură dată. Listă goală dacă nu găsești nimic.`;

const squash = (s: string) => fold(s).replace(/\s+/g, ' ').trim();

export async function findLiveAppearances(name: string): Promise<FoundAppearance[]> {
  const y = new Date().getFullYear();
  const q = (t: string) => t.replace('{name}', name);
  const snippets = (await webSearch([
    q(`"{name}" festival ${y}`), q(`"{name}" festival ${y - 1}`),
    q(`"{name}" concert ${y}`), q(`"{name}" concert ${y - 1}`),
    q('"{name}" "zilele orașului"'), q('"{name}" "cap de afiș"'),
  ], 'live_appearances'))
    .filter((s) => {
      const host = hostOf(s.url);
      return host && !isBlocked(host) && squash(`${s.title} ${s.snippet}`).includes(squash(name));
    })
    .slice(0, 18);
  if (!snippets.length) return [];

  const res = await aiJson({
    kind: 'live_appearances',
    input: {
      name,
      today: new Date().toISOString().slice(0, 10),
      results: snippets.map((s, i) => ({ source: i, title: s.title, snippet: s.snippet, date: s.date, site: hostOf(s.url) })),
    },
    instructions: INSTRUCTIONS,
    schema: ExtractSchema,
  });
  if (!res) return [];
  return validate(res.data.appearances, snippets, name, y);
}

function validate(found: z.infer<typeof ExtractSchema>['appearances'], snippets: Snippet[], name: string, year: number): FoundAppearance[] {
  const out: FoundAppearance[] = [];
  const seen = new Set<string>();
  for (const a of found) {
    const s = snippets[a.source];
    if (!s || a.is_target_artist !== 'yes' || a.status === 'cancelled' || a.status === 'postponed' || !a.city || !a.date) continue;
    const text = squash(`${s.title} ${s.snippet}`);
    const quote = squash(a.evidence_quote.replace(/\.\.\.|…/g, ' '));
    if (!quote || !text.includes(quote) || !quote.includes(squash(name))) continue; // quote must be real and name the artist
    if (!text.includes(squash(a.city))) continue;
    const m = /^(\d{4})(-\d{2})?(-\d{2})?$/.exec(a.date.trim());
    if (!m) continue;
    const y = Number(m[1]);
    const anywhere = `${s.title} ${s.snippet} ${s.date ?? ''} ${s.url}`;
    if (y < year - 5 || y > year + 1 || !anywhere.includes(m[1])) continue;
    const place = matchPlace(a.city);
    const city = place?.city ?? a.city.trim();
    const key = `${squash(city)}|${a.date.slice(0, 7)}|${a.event_type}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      event_name: a.event_name?.trim() || s.title,
      event_type: TYPE_MAP[a.event_type] ?? 'other',
      date: a.date.trim(),
      city,
      county: place?.county ?? null,
      role: a.role,
      status: a.status === 'unknown' ? 'unknown' : a.status,
      quote: a.evidence_quote.trim(),
      source_url: s.url,
      source_name: hostOf(s.url) ?? s.url,
    });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

/** "Timisoara" → Timișoara, "Cluj" → Cluj-Napoca. */
function matchPlace(city: string) {
  const c = squash(city);
  const places = allPlaces();
  return places.find((p) => squash(p.city) === c) ?? places.find((p) => squash(p.city).startsWith(`${c} `)) ?? null;
}

/** A full date for the score's time window: month → mid-month, year → mid-year. */
export const scoreDate = (d: string) => (d.length === 4 ? `${d}-07-01` : d.length === 7 ? `${d}-15` : d);
