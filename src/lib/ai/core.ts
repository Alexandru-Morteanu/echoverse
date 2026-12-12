import 'server-only';
import type { Event, EventType, OfferAnalysis } from '@/lib/types';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import type { DB } from '@/lib/db/store';
import { formatDate, formatEur, formatEurRange } from '@/lib/format';
import { aiJson } from './client';
import { ExplanationSchema, OfferRequestSchema } from './schemas';
import { EXPLANATION_INSTRUCTIONS, OFFER_REQUEST_INSTRUCTIONS } from './prompts';

/**
 * AI logic without auth checks. Called by the server actions (which check auth first)
 * and by the cache warm-up route. Not exported from a 'use server' file on purpose.
 */

export async function offerRequestDraft(event: Event, organizerName: string, artistName: string, offerFeeEur: number) {
  const payload = {
    organizer: organizerName,
    artist: artistName,
    event: { title: event.title, type: EVENT_TYPE_LABEL[event.event_type], date: formatDate(event.date), city: event.city, county: event.county, audience: event.audience, requirements: event.requirements },
    offer_fee: formatEur(offerFeeEur),
  };
  const res = await aiJson({ kind: 'offer_request', input: payload, instructions: OFFER_REQUEST_INSTRUCTIONS, schema: OfferRequestSchema });
  if (res) return { ...res.data, ai: true };
  return {
    ai: false,
    subject: `Offer request: ${event.title}`,
    body: [
      `Hello ${artistName},`,
      '',
      `We are writing on behalf of ${organizerName}. We are organizing “${event.title}” (${EVENT_TYPE_LABEL[event.event_type].toLowerCase()}) on ${formatDate(event.date)} in ${event.city}, ${event.county} County.${event.audience ? ` Audience: ${event.audience.toLowerCase()}.` : ''}`,
      '',
      `We would love to have you on stage and can offer a fee of ${formatEur(offerFeeEur)}.${event.requirements ? ` ${event.requirements}` : ''}`,
      '',
      'Please confirm your availability and send us your technical requirements.',
      '',
      'Kind regards,',
      organizerName,
    ].join('\n'),
  };
}

const VERDICT_PHRASE = { sub_piata: 'below the', corect: 'within the', peste_piata: 'above the' } as const;

export async function offerExplanation(numbers: Omit<OfferAnalysis, 'explanation'>, eventType: EventType) {
  const res = await aiJson({
    kind: 'offer_explanation',
    input: { ...numbers, event_type: EVENT_TYPE_LABEL[eventType] },
    instructions: EXPLANATION_INSTRUCTIONS,
    schema: ExplanationSchema,
  });
  if (res) return { explanation: res.data.explanation, ai: true };
  const fallback = `The offer of ${formatEur(numbers.offer_fee_eur)} is ${VERDICT_PHRASE[numbers.verdict]} estimated range for an artist at your level (${EVENT_TYPE_LABEL[eventType].toLowerCase()}: ${formatEurRange(numbers.range.min_eur, numbers.range.max_eur)}).${numbers.suggested_counter_eur ? ` A reasonable counter-offer would be ${formatEur(numbers.suggested_counter_eur)}.` : ''}${numbers.comparables.median_per_artist_eur ? ` On the platform, ${numbers.comparables.count} similar events have a median budget of ${formatEur(numbers.comparables.median_per_artist_eur)} per artist.` : ''}`;
  return { explanation: fallback, ai: false };
}

export function organizerName(db: DB, organizerId: string): string {
  return db.organizers.find((o) => o.id === organizerId)?.name ?? '';
}
