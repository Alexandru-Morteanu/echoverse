import { describe, expect, it } from 'vitest';
import { buildSeedData, PROTAGONIST_ID } from '@/lib/db/seed-data';
import { artistContracts, contractTotals } from './contracts';

const db = buildSeedData();
const TODAY = '2026-12-12';

describe('artist contracts', () => {
  const contracts = artistContracts(db, PROTAGONIST_ID, TODAY);

  it('only accepted applications with a fee count, sorted by date', () => {
    expect(contracts).toHaveLength(6);
    expect(contracts.map((c) => c.date)).toEqual([...contracts.map((c) => c.date)].sort());
    expect(contracts.every((c) => c.fee_eur > 0)).toBe(true);
  });

  it('splits earned (past) and confirmed (upcoming) money', () => {
    const t = contractTotals(contracts);
    expect(t.earned).toBe(2_200 + 3_500 + 2_800 + 900);
    expect(t.confirmed).toBe(700 + 2_400);
    expect(t.byMonth[0]!.month).toBe('2026-06');
    expect(t.byMonth.at(-1)!.month).toBe('2027-08');
    expect(t.byMonth.reduce((s, m) => s + m.earned + m.confirmed, 0)).toBe(t.earned + t.confirmed);
  });

  it('ignores pending applications and other artists', () => {
    const other = db.artists.find((a) => a.id !== PROTAGONIST_ID)!;
    expect(artistContracts(db, other.id, TODAY)).toHaveLength(0);
  });
});
