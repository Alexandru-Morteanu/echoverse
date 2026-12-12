import 'server-only';
import type { Result } from '@/lib/types';
import { getDb, updateRows } from '@/lib/db';

/**
 * Internal claim helper used by signUp and claimArtistProfile (PLAN.md §9.6).
 * Kept outside the 'use server' file so it is NOT callable from the browser.
 * Runs with the service role after the checks below (PLAN.md §6.2).
 */
export async function claimArtistForUser(profileId: string, artistId: string): Promise<Result> {
  const db = await getDb();
  const profile = db.profiles.find((p) => p.id === profileId);
  if (!profile || profile.role !== 'artist') return { ok: false, error: 'Only artist accounts can claim a profile' };
  if (db.artists.some((a) => a.profile_id === profileId)) return { ok: false, error: 'You already have an artist profile.' };
  const target = db.artists.find((a) => a.id === artistId);
  if (!target) return { ok: false, error: "This profile doesn't exist" };
  if (target.claim_status !== 'unclaimed' || target.source !== 'radar') return { ok: false, error: 'This profile has already been claimed' };
  await updateRows('artists', { id: artistId }, { profile_id: profileId, claim_status: 'claimed' });
  await updateRows('profiles', { id: profileId }, { display_name: target.stage_name });
  return { ok: true };
}
