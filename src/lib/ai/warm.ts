import 'server-only';
import { getDb } from '@/lib/db';
import { DEMO_EVENT_ID, PROTAGONIST_ID, TECHNOVA_MESSAGE_ID } from '@/lib/db/seed-data';
import { analyzeOfferNumbers } from '@/lib/scoring/negotiation';
import { cacheOnly } from './client';
import { cacheCount } from './cache';
import { offerExplanation, offerRequestDraft, organizerName } from './core';
import { tierOf } from './data';
import { generateArtistReport } from './report';
import { getBookingMatches, getLabelMatches } from './matches';

/** Demo offer from the §2.5 storyline. */
export const DEMO_OFFER_EUR = 1_200;

/**
 * Pre-computes every AI output used in the demo storyline (PLAN.md §2.5, §11 B2-5) so the live
 * demo hits the cache. The offer reply depends on the live thread, so it is not pre-computed;
 * it still has a deterministic fallback.
 */
export async function warmDemoCache() {
  const steps: { step: string; ai: boolean | null; ms: number }[] = [];
  const run = async (step: string, fn: () => Promise<boolean | null>) => {
    const t = Date.now();
    try {
      steps.push({ step, ai: await fn(), ms: Date.now() - t });
    } catch {
      steps.push({ step, ai: null, ms: Date.now() - t });
    }
  };
  const db = await getDb();
  const event = db.events.find((e) => e.id === DEMO_EVENT_ID)!;
  const mara = db.artists.find((a) => a.id === PROTAGONIST_ID)!;

  await run('booking_match', async () => {
    const r = await getBookingMatches(event.id);
    return r.ok ? r.data?.some((m) => !!m.ai_summary) ?? false : null;
  });
  await run('offer_request', async () => (await offerRequestDraft(event, organizerName(db, event.organizer_id), mara.stage_name, DEMO_OFFER_EUR)).ai);
  await run('offer_explanation', async () => {
    const numbers = analyzeOfferNumbers({ offerFeeEur: DEMO_OFFER_EUR, tier: tierOf(db, mara.id), eventType: event.event_type, platformEvents: db.events });
    return (await offerExplanation(numbers, event.event_type)).ai;
  });
  // The seeded TechNova offer (corporate) shown in Mara's inbox.
  await run('technova_explanation', async () => {
    const msg = db.messages.find((m) => m.id === TECHNOVA_MESSAGE_ID);
    if (!msg?.offer_fee_eur) return null;
    const numbers = analyzeOfferNumbers({ offerFeeEur: msg.offer_fee_eur, tier: tierOf(db, mara.id), eventType: 'corporate', platformEvents: db.events });
    return (await offerExplanation(numbers, 'corporate')).ai;
  });
  await run('artist_report', async () => {
    const r = await generateArtistReport(mara.id);
    return r.ok ? r.data?.ai ?? false : null;
  });
  await run('label_matches', async () => {
    const r = await getLabelMatches(mara.id);
    return r.ok ? r.data?.some((m) => !!m.ai_summary) ?? false : null;
  });

  return { cache_only: cacheOnly(), has_key: !!process.env.OPENAI_API_KEY, cache_entries: await cacheCount(), steps };
}
