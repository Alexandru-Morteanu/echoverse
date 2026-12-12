import { describe, expect, it } from 'vitest';
import { familiesOf, primaryGenre } from './genre';
import { computePopularity, logScale, popularityLevel } from './popularity';

describe('primaryGenre (port of radar/genre.py)', () => {
  it('compound genre goes to the last word', () => {
    expect(familiesOf('pop rock')[0]).toBe('rock');
    expect(familiesOf('indie pop')[0]).toBe('pop');
    expect(familiesOf('rhythm and blues')[0]).toBe('r&b');
    expect(familiesOf('indie')[0]).toBe('indie / alternative');
  });
  it('The Motans genres vote pop first, like the radar profile', () => {
    const g = primaryGenre(['pop', 'pop-rock', 'R&B', 'indie pop']);
    expect(g.primary).toBe('pop');
    expect(g.families.slice(0, 3)).toEqual([
      { family: 'pop', votes: 6.5 }, { family: 'rock', votes: 3 }, { family: 'r&b', votes: 2 },
    ]);
  });
  it('unknown genres give no family and a neutral colour', () => {
    expect(primaryGenre(['xyz']).primary).toBeNull();
  });
});

describe('computePopularity (port of radar/popularity.py)', () => {
  it('log scale matches the radar anchors', () => {
    expect(logScale(613_000, 1_000, 3_000_000)).toBe(80.2);
    expect(logScale(413_815, 1_000, 5_000_000)).toBe(70.7);
    expect(logScale(500, 1_000, 3_000_000)).toBe(0);
    expect(logScale(null, 1, 2)).toBeNull();
  });
  it('missing components are left out and weights re-spread', () => {
    const p = computePopularity({ youtube_subscribers: 613_000, youtube_recent_median_views: 413_815, appearances: [] });
    expect(p.components.streaming).toBe(75.5); // same as the radar's The Motans profile
    expect(p.score).toBe(75.5);
    expect(p.missing).toEqual(['live', 'social', 'press', 'longevity']);
    expect(p.weightPct).toBe(35);
  });
  it('no data → no score', () => {
    const p = computePopularity({ appearances: [] });
    expect(p.score).toBeNull();
    expect(p.level).toBeNull();
  });
  it('levels', () => {
    expect(popularityLevel(10)).toBe('emerging');
    expect(popularityLevel(64.2)).toBe('national');
    expect(popularityLevel(80)).toBe('top national');
  });
});
