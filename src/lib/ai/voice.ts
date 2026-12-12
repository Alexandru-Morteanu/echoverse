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
    hello: (n) => `Bună${n ? `, ${n}` : ''}! Mulțumesc mult pentru invitație, mă bucur tare că v-ați gândit la mine 😊`,
    accept: 'Accept cu drag oferta! Trimiteți-mi vă rog detaliile tehnice și programul, ca să ne organizăm.',
    counter: (f) => `Sincer, sună super, dar pentru un recital ca ăsta aș propune un onorariu de ${f}. Dacă vă convine, eu sunt pregătită — trimiteți-mi și detaliile tehnice!`,
    decline: 'Din păcate de data asta nu pot, dar sper din suflet să ne auzim pentru un alt eveniment!',
    bye: 'Pe curând!',
  },
  profesionist: {
    hello: (n) => `Bună ziua${n ? `, ${n}` : ''}. Vă mulțumim pentru invitație.`,
    accept: 'Confirmăm cu plăcere participarea în condițiile propuse. Vă rugăm să ne transmiteți detaliile tehnice și programul.',
    counter: (f) => `Pentru acest tip de eveniment, onorariul nostru este de ${f}. Dacă sunteți de acord, putem confirma disponibilitatea și trimite rider-ul tehnic.`,
    decline: 'Din păcate, nu putem da curs invitației de această dată. Rămânem deschiși pentru colaborări viitoare.',
    bye: 'Cu stimă,',
  },
  amuzant: {
    hello: (n) => `Salutare${n ? `, ${n}` : ''}! Ce surpriză faină 🎶`,
    accept: 'Zis și făcut — venim! Trimiteți detaliile tehnice și ne vedem pe scenă 🔥',
    counter: (f) => `Ne-ar plăcea mult, doar că bugetul ar trebui să urce un pic, la ${f}. Dacă bate palma, ne pregătim de spectacol!`,
    decline: 'Of, de data asta nu se leagă, dar data viitoare sigur dăm un concert de povestit!',
    bye: 'Ne auzim!',
  },
};

export async function draftReplyInVoice(input: { threadId: string; intent: ReplyIntent; counterFeeEur?: number }): Promise<Result<{ body: string; ai: boolean }>> {
  const profile = await getCurrentProfile();
  const db = await getDb();
  const thread = db.threads.find((t) => t.id === input.threadId);
  const artist = thread && db.artists.find((a) => a.id === thread.artist_id);
  if (!profile || !thread || !artist || artist.profile_id !== profile.id) return { ok: false, error: 'Nu ai acces la această conversație' };
  if (input.intent === 'counter' && (!input.counterFeeEur || input.counterFeeEur <= 0)) return { ok: false, error: 'Introdu suma contraofertei' };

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
  if (res && (input.intent !== 'counter' || res.data.body.includes(formatEur(input.counterFeeEur!).replace(' €', '')))) {
    return { ok: true, data: { body: res.data.body, ai: true } };
  }

  const t = TEMPLATES[tone];
  const middle = input.intent === 'accept' ? t.accept : input.intent === 'counter' ? t.counter(formatEur(input.counterFeeEur!)) : t.decline;
  const body = [t.hello(''),'', middle, '', t.bye, voice?.signature ?? artist.stage_name].join('\n');
  return { ok: true, data: { body, ai: false } };
}
