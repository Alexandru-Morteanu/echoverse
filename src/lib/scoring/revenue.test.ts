import { describe, expect, it } from 'vitest';
import { feeRange } from './fees';
import { clampCount, countsFromAppearances, emptyCounts, estimateRevenue, streamingYearly } from './revenue';

describe('clampCount', () => {
  it.each([[-3, 0], [0, 0], [2.7, 2], [NaN, 0], [Infinity, 0], [500, 100], [12, 12]])('%d → %d', (n, out) => {
    expect(clampCount(n)).toBe(out);
  });
});

describe('countsFromAppearances', () => {
  const now = new Date('2026-12-12T10:00:00Z');
  it('counts only the last 12 months, per type', () => {
    const counts = countsFromAppearances(
      [
        { event_type: 'festival', date: '2026-07-01' },
        { event_type: 'festival', date: '2026-08-15' },
        { event_type: 'club', date: '2026-12-12' },
        { event_type: 'club', date: '2026-12-13' }, // future
        { event_type: 'corporate', date: '2025-12-12' }, // exactly one year ago → excluded
        { event_type: 'privat', date: '2025-12-13' },
        { event_type: 'zilele_orasului', date: '2024-09-01' },
      ],
      now,
    );
    expect(counts).toEqual({ zilele_orasului: 0, corporate: 0, privat: 1, club: 1, festival: 2 });
  });
  it('returns zeros for no appearances', () => {
    expect(countsFromAppearances([], now)).toEqual(emptyCounts());
  });
});

describe('streamingYearly', () => {
  it('returns null for empty / invalid input', () => {
    expect(streamingYearly(null)).toBeNull();
    expect(streamingYearly(0)).toBeNull();
    expect(streamingYearly(-5)).toBeNull();
  });
  it('multiplies by 12 months and per-stream range', () => {
    expect(streamingYearly(100_000)).toEqual({ min: 2_400, max: 4_800 });
  });
});

describe('estimateRevenue', () => {
  it('sums count × feeRange per type', () => {
    const est = estimateRevenue({ tier: 2, counts: { festival: 2, club: 4 } });
    const f = feeRange(2, 'festival');
    const c = feeRange(2, 'club');
    expect(est.live).toEqual({ min: 2 * f.min_eur + 4 * c.min_eur, max: 2 * f.max_eur + 4 * c.max_eur });
    expect(est.events).toBe(6);
    expect(est.streaming).toBeNull();
    expect(est.total).toEqual(est.live);
    expect(est.rows).toHaveLength(5);
    expect(est.rows.find((r) => r.eventType === 'corporate')).toMatchObject({ count: 0, min: 0, max: 0 });
  });
  it('adds streaming to the total', () => {
    const est = estimateRevenue({ tier: 1, counts: { corporate: 1 }, monthlyStreams: 100_000 });
    const fee = feeRange(1, 'corporate');
    expect(est.total).toEqual({ min: fee.min_eur + 2_400, max: fee.max_eur + 4_800 });
  });
  it('is zero with no events and no streams', () => {
    expect(estimateRevenue({ tier: 4, counts: {} }).total).toEqual({ min: 0, max: 0 });
  });
  it('clamps invalid counts', () => {
    const est = estimateRevenue({ tier: 3, counts: { club: -2, festival: 1000 } });
    expect(est.rows.find((r) => r.eventType === 'club')!.count).toBe(0);
    expect(est.rows.find((r) => r.eventType === 'festival')!.count).toBe(100);
  });
});
