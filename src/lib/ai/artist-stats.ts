import 'server-only';
import { fold } from '@/lib/scoring/genre';

/**
 * Audience numbers from official sources, ported from soundbridge-radar (radar/identity.py + radar/stats.py):
 * Wikidata gives the artist's YouTube channel and Spotify ids (and debut year), then the YouTube Data API
 * (YOUTUBE_API_KEY) and the Spotify Web API (SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET) give the numbers.
 * Every key is optional; whatever is missing stays null and the score leaves it out.
 */

const UA = 'SoundBridge/1.0 (hackathon demo; artist profile auto-fill)';
const TIMEOUT = 8_000;
const WD_API = 'https://www.wikidata.org/w/api.php';
const MUSIC_WORDS = ['cantaret', 'cantareata', 'trupa', 'formatie', 'muzician', 'rapper', 'dj', 'producator', 'compozitor',
  'solist', 'interpret', 'band', 'singer', 'musician', 'musical group', 'rock', 'pop', 'hip hop', 'manele', 'folk', 'muzica'];
const GROUP_TYPES = new Set(['Q215380', 'Q2088357', 'Q5741069']);

export interface ArtistStats {
  wikidata: string | null;
  debut_year: number | null;
  youtube_subscribers: number | null;
  youtube_recent_median_views: number | null;
  spotify_followers: number | null;
  spotify_popularity: number | null;
}

type Claims = Record<string, { mainsnak?: { datavalue?: { value?: unknown } } }[]>;
interface Entity { id: string; claims?: Claims }

async function getJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, { ...init, headers: { 'User-Agent': UA, ...init.headers }, signal: AbortSignal.timeout(TIMEOUT) });
  if (!res.ok) throw new Error(`${new URL(url).host} ${res.status}`);
  return (await res.json()) as T;
}

function claimValues(entity: Entity, pid: string): unknown[] {
  return (entity.claims?.[pid] ?? []).map((c) => {
    const v = c.mainsnak?.datavalue?.value;
    if (v && typeof v === 'object') {
      const o = v as { id?: string; time?: string };
      return o.id ?? o.time ?? null;
    }
    return v ?? null;
  }).filter((v) => v !== null);
}

const yearOf = (time: unknown) => {
  const m = typeof time === 'string' ? /^[+]?(\d{4})/.exec(time) : null;
  return m ? Number(m[1]) : null;
};

async function findWikidata(name: string): Promise<Entity | null> {
  const qs = (p: Record<string, string>) => `${WD_API}?${new URLSearchParams({ ...p, format: 'json', origin: '*' })}`;
  const search = await getJson<{ search?: { id: string; description?: string }[] }>(
    qs({ action: 'wbsearchentities', search: name, language: 'ro', uselang: 'ro', type: 'item', limit: '7' }),
  );
  const candidates = search.search ?? [];
  if (!candidates.length) return null;
  const { entities = {} } = await getJson<{ entities?: Record<string, Entity> }>(
    qs({ action: 'wbgetentities', ids: candidates.map((c) => c.id).join('|'), props: 'claims' }),
  );
  let best: Entity | null = null;
  let bestScore = 0;
  for (const c of candidates) {
    const e = entities[c.id];
    if (!e) continue;
    let score = 0;
    if (['P434', 'P1902', 'P1953'].some((p) => e.claims?.[p])) score += 3;
    const desc = ` ${fold(c.description)} `;
    if (MUSIC_WORDS.some((w) => desc.includes(` ${w} `))) score += 2;
    if (['P27', 'P495', 'P17'].some((p) => claimValues(e, p).includes('Q218'))) score += 1;
    const kinds = claimValues(e, 'P31');
    if (kinds.includes('Q5') || kinds.some((k) => GROUP_TYPES.has(String(k)))) score += 1;
    if (score > bestScore) { best = e; bestScore = score; }
  }
  return bestScore >= 3 ? best : null;
}

const int = (v: unknown) => (v === undefined || v === null || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null);

function isoDurationS(value: string | undefined): number | null {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value ?? '');
  if (!m || !m.slice(1).some(Boolean)) return null;
  const [d, h, min, s] = m.slice(1).map((g) => Number(g ?? 0));
  return d * 86400 + h * 3600 + min * 60 + s;
}

async function youtube(channelId: string, key: string) {
  const yt = <T,>(path: string, p: Record<string, string>) =>
    getJson<T>(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(p)}`, { headers: { 'X-goog-api-key': key } });
  const { items = [] } = await yt<{ items?: { statistics?: Record<string, string | boolean>; contentDetails?: { relatedPlaylists?: { uploads?: string } } }[] }>(
    'channels', { part: 'statistics,contentDetails', id: channelId },
  );
  const ch = items[0];
  if (!ch) return { subscribers: null, median: null };
  const subscribers = ch.statistics?.hiddenSubscriberCount ? null : int(ch.statistics?.subscriberCount);
  const uploads = ch.contentDetails?.relatedPlaylists?.uploads;
  let median: number | null = null;
  if (uploads) {
    // Last 10 real videos: no Shorts (< 90 s), none younger than 14 days (as in radar/stats.py).
    const pl = await yt<{ items?: { contentDetails?: { videoId?: string } }[] }>('playlistItems', { part: 'contentDetails', playlistId: uploads, maxResults: '50' });
    const ids = (pl.items ?? []).map((i) => i.contentDetails?.videoId).filter(Boolean);
    if (ids.length) {
      const vids = await yt<{ items?: { statistics?: { viewCount?: string }; contentDetails?: { duration?: string }; snippet?: { publishedAt?: string } }[] }>(
        'videos', { part: 'statistics,contentDetails,snippet', id: ids.join(',') },
      );
      const cutoff = Date.now() - 14 * 86_400_000;
      const views = (vids.items ?? [])
        .map((v) => ({ views: int(v.statistics?.viewCount), dur: isoDurationS(v.contentDetails?.duration), at: Date.parse(v.snippet?.publishedAt ?? '') }))
        .filter((v) => v.views !== null && v.dur !== null && v.dur >= 90 && v.at <= cutoff)
        .sort((a, b) => b.at - a.at)
        .slice(0, 10)
        .map((v) => v.views as number)
        .sort((a, b) => a - b);
      if (views.length) {
        const mid = Math.floor(views.length / 2);
        median = views.length % 2 ? views[mid] : Math.floor((views[mid - 1] + views[mid]) / 2);
      }
    }
  }
  return { subscribers, median };
}

async function spotify(artistId: string, clientId: string, secret: string) {
  const token = await getJson<{ access_token: string }>('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { Authorization: `Basic ${Buffer.from(`${clientId}:${secret}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  const a = await getJson<{ followers?: { total?: number }; popularity?: number }>(`https://api.spotify.com/v1/artists/${artistId}`, {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  // New Spotify apps (Development Mode) no longer get followers/popularity: they stay null, not 0.
  return { followers: int(a.followers?.total), popularity: typeof a.popularity === 'number' ? a.popularity : null };
}

const warn = (what: string, err: unknown) => console.warn(`[ai] artist_stats: ${what} failed`, err instanceof Error ? err.message : err);

export async function fetchArtistStats(name: string): Promise<ArtistStats> {
  const out: ArtistStats = { wikidata: null, debut_year: null, youtube_subscribers: null, youtube_recent_median_views: null, spotify_followers: null, spotify_popularity: null };
  let entity: Entity | null = null;
  try {
    entity = await findWikidata(name);
  } catch (err) {
    warn('wikidata', err);
  }
  if (!entity) return out;
  out.wikidata = entity.id;
  out.debut_year = yearOf(claimValues(entity, 'P2031')[0] ?? claimValues(entity, 'P571')[0]);
  const channel = claimValues(entity, 'P2397')[0];
  const spotifyId = claimValues(entity, 'P1902')[0];
  const { YOUTUBE_API_KEY: yk, SPOTIFY_CLIENT_ID: sid, SPOTIFY_CLIENT_SECRET: ss } = process.env;
  await Promise.all([
    yk && typeof channel === 'string'
      ? youtube(channel, yk).then((r) => { out.youtube_subscribers = r.subscribers; out.youtube_recent_median_views = r.median; }, (e) => warn('youtube', e))
      : null,
    sid && ss && typeof spotifyId === 'string'
      ? spotify(spotifyId, sid, ss).then((r) => { out.spotify_followers = r.followers; out.spotify_popularity = r.popularity; }, (e) => warn('spotify', e))
      : null,
  ]);
  return out;
}
