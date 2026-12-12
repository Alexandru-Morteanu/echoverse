import 'server-only';
import type { Result } from '@/lib/types';
import { db } from '@/lib/db/store';

/**
 * Internal claim helper used by signUp and claimArtistProfile (PLAN.md §9.6).
 * Kept outside the 'use server' file so it is NOT callable from the browser.
 */
export async function claimArtistForUser(profileId: string, artistId: string): Promise<Result> {
  const profile = db.profiles.find((p) => p.id === profileId);
  if (!profile || profile.role !== 'artist') return { ok: false, error: 'Doar conturile de artist pot revendica un profil' };
  if (db.artists.some((a) => a.profile_id === profileId)) return { ok: false, error: 'Ai deja un profil de artist.' };
  const target = db.artists.find((a) => a.id === artistId);
  if (!target) return { ok: false, error: 'Profilul nu există' };
  if (target.claim_status !== 'unclaimed' || target.source !== 'radar') return { ok: false, error: 'Profilul a fost deja revendicat' };
  target.profile_id = profileId;
  target.claim_status = 'claimed';
  profile.display_name = target.stage_name;
  return { ok: true };
}
