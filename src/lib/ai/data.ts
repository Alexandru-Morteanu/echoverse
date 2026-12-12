import 'server-only';
import type { Appearance, Artist, ArtistStat, Tier } from '@/lib/types';
import type { DB } from '@/lib/db/store';
import { artistTier } from '@/lib/scoring/fees';

/**
 * Server-side data assembly shared by AI actions and pages.
 * Takes the loaded DB (from `await getDb()`) so it stays synchronous.
 */
export interface Candidate { artist: Artist; stats: ArtistStat[]; appearances: Appearance[]; tier: Tier }

export function candidateFor(db: DB, artist: Artist): Candidate {
  const stats = db.artist_stats.filter((s) => s.artist_id === artist.id);
  const appearances = db.appearances.filter((a) => a.artist_id === artist.id);
  return { artist, stats, appearances, tier: artistTier({ stats, appearances }) };
}

export function allCandidates(db: DB): Candidate[] {
  return db.artists.map((a) => candidateFor(db, a));
}

export function tierOf(db: DB, artistId: string): Tier {
  const a = db.artists.find((x) => x.id === artistId);
  return a ? candidateFor(db, a).tier : 1;
}
