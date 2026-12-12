'use server';

import type { OfferAnalysis, Result } from '@/lib/types';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { db } from '@/lib/db/store';
import { getCurrentProfile, getMyOrganizer } from '@/lib/db/queries';
import { analyzeOfferNumbers } from '@/lib/scoring/negotiation';
import { formatDate, formatEur, formatEurRange } from '@/lib/format';
import { aiJson } from './client';
import { tierOf } from './data';
import { ExplanationSchema, OfferRequestSchema } from './schemas';
import { EXPLANATION_INSTRUCTIONS, OFFER_REQUEST_INSTRUCTIONS } from './prompts';

/* ---------- Organizer side: AI-drafted offer request (§12.2) ---------- */
export async function draftOfferRequest(input: { eventId: string; artistId: string; offerFeeEur: number }): Promise<Result<{ subject: string; body: string; ai: boolean }>> {
  const organizer = await getMyOrganizer();
  if (!organizer) return { ok: false, error: 'Doar organizatorii pot cere oferte' };
  const event = db.events.find((e) => e.id === input.eventId && e.organizer_id === organizer.id);
  const artist = db.artists.find((a) => a.id === input.artistId);
  if (!event || !artist) return { ok: false, error: 'Date invalide' };
  if (!Number.isFinite(input.offerFeeEur) || input.offerFeeEur <= 0) return { ok: false, error: 'Introdu un onorariu valid' };

  const payload = {
    organizer: organizer.name,
    artist: artist.stage_name,
    event: { title: event.title, type: EVENT_TYPE_LABEL[event.event_type], date: formatDate(event.date), city: event.city, county: event.county, audience: event.audience, requirements: event.requirements },
    offer_fee: formatEur(input.offerFeeEur),
  };
  const res = await aiJson({ kind: 'offer_request', input: payload, instructions: OFFER_REQUEST_INSTRUCTIONS, schema: OfferRequestSchema });
  if (res) return { ok: true, data: { ...res.data, ai: true } };

  return {
    ok: true,
    data: {
      ai: false,
      subject: `Cerere de ofertă: ${event.title}`,
      body: [
        `Bună ziua, ${artist.stage_name}!`,
        '',
        `Vă scriem din partea ${organizer.name}. Organizăm „${event.title}” (${EVENT_TYPE_LABEL[event.event_type].toLowerCase()}), pe ${formatDate(event.date)}, în ${event.city}, județul ${event.county}.${event.audience ? ` Publicul: ${event.audience.toLowerCase()}.` : ''}`,
        '',
        `Ne-ar bucura să vă avem pe scenă. Vă putem oferi un onorariu de ${formatEur(input.offerFeeEur)}.${event.requirements ? ` ${event.requirements}` : ''}`,
        '',
        'Vă rugăm să ne confirmați disponibilitatea și să ne trimiteți cerințele tehnice.',
        '',
        'Cu stimă,',
        organizer.name,
      ].join('\n'),
    },
  };
}

/* ---------- Artist side: offer analysis (§8.5) ---------- */
const VERDICT_PHRASE = { sub_piata: 'sub intervalul', corect: 'în intervalul', peste_piata: 'peste intervalul' } as const;

export async function analyzeOffer(messageId: string): Promise<Result<OfferAnalysis & { ai: boolean }>> {
  const msg = db.messages.find((m) => m.id === messageId);
  if (!msg || msg.offer_fee_eur === null) return { ok: false, error: 'Mesajul nu conține o ofertă' };
  const thread = db.threads.find((t) => t.id === msg.thread_id)!;
  const profile = await getCurrentProfile();
  const artist = db.artists.find((a) => a.id === thread.artist_id);
  if (!profile || !artist || artist.profile_id !== profile.id) return { ok: false, error: 'Nu ai acces la această ofertă' };
  const event = db.events.find((e) => e.id === thread.event_id);
  const eventType = event?.event_type ?? 'privat';

  const numbers = analyzeOfferNumbers({ offerFeeEur: msg.offer_fee_eur, tier: tierOf(artist.id), eventType, platformEvents: db.events });
  const res = await aiJson({
    kind: 'offer_explanation',
    input: { ...numbers, event_type: EVENT_TYPE_LABEL[eventType] },
    instructions: EXPLANATION_INSTRUCTIONS,
    schema: ExplanationSchema,
  });
  const fallback = `Oferta de ${formatEur(numbers.offer_fee_eur)} este ${VERDICT_PHRASE[numbers.verdict]} estimat pentru un artist de nivelul tău la ${EVENT_TYPE_LABEL[eventType].toLowerCase()} (${formatEurRange(numbers.range.min_eur, numbers.range.max_eur)}).${numbers.suggested_counter_eur ? ` O contraofertă rezonabilă ar fi ${formatEur(numbers.suggested_counter_eur)}.` : ''}${numbers.comparables.median_per_artist_eur ? ` Pe platformă, ${numbers.comparables.count} evenimente similare au un buget median de ${formatEur(numbers.comparables.median_per_artist_eur)} per artist.` : ''}`;
  return { ok: true, data: { ...numbers, explanation: res?.data.explanation ?? fallback, ai: !!res } };
}
