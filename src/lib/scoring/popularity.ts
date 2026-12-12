import type { EventType } from '@/lib/types';
import { fold } from './genre';

/**
 * Popularity score 0–100, ported from soundbridge-radar (radar/popularity.py, METHOD_VERSION 1).
 *
 *   Popularity = 0.35·Streaming + 0.30·Live + 0.15·Social + 0.10·Press + 0.10·Longevity
 *
 * Raw numbers go on a log scale between fixed anchors, so the score does not move when artists are added.
 * A component with no data is left out and the weights are spread over the rest; `coverage` says what was missing.
 * Every input is a real number (API, app data, web search); nothing is estimated by the AI.
 */

export const WEIGHTS = { streaming: 0.35, live: 0.3, social: 0.15, press: 0.1, longevity: 0.1 } as const;
export type ComponentKey = keyof typeof WEIGHTS;

export const COMPONENT_LABELS: Record<ComponentKey, string> = {
  streaming: 'Streaming', live: 'Live', social: 'Social', press: 'Press', longevity: 'Longevity',
};

const ANCHORS = {
  spotify_monthly_listeners: [1_000, 3_000_000],
  spotify_followers: [1_000, 2_000_000],
  youtube_subscribers: [1_000, 3_000_000],
  youtube_recent_median_views: [1_000, 5_000_000],
  instagram_followers: [1_000, 2_000_000],
  tiktok_followers: [1_000, 2_000_000],
  shows_per_year: [1, 60],
  audience_per_year: [2_000, 500_000],
  counties: [1, 30],
  press_domains: [1, 100],
} as const satisfies Record<string, readonly [number, number]>;

const LIVE_WINDOW_YEARS = 3;
const DEFAULT_ROLE_WEIGHT = 0.5; // the app does not store the role (headliner, line-up…)

const BIG_CITIES = new Set([
  'București', 'Cluj-Napoca', 'Timișoara', 'Iași', 'Constanța', 'Craiova', 'Brașov', 'Galați', 'Ploiești',
  'Oradea', 'Brăila', 'Arad', 'Pitești', 'Sibiu', 'Bacău', 'Târgu Mureș', 'Baia Mare', 'Buzău', 'Botoșani',
  'Satu Mare', 'Râmnicu Vâlcea', 'Suceava', 'Chișinău',
].map(fold));

/** Typical audience (big city, small town) when the press gives no number; same values as the radar. */
export type LiveEventType = EventType | 'own_concert' | 'other';
const EVENT_AUDIENCE: Record<LiveEventType, [number, number]> = {
  zilele_orasului: [15_000, 4_000],
  festival: [10_000, 5_000],
  own_concert: [2_500, 1_000],
  club: [400, 300],
  corporate: [300, 300],
  privat: [300, 300],
  other: [1_000, 600],
};

export function logScale(value: number | null | undefined, low: number, high: number): number | null {
  if (value === null || value === undefined) return null;
  if (value <= low) return 0;
  if (value >= high) return 100;
  return Math.round(1000 * (Math.log10(value) - Math.log10(low)) / (Math.log10(high) - Math.log10(low))) / 10;
}

const mean = (values: (number | null)[]): number | null => {
  const present = values.filter((v): v is number => v !== null);
  return present.length ? Math.round((10 * present.reduce((a, b) => a + b, 0)) / present.length) / 10 : null;
};

export interface PopularityInputs {
  spotify_monthly_listeners?: number | null;
  spotify_followers?: number | null;
  spotify_popularity?: number | null;
  youtube_subscribers?: number | null;
  youtube_recent_median_views?: number | null;
  instagram_followers?: number | null;
  tiktok_followers?: number | null;
  press_domains?: number | null;
  debut_year?: number | null;
  appearances: { date: string; event_type: LiveEventType; city: string; county: string | null }[];
}

export interface Popularity {
  score: number | null;
  level: string | null;
  components: Record<ComponentKey, number | null>;
  missing: ComponentKey[];
  weightPct: number;
}

const ANCHOR = (key: keyof typeof ANCHORS, v: number | null | undefined) => logScale(v, ANCHORS[key][0], ANCHORS[key][1]);

function live(appearances: PopularityInputs['appearances'], today: Date): number | null {
  const start = new Date(today);
  start.setFullYear(start.getFullYear() - LIVE_WINDOW_YEARS);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const window = appearances.filter((a) => a.date >= iso(start) && a.date <= iso(today));
  if (!window.length) return null;
  const audience = window.reduce((sum, a) => {
    const [big, small] = EVENT_AUDIENCE[a.event_type] ?? [1_000, 600];
    return sum + (BIG_CITIES.has(fold(a.city)) ? big : small);
  }, 0);
  const counties = new Set(window.map((a) => a.county).filter(Boolean)).size;
  return mean([
    ANCHOR('shows_per_year', window.length / LIVE_WINDOW_YEARS),
    ANCHOR('audience_per_year', Math.round(audience / LIVE_WINDOW_YEARS)),
    counties ? ANCHOR('counties', counties) : 0,
    DEFAULT_ROLE_WEIGHT * 100,
  ]);
}

function longevity(inp: PopularityInputs, today: Date): number | null {
  const year = today.getFullYear();
  const parts: (number | null)[] = [];
  if (inp.debut_year) parts.push(Math.round(Math.min(Math.max(year - inp.debut_year, 0) / 20, 1) * 1000) / 10);
  if (inp.appearances.length) {
    const years = new Set(inp.appearances.map((a) => Number(a.date.slice(0, 4))).filter((y) => y >= year - 4 && y <= year));
    parts.push(Math.round((1000 * years.size) / 5) / 10);
  }
  return mean(parts);
}

export function popularityLevel(score: number | null): string | null {
  if (score === null) return null;
  return score < 25 ? 'emerging' : score < 50 ? 'regional' : score < 75 ? 'national' : 'top national';
}

export function computePopularity(inp: PopularityInputs, today = new Date()): Popularity {
  const components: Record<ComponentKey, number | null> = {
    streaming: mean([
      ANCHOR('spotify_monthly_listeners', inp.spotify_monthly_listeners),
      ANCHOR('spotify_followers', inp.spotify_followers),
      inp.spotify_popularity ?? null,
      ANCHOR('youtube_subscribers', inp.youtube_subscribers),
      ANCHOR('youtube_recent_median_views', inp.youtube_recent_median_views),
    ]),
    live: live(inp.appearances, today),
    social: mean([ANCHOR('instagram_followers', inp.instagram_followers), ANCHOR('tiktok_followers', inp.tiktok_followers)]),
    press: inp.press_domains ? ANCHOR('press_domains', inp.press_domains) : null,
    longevity: longevity(inp, today),
  };
  const keys = Object.keys(WEIGHTS) as ComponentKey[];
  const present = keys.filter((k) => components[k] !== null);
  const total = present.reduce((s, k) => s + WEIGHTS[k], 0);
  const score = present.length
    ? Math.round((10 * present.reduce((s, k) => s + WEIGHTS[k] * (components[k] as number), 0)) / total) / 10
    : null;
  return {
    score,
    level: popularityLevel(score),
    components,
    missing: keys.filter((k) => components[k] === null),
    weightPct: Math.round(100 * total),
  };
}
