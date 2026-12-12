'use server';

import type { OfferAnalysis, Result } from '@/lib/types';
import { getDb } from '@/lib/db';
import { getCurrentProfile, getMyOrganizer } from '@/lib/db/queries';
import { analyzeOfferNumbers } from '@/lib/scoring/negotiation';
import { tierOf } from './data';
import { offerExplanation, offerRequestDraft } from './core';

/* ---------- Organizer side: AI-drafted offer request (§12.2) ---------- */
export async function draftOfferRequest(input: { eventId: string; artistId: string; offerFeeEur: number }): Promise<Result<{ subject: string; body: string; ai: boolean }>> {
  const organizer = await getMyOrganizer();
  if (!organizer) return { ok: false, error: 'Doar organizatorii pot cere oferte' };
  const db = await getDb();
  const event = db.events.find((e) => e.id === input.eventId && e.organizer_id === organizer.id);
  const artist = db.artists.find((a) => a.id === input.artistId);
  if (!event || !artist) return { ok: false, error: 'Date invalide' };
  if (!Number.isFinite(input.offerFeeEur) || input.offerFeeEur <= 0) return { ok: false, error: 'Introdu un onorariu valid' };
  return { ok: true, data: await offerRequestDraft(event, organizer.name, artist.stage_name, input.offerFeeEur) };
}

/* ---------- Artist side: offer analysis (§8.5) ---------- */
export async function analyzeOffer(messageId: string): Promise<Result<OfferAnalysis & { ai: boolean }>> {
  const db = await getDb();
  const msg = db.messages.find((m) => m.id === messageId);
  if (!msg || msg.offer_fee_eur === null) return { ok: false, error: 'Mesajul nu conține o ofertă' };
  const thread = db.threads.find((t) => t.id === msg.thread_id)!;
  const profile = await getCurrentProfile();
  const artist = db.artists.find((a) => a.id === thread.artist_id);
  if (!profile || !artist || artist.profile_id !== profile.id) return { ok: false, error: 'Nu ai acces la această ofertă' };
  const eventType = db.events.find((e) => e.id === thread.event_id)?.event_type ?? 'privat';

  const numbers = analyzeOfferNumbers({ offerFeeEur: msg.offer_fee_eur, tier: tierOf(db, artist.id), eventType, platformEvents: db.events });
  const { explanation, ai } = await offerExplanation(numbers, eventType);
  return { ok: true, data: { ...numbers, explanation, ai } };
}
