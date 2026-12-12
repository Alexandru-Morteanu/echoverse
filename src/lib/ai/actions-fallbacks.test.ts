import { describe, expect, it, vi } from 'vitest';

// No OpenAI key, no Supabase → memory store + deterministic fallbacks.
vi.hoisted(() => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.AI_CACHE_MODE;
});

// Session-dependent lookups (cookies) replaced by the demo protagonist.
vi.mock('@/lib/db/queries', async () => {
  const { memoryDb } = await import('@/lib/db/store');
  const { PROTAGONIST_ID } = await import('@/lib/db/seed-data');
  return {
    getCurrentProfile: async () => {
      const db = memoryDb();
      const artist = db.artists.find((a) => a.id === PROTAGONIST_ID)!;
      return db.profiles.find((p) => p.id === artist.profile_id) ?? null;
    },
    getMyLabel: async () => null,
  };
});

import { generateArtistReport } from '@/lib/ai/report';
import { getBookingMatches, getLabelMatches } from '@/lib/ai/matches';
import { draftReplyInVoice } from '@/lib/ai/voice';
import { memoryDb } from '@/lib/db/store';
import { DEMO_EVENT_ID, PROTAGONIST_ID } from '@/lib/db/seed-data';
import { formatEur } from '@/lib/format';
import type { Result } from '@/lib/types';

/** Unwraps a server-action Result, failing the test on error or missing data. */
function unwrap<T>(res: Result<T>): T {
  if (!res.ok) throw new Error(res.error);
  if (res.data === undefined) throw new Error('missing data');
  return res.data;
}

describe('AI server actions fall back without OPENAI_API_KEY', () => {
  it('generateArtistReport returns the deterministic report', async () => {
    const data = unwrap(await generateArtistReport(PROTAGONIST_ID));
    expect(data.ai).toBe(false);
    expect(data.report.summary).toContain('Growth Score');
    expect(data.report.strengths.length + data.report.weaknesses.length).toBeGreaterThan(0);
    expect(data.report.recommendations.length).toBeGreaterThan(0);
    expect(unwrap(await generateArtistReport(PROTAGONIST_ID))).toEqual(data);
  });

  it('match lists keep no AI summary', async () => {
    const booking = unwrap(await getBookingMatches(DEMO_EVENT_ID));
    const label = unwrap(await getLabelMatches(PROTAGONIST_ID));
    expect(booking.length).toBeGreaterThan(0);
    for (const m of [...booking, ...label]) expect(m.ai_summary).toBeUndefined();
  });

  it('draftReplyInVoice uses the tone template with the exact counter fee', async () => {
    const thread = memoryDb().threads.find((t) => t.artist_id === PROTAGONIST_ID)!;
    const data = unwrap(await draftReplyInVoice({ threadId: thread.id, intent: 'counter', counterFeeEur: 3200 }));
    expect(data.ai).toBe(false);
    expect(data.body).toContain(formatEur(3200));
    expect(unwrap(await draftReplyInVoice({ threadId: thread.id, intent: 'counter', counterFeeEur: 3200 }))).toEqual(data);
  });
});
