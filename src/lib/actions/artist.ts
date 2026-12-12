'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { Artist, Result, VoiceTone } from '@/lib/types';
import { db, newId, now } from '@/lib/db/store';
import { getMyArtist } from '@/lib/db/queries';
import { findPlace } from '@/lib/geo';

export async function updateArtistProfile(
  input: Partial<Pick<Artist, 'stage_name' | 'bio' | 'genres' | 'city' | 'county' | 'links'>>,
): Promise<Result> {
  const artist = await getMyArtist();
  if (!artist) return { ok: false, error: 'Nu ai un profil de artist' };
  if (input.stage_name !== undefined) {
    if (input.stage_name.trim().length < 2) return { ok: false, error: 'Numele de scenă este prea scurt' };
    artist.stage_name = input.stage_name.trim();
  }
  if (input.bio !== undefined) artist.bio = input.bio?.trim() || null;
  if (input.genres !== undefined) artist.genres = input.genres.map((g) => g.trim().toLowerCase()).filter(Boolean).slice(0, 5);
  if (input.city !== undefined) {
    const p = input.city ? findPlace(input.city) : null;
    if (input.city && !p) return { ok: false, error: 'Oraș necunoscut' };
    artist.city = p?.city ?? null;
    artist.county = p?.county ?? null;
  }
  if (input.links !== undefined) artist.links = input.links;
  revalidatePath('/', 'layout');
  return { ok: true };
}

const VoiceSchema = z.object({
  tone: z.enum(['prietenos', 'profesionist', 'amuzant']),
  sample_messages: z.array(z.string().max(500)).max(3),
  signature: z.string().max(80).nullable(),
});

export async function upsertArtistVoice(input: { tone: VoiceTone; sample_messages: string[]; signature: string | null }): Promise<Result> {
  const artist = await getMyArtist();
  if (!artist) return { ok: false, error: 'Nu ai un profil de artist' };
  const parsed = VoiceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Date invalide' };
  const v = { artist_id: artist.id, ...parsed.data, sample_messages: parsed.data.sample_messages.filter((s) => s.trim()), updated_at: now() };
  const i = db.artist_voice.findIndex((x) => x.artist_id === artist.id);
  if (i >= 0) db.artist_voice[i] = v;
  else db.artist_voice.push(v);
  revalidatePath('/artist/voice');
  return { ok: true };
}

export async function applyToEvent(input: { eventId: string; message: string; proposedFeeEur: number | null }): Promise<Result> {
  const artist = await getMyArtist();
  if (!artist) return { ok: false, error: 'Doar artiștii pot aplica' };
  const event = db.events.find((e) => e.id === input.eventId);
  if (!event || event.status !== 'open') return { ok: false, error: 'Evenimentul nu mai acceptă aplicații' };
  if (db.applications.some((a) => a.artist_id === artist.id && a.event_id === event.id)) return { ok: false, error: 'Ai aplicat deja la acest eveniment' };
  if (input.proposedFeeEur !== null && (input.proposedFeeEur < 0 || !Number.isFinite(input.proposedFeeEur))) return { ok: false, error: 'Onorariu invalid' };
  db.applications.push({
    id: newId(), artist_id: artist.id, event_id: event.id, campaign_id: null, message: input.message.trim() || null,
    proposed_fee_eur: input.proposedFeeEur, status: 'pending', created_at: now(),
  });
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function applyToCampaign(input: { campaignId: string; message: string }): Promise<Result> {
  const artist = await getMyArtist();
  if (!artist) return { ok: false, error: 'Doar artiștii pot aplica' };
  const c = db.campaigns.find((x) => x.id === input.campaignId);
  if (!c || c.status !== 'open') return { ok: false, error: 'Campania nu mai acceptă aplicații' };
  if (db.applications.some((a) => a.artist_id === artist.id && a.campaign_id === c.id)) return { ok: false, error: 'Ai aplicat deja la această campanie' };
  db.applications.push({
    id: newId(), artist_id: artist.id, event_id: null, campaign_id: c.id, message: input.message.trim() || null,
    proposed_fee_eur: null, status: 'pending', created_at: now(),
  });
  revalidatePath('/', 'layout');
  return { ok: true };
}
