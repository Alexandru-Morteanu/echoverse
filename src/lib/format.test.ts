import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime } from './format';

describe('dates are shown in Romanian time', () => {
  it('formats a UTC timestamp in Europe/Bucharest', () => {
    // 15:05 UTC in December = 17:05 in București (UTC+2)
    expect(formatDateTime('2026-12-12T15:05:00Z')).toContain('17:05');
  });

  it('a UTC timestamp just before midnight falls on the next day in București', () => {
    expect(formatDate('2026-12-12T23:30:00Z')).toBe('13 decembrie 2026');
  });

  it('date-only values keep their calendar day', () => {
    expect(formatDate('2027-08-14')).toBe('14 august 2027');
  });
});
