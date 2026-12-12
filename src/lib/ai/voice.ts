'use server';

import type { ReplyIntent, Result, VoiceTone } from '@/lib/types';
import { getDb } from '@/lib/db';
import { getCurrentProfile } from '@/lib/db/queries';
import { analyzeOfferNumbers } from '@/lib/scoring/negotiation';
import { formatEur } from '@/lib/format';
import { aiJson } from './client';
import { tierOf } from './data';
import { ReplySchema } from './schemas';
import { VOICE_INSTRUCTIONS } from './prompts';

const TEMPLATES: Record<VoiceTone, { hello: (n: string) => string; accept: string; counter: (f: string) => string; decline: string; bye: string }> = {
  prietenos: {
    hello: (n) => `Hi${n ? ` ${n}` : ''}! Thanks so much for the invite, really glad you thought of me 😊`,
    accept: 'Happy to accept! Please send me the technical details and the schedule so we can get organised.',
    counter: (f) => `Honestly, it sounds great, but for a set like this I would suggest a fee of ${f}. If that works for you, I am ready — send me the technical details too!`,
    decline: "Sadly I can't make it this time, but I really hope we work together on another event!",
    bye: 'Talk soon!',
  },
  profesionist: {
    hello: (n) => `Hello${n ? ` ${n}` : ''}. Thank you for the invitation.`,
    accept: 'We are pleased to confirm on the proposed terms. Please send us the technical details and the schedule.',
    counter: (f) => `For this type of event our fee is ${f}. If you agree, we can confirm availability and send the technical rider.`,
    decline: "Unfortunately we can't accept the invitation this time. We remain open to working together in the future.",
    bye: 'Kind regards,',
  },
  amuzant: {
    hello: (n) => `Hey${n ? ` ${n}` : ''}! What a lovely surprise 🎶`,
    accept: 'Say no more — we are in! Send the technical details and see you on stage 🔥',
    counter: (f) => `We would love to, the budget just needs to go up a little, to ${f}. Deal? Then we start getting ready!`,
    decline: "Oh, it doesn't work out this time, but next time we will play a show to remember!",
    bye: 'Catch you later!',
  },
};

export async function draftReplyInVoice(input: { threadId: string; intent: ReplyIntent; counterFeeEur?: number }): Promise<Result<{ body: string; ai: boolean }>> {
  const profile = await getCurrentProfile();
  const db = await getDb();
  const thread = db.threads.find((t) => t.id === input.threadId);
  const artist = thread && db.artists.find((a) => a.id === thread.artist_id);
  if (!profile || !thread || !artist || artist.profile_id !== profile.id) return { ok: false, error: "You don't have access to this conversation" };
  if (input.intent === 'counter' && (!input.counterFeeEur || input.counterFeeEur <= 0)) return { ok: false, error: 'Enter the counter-offer amount' };

  const voice = db.artist_voice.find((v) => v.artist_id === artist.id);
  const tone: VoiceTone = voice?.tone ?? 'profesionist';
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
    tone,
    sample_messages: voice?.sample_messages ?? [],
    signature: voice?.signature ?? null,
    intent: input.intent,
    counter_fee_eur: input.intent === 'counter' ? input.counterFeeEur : null,
    counter_fee_formatted: input.intent === 'counter' ? formatEur(input.counterFeeEur!) : null,
    offer_analysis: analysis,
  };
  const res = await aiJson({ kind: 'voice_reply', input: payload, instructions: VOICE_INSTRUCTIONS, schema: ReplySchema });
  // Guard: a counter reply must mention the exact counter fee (PLAN.md §12.3).
  if (res && (input.intent !== 'counter' || res.data.body.includes(formatEur(input.counterFeeEur!).replace('€', '')))) {
    return { ok: true, data: { body: res.data.body, ai: true } };
  }

  const t = TEMPLATES[tone];
  const middle = input.intent === 'accept' ? t.accept : input.intent === 'counter' ? t.counter(formatEur(input.counterFeeEur!)) : t.decline;
  const body = [t.hello(''),'', middle, '', t.bye, voice?.signature ?? artist.stage_name].join('\n');
  return { ok: true, data: { body, ai: false } };
}
