import { describe, expect, it } from 'vitest';
import type { Appearance, ArtistStat, Event } from '@/lib/types';
import { buildSeedData, DEMO_EVENT_ID, NORD_RECORDS_ID, PROTAGONIST_ID } from '@/lib/db/seed-data';
import { artistTier, feeRange } from './fees';
import { computeGrowth } from './growth';
import { artistMatchForLabel, bookingMatch, labelMatchForArtist } from './match';
import { analyzeOfferNumbers } from './negotiation';

const stat = (listeners: number, month: number, extra: Partial<ArtistStat> = {}): ArtistStat => ({
  id: `s${month}`, artist_id: 'a', recorded_at: `2026-${String(month).padStart(2, '0')}-01`, monthly_listeners: listeners, total_streams: 0,
  instagram_followers: 1000, tiktok_followers: 1000, youtube_subscribers: 1000, engagement_rate: 5, ...extra,
});
const festival = (i: number): Appearance => ({
  id: `f${i}`, artist_id: 'a', event_name: 'F', event_type: 'festival', city: 'Sibiu', county: 'Sibiu', lat: 0, lng: 0, date: '2026-07-01', source_url: 'x', source_name: 'x',
});

describe('artistTier', () => {
  it.each([
    [19_999, 1], [20_000, 2], [99_999, 2], [100_000, 3], [499_999, 3], [500_000, 4],
  ])('listeners %i → tier %i', (l, t) => {
    expect(artistTier({ stats: [stat(l, 1)], appearances: [] })).toBe(t);
  });
  it('uses the latest snapshot', () => {
    expect(artistTier({ stats: [stat(600_000, 1), stat(10_000, 2)], appearances: [] })).toBe(1);
  });
  it.each([[0, 1], [1, 2], [2, 2], [3, 3], [5, 3], [6, 4]])('no stats, %i festivals → tier %i', (n, t) => {
    expect(artistTier({ stats: [], appearances: Array.from({ length: n }, (_, i) => festival(i)) })).toBe(t);
  });
});

describe('feeRange', () => {
  it('applies multipliers and rounds to 100', () => {
    expect(feeRange(2, 'zilele_orasului')).toEqual({ min_eur: 1500, max_eur: 5000, tier: 2, is_estimate: true });
    expect(feeRange(2, 'corporate')).toMatchObject({ min_eur: 2000, max_eur: 6500 });
    expect(feeRange(1, 'club')).toMatchObject({ min_eur: 300, max_eur: 800 });
  });
});

describe('computeGrowth', () => {
  it('returns null with < 3 snapshots', () => {
    expect(computeGrowth([stat(1, 1), stat(2, 2)], [])).toBeNull();
  });
  it('computes score and trajectory', () => {
    const r = computeGrowth([stat(100, 1), stat(110, 2), stat(130, 3)], [], new Date('2026-04-01'))!;
    expect(r.listeners_growth_pct).toBeCloseTo(18.2, 1);
    expect(r.trajectory).toBe('in_crestere');
    expect(r.components.consistency).toBe(100);
    expect(r.score).toBeGreaterThan(0);
    expect(r.score).toBeLessThanOrEqual(100);
  });
  it('detects decline and consacrat', () => {
    expect(computeGrowth([stat(300_000, 1), stat(300_000, 2), stat(250_000, 3)], [])!.trajectory).toBe('in_scadere');
    expect(computeGrowth([stat(300_000, 1), stat(300_000, 2), stat(305_000, 3)], [])!.trajectory).toBe('consacrat');
    expect(computeGrowth([stat(1_000, 1), stat(1_000, 2), stat(1_050, 3)], [])!.trajectory).toBe('emergent');
  });
});

describe('analyzeOfferNumbers', () => {
  const base = { tier: 2 as const, eventType: 'zilele_orasului' as const, platformEvents: [] as Event[] };
  it('verdict boundaries', () => {
    // range 1500–5000; 0.85 × 1500 = 1275
    expect(analyzeOfferNumbers({ ...base, offerFeeEur: 1274 }).verdict).toBe('sub_piata');
    expect(analyzeOfferNumbers({ ...base, offerFeeEur: 1275 }).verdict).toBe('corect');
    expect(analyzeOfferNumbers({ ...base, offerFeeEur: 5000 }).verdict).toBe('corect');
    expect(analyzeOfferNumbers({ ...base, offerFeeEur: 5001 }).verdict).toBe('peste_piata');
  });
  it('demo storyline: 1.200 € → sub_piata, counter 3.300 €', () => {
    const r = analyzeOfferNumbers({ ...base, offerFeeEur: 1200 });
    expect(r.verdict).toBe('sub_piata');
    expect(r.suggested_counter_eur).toBe(3300);
  });
});

describe('matching on seed data', () => {
  const seed = buildSeedData();
  const candidates = seed.artists.map((artist) => ({
    artist,
    stats: seed.stats.filter((s) => s.artist_id === artist.id),
    appearances: seed.appearances.filter((a) => a.artist_id === artist.id),
  }));
  const demoEvent = seed.events.find((e) => e.id === DEMO_EVENT_ID)!;

  it('booking match returns ≤ 5 sorted results ≥ 40 with Mara in the top 5 (≈ 88)', () => {
    const r = bookingMatch(demoEvent, candidates);
    expect(r.length).toBeLessThanOrEqual(5);
    expect(r.every((m) => m.score >= 40)).toBe(true);
    for (let i = 1; i < r.length; i++) expect(r[i - 1]!.score).toBeGreaterThanOrEqual(r[i]!.score);
    const mara = r.find((m) => m.target_id === PROTAGONIST_ID);
    expect(mara).toBeDefined();
    expect(mara!.score).toBe(88);
  });

  it('Mara is tier 2 and in_crestere', () => {
    const c = candidates.find((x) => x.artist.id === PROTAGONIST_ID)!;
    expect(artistTier(c)).toBe(2);
    const g = computeGrowth(c.stats, seed.songs.filter((s) => s.artist_id === PROTAGONIST_ID))!;
    expect(g.trajectory).toBe('in_crestere');
  });

  it('label match: Nord Records is the best label for Mara; Mara appears in Nord discovery', () => {
    const mara = seed.artists.find((a) => a.id === PROTAGONIST_ID)!;
    const labels = labelMatchForArtist(mara, 2, seed.labels, seed.campaigns);
    expect(labels[0]!.target_id).toBe(NORD_RECORDS_ID);
    const nord = seed.labels.find((l) => l.id === NORD_RECORDS_ID)!;
    const disc = artistMatchForLabel(nord, seed.campaigns, candidates.map((c) => ({ artist: c.artist, tier: artistTier(c) })));
    expect(disc.some((m) => m.target_id === PROTAGONIST_ID)).toBe(true);
  });
});
