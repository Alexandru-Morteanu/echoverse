import { createHash } from 'node:crypto';

/**
 * Deterministic UUID from a readable seed key (e.g. sid('artist-mara-ilie')).
 * Same key → same UUID in the in-memory store and in Supabase, so the seed is idempotent
 * and constants like PROTAGONIST_ID work in both modes.
 */
export function sid(key: string): string {
  const h = createHash('sha256').update(`soundbridge:${key}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${((parseInt(h[16]!, 16) & 0x3) | 0x8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
