'use server';

import { revalidatePath } from 'next/cache';
import type { Result } from '@/lib/types';
import { newId, now } from '@/lib/db/store';
import { getDb, insertRow, updateRows } from '@/lib/db';
import { getCurrentProfile } from '@/lib/db/queries';

export async function startThread(input: {
  artistId: string; subject: string; eventId?: string; campaignId?: string; body: string; offerFeeEur?: number; aiAssisted?: boolean;
}): Promise<Result<{ threadId: string }>> {
  const p = await getCurrentProfile();
  if (!p || p.role === 'artist') return { ok: false, error: 'Only labels and organizers can start conversations' };
  const db = await getDb();
  const artist = db.artists.find((a) => a.id === input.artistId);
  if (!artist) return { ok: false, error: "This artist doesn't exist" };
  if (!input.body.trim()) return { ok: false, error: 'The message is empty' };
  if (input.offerFeeEur !== undefined && (!Number.isFinite(input.offerFeeEur) || input.offerFeeEur <= 0)) return { ok: false, error: 'Invalid fee' };
  const threadId = newId();
  const t = now();
  await insertRow('threads', {
    id: threadId, artist_id: artist.id, counterpart_profile_id: p.id, event_id: input.eventId ?? null, campaign_id: input.campaignId ?? null,
    subject: input.subject.trim() || 'New message', created_at: t,
  });
  await insertRow('messages', {
    id: newId(), thread_id: threadId, sender_profile_id: p.id, body: input.body.trim(), offer_fee_eur: input.offerFeeEur ?? null,
    ai_assisted: !!input.aiAssisted, created_at: t,
  });
  revalidatePath('/inbox');
  return { ok: true, data: { threadId } };
}

export async function sendMessage(input: { threadId: string; body: string; offerFeeEur?: number; aiAssisted?: boolean }): Promise<Result> {
  const p = await getCurrentProfile();
  const db = await getDb();
  const thread = db.threads.find((t) => t.id === input.threadId);
  if (!p || !thread) return { ok: false, error: "This conversation doesn't exist" };
  const artist = db.artists.find((a) => a.id === thread.artist_id);
  const participant = thread.counterpart_profile_id === p.id || artist?.profile_id === p.id;
  if (!participant) return { ok: false, error: "You don't have access to this conversation" };
  if (!input.body.trim()) return { ok: false, error: 'The message is empty' };
  await insertRow('messages', {
    id: newId(), thread_id: thread.id, sender_profile_id: p.id, body: input.body.trim(), offer_fee_eur: input.offerFeeEur ?? null,
    ai_assisted: !!input.aiAssisted, created_at: now(),
  });
  // A counter-offer from the artist moves a related application into negotiation.
  if (artist && input.offerFeeEur && thread.event_id) {
    const app = db.applications.find((a) => a.artist_id === artist.id && a.event_id === thread.event_id);
    if (app && app.status === 'pending') await updateRows('applications', { id: app.id }, { status: 'negotiation' });
  }
  revalidatePath(`/inbox/${thread.id}`);
  revalidatePath('/inbox');
  return { ok: true };
}
