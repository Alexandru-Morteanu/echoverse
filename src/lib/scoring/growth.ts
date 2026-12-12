import type { ArtistStat, GrowthResult, Song, Trajectory } from '@/lib/types';

/* ---- Constants (PLAN.md §8.2) ---- */
export const GROWTH_WEIGHTS = { listeners: 0.35, social: 0.2, engagement: 0.15, consistency: 0.2, releases: 0.1 } as const;
export const MIN_SNAPSHOTS = 3;
export const TRAJECTORY_LABEL: Record<Trajectory, string> = {
  emergent: 'Emergent',
  in_crestere: 'În creștere',
  consacrat: 'Consacrat',
  in_scadere: 'În scădere',
};

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const pctChange = (prev: number, last: number) => (prev === 0 ? 0 : ((last - prev) / prev) * 100);
const growthToScore = (g: number) => clamp(((g + 50) / 150) * 100);
const social = (s: ArtistStat) => s.instagram_followers + s.tiktok_followers + s.youtube_subscribers;

/** @param now reference date for "last 12 months" (injectable for tests) */
export function computeGrowth(stats: ArtistStat[], songs: Song[], now: Date = new Date()): GrowthResult | null {
  if (stats.length < MIN_SNAPSHOTS) return null;
  const s = [...stats].sort((a, b) => a.recorded_at.localeCompare(b.recorded_at));
  const last = s[s.length - 1]!;
  const prev = s[s.length - 2]!;

  const g = pctChange(prev.monthly_listeners, last.monthly_listeners);
  const listeners = growthToScore(g);
  const socialScore = growthToScore(pctChange(social(prev), social(last)));
  const engagement = clamp((last.engagement_rate / 10) * 100);

  let positive = 0;
  for (let i = 1; i < s.length; i++) if (s[i]!.monthly_listeners > s[i - 1]!.monthly_listeners) positive++;
  const consistency = (positive / (s.length - 1)) * 100;

  const yearAgo = new Date(now);
  yearAgo.setFullYear(yearAgo.getFullYear() - 1);
  const recentSongs = songs.filter((x) => new Date(x.release_date) >= yearAgo && new Date(x.release_date) <= now).length;
  const releases = (Math.min(recentSongs, 6) / 6) * 100;

  const score = Math.round(
    GROWTH_WEIGHTS.listeners * listeners +
      GROWTH_WEIGHTS.social * socialScore +
      GROWTH_WEIGHTS.engagement * engagement +
      GROWTH_WEIGHTS.consistency * consistency +
      GROWTH_WEIGHTS.releases * releases,
  );

  let trajectory: Trajectory;
  if (g >= 15) trajectory = 'in_crestere';
  else if (g <= -10) trajectory = 'in_scadere';
  else if (last.monthly_listeners >= 200_000) trajectory = 'consacrat';
  else trajectory = 'emergent';

  const data_gaps: string[] = [];
  if (recentSongs === 0) data_gaps.push('Nicio piesă lansată în ultimele 12 luni');
  if (s.length < 6) data_gaps.push(`Doar ${s.length} luni de statistici (recomandat: 6)`);
  if (social(last) === 0) data_gaps.push('Lipsesc datele de social media');

  return {
    score,
    trajectory,
    components: {
      listeners: Math.round(listeners),
      social: Math.round(socialScore),
      engagement: Math.round(engagement),
      consistency: Math.round(consistency),
      releases: Math.round(releases),
    },
    listeners_growth_pct: Math.round(g * 10) / 10,
    data_gaps,
  };
}
