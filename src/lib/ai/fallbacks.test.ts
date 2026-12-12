import { beforeAll, describe, expect, it, vi } from 'vitest';

// Must run before any module reads the env: no OpenAI key, no Supabase → memory store + deterministic fallbacks.
vi.hoisted(() => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.AI_CACHE_MODE;
});

import { offerExplanation, offerRequestDraft } from '@/lib/ai/core';
import { aiJson } from '@/lib/ai/client';
import { ExplanationSchema } from '@/lib/ai/schemas';
import { tierOf } from '@/lib/ai/data';
import { memoryDb, type DB } from '@/lib/db/store';
import { DEMO_EVENT_ID, PROTAGONIST_ID } from '@/lib/db/seed-data';
import { analyzeOfferNumbers } from '@/lib/scoring/negotiation';

let db: DB;
beforeAll(() => {
  db = memoryDb();
});

describe('AI fallbacks without OPENAI_API_KEY', () => {
  it('aiJson returns null', async () => {
    const res = await aiJson({ kind: 'test', input: { x: 1 }, instructions: 'x', schema: ExplanationSchema });
    expect(res).toBeNull();
  });

  it('offerRequestDraft returns a deterministic English draft', async () => {
    const event = db.events.find((e) => e.id === DEMO_EVENT_ID)!;
    const artist = db.artists.find((a) => a.id === PROTAGONIST_ID)!;
    expect(event).toBeDefined();
    const a = await offerRequestDraft(event, 'Primăria Test', artist.stage_name, 1200);
    const b = await offerRequestDraft(event, 'Primăria Test', artist.stage_name, 1200);
    expect(a.ai).toBe(false);
    expect(a).toEqual(b);
    expect(a.subject).toBe(`Offer request: ${event.title}`);
    expect(a.body).toContain(`Hello ${artist.stage_name},`);
    expect(a.body).toContain('€1,200');
    expect(a.body).toContain('Kind regards,');
  });

  it('offerExplanation explains an under-market offer deterministically', async () => {
    const numbers = analyzeOfferNumbers({
      offerFeeEur: 1200,
      tier: tierOf(db, PROTAGONIST_ID),
      eventType: 'zilele_orasului',
      platformEvents: db.events,
    });
    expect(numbers.verdict).toBe('sub_piata');
    const res = await offerExplanation(numbers, 'zilele_orasului');
    expect(res.ai).toBe(false);
    expect(res.explanation).toContain('below the estimated range');
    expect(res.explanation).toContain('€1,200');
    expect(await offerExplanation(numbers, 'zilele_orasului')).toEqual(res);
  });
});
