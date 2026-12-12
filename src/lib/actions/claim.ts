'use server';

import { revalidatePath } from 'next/cache';
import type { Result } from '@/lib/types';
import { getSessionProfileId } from '@/lib/auth/session';
import { claimArtistForUser } from './claim-internal';

export async function claimArtistProfile(input: { artistId: string }): Promise<Result> {
  const profileId = await getSessionProfileId();
  if (!profileId) return { ok: false, error: 'Trebuie să fii autentificat' };
  const r = await claimArtistForUser(profileId, input.artistId);
  if (r.ok) revalidatePath('/', 'layout');
  return r;
}
