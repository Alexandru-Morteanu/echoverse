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
    subject: `Cerere de ofertă: ${event.title}`,
    body: [
      `Bună ziua, ${artistName}!`,
      '',
      `Vă scriem din partea ${organizerName}. Organizăm „${event.title}” (${EVENT_TYPE_LABEL[event.event_type].toLowerCase()}), pe ${formatDate(event.date)}, în ${event.city}, județul ${event.county}.${event.audience ? ` Publicul: ${event.audience.toLowerCase()}.` : ''}`,
      '',
      `Ne-ar bucura să vă avem pe scenă. Vă putem oferi un onorariu de ${formatEur(offerFeeEur)}.${event.requirements ? ` ${event.requirements}` : ''}`,
      '',
      'Vă rugăm să ne confirmați disponibilitatea și să ne trimiteți cerințele tehnice.',
      '',
      'Cu stimă,',
      organizerName,
    ].join('\n'),
  };
}

const VERDICT_PHRASE = { sub_piata: 'sub intervalul', corect: 'în intervalul', peste_piata: 'peste intervalul' } as const;

export async function offerExplanation(numbers: Omit<OfferAnalysis, 'explanation'>, eventType: EventType) {
  const res = await aiJson({
    kind: 'offer_explanation',
    input: { ...numbers, event_type: EVENT_TYPE_LABEL[eventType] },
    instructions: EXPLANATION_INSTRUCTIONS,
    schema: ExplanationSchema,
  });
  if (res) return { explanation: res.data.explanation, ai: true };
  const fallback = `Oferta de ${formatEur(numbers.offer_fee_eur)} este ${VERDICT_PHRASE[numbers.verdict]} estimat pentru un artist de nivelul tău la ${EVENT_TYPE_LABEL[eventType].toLowerCase()} (${formatEurRange(numbers.range.min_eur, numbers.range.max_eur)}).${numbers.suggested_counter_eur ? ` O contraofertă rezonabilă ar fi ${formatEur(numbers.suggested_counter_eur)}.` : ''}${numbers.comparables.median_per_artist_eur ? ` Pe platformă, ${numbers.comparables.count} evenimente similare au un buget median de ${formatEur(numbers.comparables.median_per_artist_eur)} per artist.` : ''}`;
  return { explanation: fallback, ai: false };
}

export function organizerName(db: DB, organizerId: string): string {
  return db.organizers.find((o) => o.id === organizerId)?.name ?? '';
}
