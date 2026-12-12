import type { Appearance, EventType, Tier } from '@/lib/types';
import { feeRange } from './fees';

/* Pure math for the artist revenue estimator (PLAN.md §2.2). All outputs are estimates. */

export const EVENT_TYPES: readonly EventType[] = ['zilele_orasului', 'corporate', 'privat', 'club', 'festival'];
export const MAX_EVENTS_PER_TYPE = 100;
/** Demo per-stream payout range in EUR (blended platform average, estimate). */
export const PER_STREAM_EUR = { min: 0.002, max: 0.004 } as const;

export type EventCounts = Record<EventType, number>;

export interface RevenueRow { eventType: EventType; count: number; unitMin: number; unitMax: number; min: number; max: number }
export interface RevenueEstimate {
  rows: RevenueRow[];
  live: { min: number; max: number };
  streaming: { min: number; max: number } | null;
  total: { min: number; max: number };
  events: number;
}

export function emptyCounts(): EventCounts {
  return { zilele_orasului: 0, corporate: 0, privat: 0, club: 0, festival: 0 };
}

/** Normalizes a user-entered count: non-negative integer, capped. */
export function clampCount(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(MAX_EVENTS_PER_TYPE, Math.floor(n));
}

/** Counts appearances per type within the 12 months before `now` (inclusive of today). */
export function countsFromAppearances(appearances: Pick<Appearance, 'event_type' | 'date'>[], now: Date): EventCounts {
  const end = now.toISOString().slice(0, 10);
  const startDate = new Date(now);
  startDate.setUTCFullYear(startDate.getUTCFullYear() - 1);
  const start = startDate.toISOString().slice(0, 10);
  const counts = emptyCounts();
  for (const a of appearances) {
    const d = a.date.slice(0, 10);
    if (d > start && d <= end && a.event_type in counts) counts[a.event_type] += 1;
  }
  return counts;
}

export function streamingYearly(monthlyStreams: number | null | undefined): { min: number; max: number } | null {
  if (monthlyStreams === null || monthlyStreams === undefined || !Number.isFinite(monthlyStreams) || monthlyStreams <= 0) return null;
  const yearly = monthlyStreams * 12;
  return { min: Math.round(yearly * PER_STREAM_EUR.min), max: Math.round(yearly * PER_STREAM_EUR.max) };
}

export function estimateRevenue(input: { tier: Tier; counts: Partial<EventCounts>; monthlyStreams?: number | null }): RevenueEstimate {
  const rows = EVENT_TYPES.map((eventType): RevenueRow => {
    const count = clampCount(input.counts[eventType] ?? 0);
    const fee = feeRange(input.tier, eventType);
    return { eventType, count, unitMin: fee.min_eur, unitMax: fee.max_eur, min: count * fee.min_eur, max: count * fee.max_eur };
  });
  const live = rows.reduce((acc, r) => ({ min: acc.min + r.min, max: acc.max + r.max }), { min: 0, max: 0 });
  const streaming = streamingYearly(input.monthlyStreams);
  const total = { min: live.min + (streaming?.min ?? 0), max: live.max + (streaming?.max ?? 0) };
  return { rows, live, streaming, total, events: rows.reduce((s, r) => s + r.count, 0) };
}
