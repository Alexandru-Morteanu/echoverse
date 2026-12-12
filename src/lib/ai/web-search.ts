import 'server-only';

/** Google results through Serper (SERPER_API_KEY), as in soundbridge-radar (radar/search.py). Empty without a key. */

export interface Snippet { title: string; snippet: string; url: string; date: string | null }

async function serperSearch(query: string, key: string): Promise<Snippet[]> {
  const res = await fetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: { 'X-API-KEY': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: query, gl: 'ro', hl: 'ro', num: 10 }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Serper ${res.status}`);
  const data = (await res.json()) as { organic?: { title?: string; link?: string; snippet?: string; date?: string }[] };
  return (data.organic ?? [])
    .filter((r) => r.link)
    .map((r) => ({ title: r.title ?? '', snippet: r.snippet ?? '', url: r.link!, date: r.date ?? null }));
}

export const hasWebSearch = () => !!process.env.SERPER_API_KEY;

/** Runs the queries in parallel; failed queries are logged and skipped; results are de-duplicated by URL. */
export async function webSearch(queries: string[], kind: string): Promise<Snippet[]> {
  const key = process.env.SERPER_API_KEY;
  if (!key) return [];
  const settled = await Promise.allSettled(queries.map((q) => serperSearch(q, key)));
  const seen = new Set<string>();
  const out: Snippet[] = [];
  for (const r of settled) {
    if (r.status === 'rejected') {
      console.warn(`[ai] ${kind}: search failed`, r.reason instanceof Error ? r.reason.message : r.reason);
      continue;
    }
    for (const s of r.value) if (!seen.has(s.url)) { seen.add(s.url); out.push(s); }
  }
  return out;
}

/** Social networks, streaming and platforms the radar never reads (radar/search.py BLOCKED_DOMAINS). */
const BLOCKED = ['facebook.com', 'instagram.com', 'tiktok.com', 'x.com', 'twitter.com', 'youtube.com', 'youtu.be', 'viberate.com',
  'bandsintown.com', 'songkick.com', 'setlist.fm', 'spotify.com', 'music.apple.com', 'deezer.com', 'soundcloud.com',
  'linkedin.com', 'pinterest.com', 'threads.net', 'shazam.com'];

export function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export const isBlocked = (host: string) => BLOCKED.some((d) => host === d || host.endsWith(`.${d}`));
