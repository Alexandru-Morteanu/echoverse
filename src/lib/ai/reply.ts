'use server';

import type { ReplyIntent, Result } from '@/lib/types';
import { getDb } from '@/lib/db';
import { getCurrentProfile } from '@/lib/db/queries';
import { analyzeOfferNumbers } from '@/lib/scoring/negotiation';
import { formatEur } from '@/lib/format';
import { aiJson } from './client';
import { tierOf } from './data';
import { ReplySchema } from './schemas';
import { REPLY_INSTRUCTIONS } from './prompts';

/** Plain reply templates, used when the AI is unavailable or gets the counter fee wrong. */
const TEMPLATE = {
  hello: (n: string) => `Hello${n ? ` ${n}` : ''}, thank you for the invitation.`,
  accept: 'I am happy to confirm on the proposed terms. Please send me the technical details and the schedule.',
  counter: (f: string) => `For this type of event my fee is ${f}. If that works for you, I can confirm availability and send the technical rider.`,
  decline: "Unfortunately I can't accept the invitation this time. I hope we can work together on another event.",
  bye: 'Kind regards,',
};

export async function draftReply(input: { threadId: string; intent: ReplyIntent; counterFeeEur?: number }): Promise<Result<{ body: string; ai: boolean }>> {
  const profile = await getCurrentProfile();
  const db = await getDb();
  const thread = db.threads.find((t) => t.id === input.threadId);
  const artist = thread && db.artists.find((a) => a.id === thread.artist_id);
  if (!profile || !thread || !artist || artist.profile_id !== profile.id) return { ok: false, error: "You don't have access to this conversation" };
  if (input.intent === 'counter' && (!input.counterFeeEur || input.counterFeeEur <= 0)) return { ok: false, error: 'Enter the counter-offer amount' };

  const messages = db.messages.filter((m) => m.thread_id === thread.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const lastOffer = [...messages].reverse().find((m) => m.offer_fee_eur !== null && m.sender_profile_id !== profile.id);
  const event = db.events.find((e) => e.id === thread.event_id);
  const counterpart = db.profiles.find((p) => p.id === thread.counterpart_profile_id)?.display_name ?? '';
  const analysis = lastOffer
    ? analyzeOfferNumbers({ offerFeeEur: lastOffer.offer_fee_eur!, tier: tierOf(db, artist.id), eventType: event?.event_type ?? 'privat', platformEvents: db.events })
    : null;

  const payload = {
    artist: artist.stage_name,
    counterpart,
    thread: messages.slice(-5).map((m) => ({ from: m.sender_profile_id === profile.id ? 'artist' : 'interlocutor', body: m.body, offer_fee_eur: m.offer_fee_eur })),
    intent: input.intent,
    counter_fee_eur: input.intent === 'counter' ? input.counterFeeEur : null,
    counter_fee_formatted: input.intent === 'counter' ? formatEur(input.counterFeeEur!) : null,
    offer_analysis: analysis,
  };
  const res = await aiJson({ kind: 'offer_reply', input: payload, instructions: REPLY_INSTRUCTIONS, schema: ReplySchema });
  // Guard: a counter reply must mention the exact counter fee (PLAN.md §12.3).
  if (res && (input.intent !== 'counter' || res.data.body.includes(formatEur(input.counterFeeEur!).replace('€', '')))) {
    return { ok: true, data: { body: res.data.body, ai: true } };
  }

  const t = TEMPLATE;
  const middle = input.intent === 'accept' ? t.accept : input.intent === 'counter' ? t.counter(formatEur(input.counterFeeEur!)) : t.decline;
  const body = [t.hello(''),'', middle, '', t.bye, artist.stage_name].join('\n');
  return { ok: true, data: { body, ai: false } };
}
