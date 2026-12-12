import type { Appearance, ArtistStat, EventType, FeeRange, Tier } from '@/lib/types';

/* ---- Constants (demo estimates, PLAN.md §8.1) ---- */
export const LISTENER_TIER_LIMITS = [20_000, 100_000, 500_000] as const; // < 20k → 1, < 100k → 2, < 500k → 3, else 4
export const BASE_RANGE: Record<Tier, { min: number; max: number }> = {
  1: { min: 500, max: 1_500 },
  2: { min: 1_500, max: 5_000 },
  3: { min: 5_000, max: 15_000 },
  4: { min: 15_000, max: 40_000 },
};
export const EVENT_MULTIPLIER: Record<EventType, number> = {
  zilele_orasului: 1.0,
  festival: 1.0,
  corporate: 1.3,
  privat: 1.2,
  club: 0.5,
};
export const TIER_LABEL: Record<Tier, string> = {
  1: 'Nivel 1 · emergent',
  2: 'Nivel 2 · în ascensiune',
  3: 'Nivel 3 · cunoscut',
  4: 'Nivel 4 · headliner',
};

export const round100 = (n: number) => Math.round(n / 100) * 100;

export function latestStat(stats: ArtistStat[]): ArtistStat | null {
  if (stats.length === 0) return null;
  return [...stats].sort((a, b) => a.recorded_at.localeCompare(b.recorded_at))[stats.length - 1]!;
}

export function artistTier(input: { stats: ArtistStat[]; appearances: Appearance[] }): Tier {
  const latest = latestStat(input.stats);
  if (latest) {
    const l = latest.monthly_listeners;
    if (l < LISTENER_TIER_LIMITS[0]) return 1;
    if (l < LISTENER_TIER_LIMITS[1]) return 2;
    if (l < LISTENER_TIER_LIMITS[2]) return 3;
    return 4;
  }
  const festivals = input.appearances.filter((a) => a.event_type === 'festival').length;
  if (festivals === 0) return 1;
  if (festivals <= 2) return 2;
  if (festivals <= 5) return 3;
  return 4;
}

export function feeRange(tier: Tier, eventType: EventType): FeeRange {
  const base = BASE_RANGE[tier];
  const mult = EVENT_MULTIPLIER[eventType];
  return { min_eur: round100(base.min * mult), max_eur: round100(base.max * mult), tier, is_estimate: true };
}
