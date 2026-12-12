import 'server-only';
import type { Appearance, Artist, ArtistStat, Tier } from '@/lib/types';
import { db } from '@/lib/db/store';
import { artistTier } from '@/lib/scoring/fees';

/** Server-side data assembly shared by AI actions and pages. */
export interface Candidate { artist: Artist; stats: ArtistStat[]; appearances: Appearance[]; tier: Tier }

export function candidateFor(artist: Artist): Candidate {
  const stats = db.artist_stats.filter((s) => s.artist_id === artist.id);
  const appearances = db.appearances.filter((a) => a.artist_id === artist.id);
  return { artist, stats, appearances, tier: artistTier({ stats, appearances }) };
}

export function allCandidates(): Candidate[] {
  return db.artists.map(candidateFor);
}

export function tierOf(artistId: string): Tier {
  const a = db.artists.find((x) => x.id === artistId);
  return a ? candidateFor(a).tier : 1;
}
