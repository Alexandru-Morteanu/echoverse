'use server';

import { z } from 'zod';
import type { EventType, Result, Role } from '@/lib/types';
import { db, demoPassword, hashPassword, newId, now } from '@/lib/db/store';
import { DEMO_EMAILS } from '@/lib/db/seed-data';
import { clearSession, setSession } from '@/lib/auth/session';
import { findPlace } from '@/lib/geo';
import { claimArtistForUser } from './claim-internal';

const home = (role: Role) => (role === 'artist' ? '/artist' : role === 'label' ? '/label' : '/organizer');

const slugify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'artist';

const SignUpSchema = z.object({
  email: z.string().email('Email invalid'),
  password: z.string().min(6, 'Parola trebuie să aibă minim 6 caractere'),
  role: z.enum(['artist', 'label', 'organizer']),
  displayName: z.string().trim().min(2, 'Numele este prea scurt'),
  claimArtistId: z.string().optional(),
  orgType: z.enum(['zilele_orasului', 'corporate', 'privat', 'club', 'festival']).optional(),
  city: z.string().optional(),
});

export async function signUp(input: {
  email: string; password: string; role: Role; displayName: string; claimArtistId?: string; orgType?: EventType; city?: string;
}): Promise<Result<{ redirectTo: string }>> {
  const parsed = SignUpSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const { email, password, role, displayName, claimArtistId, orgType, city } = parsed.data;
  const e = email.toLowerCase();
  if (db.users.some((u) => u.email === e)) return { ok: false, error: 'Există deja un cont cu acest email' };

  if (claimArtistId) {
    if (role !== 'artist') return { ok: false, error: 'Doar artiștii pot revendica un profil' };
    const target = db.artists.find((a) => a.id === claimArtistId);
    if (!target || target.claim_status !== 'unclaimed') return { ok: false, error: 'Profilul nu mai poate fi revendicat' };
  }

  const profileId = newId();
  db.profiles.push({ id: profileId, role, display_name: displayName, created_at: now() });
  db.users.push({ email: e, password_hash: hashPassword(password), profile_id: profileId });
  const place = city ? findPlace(city) : null;

  if (role === 'artist') {
    if (claimArtistId) {
      const r = await claimArtistForUser(profileId, claimArtistId);
      if (!r.ok) return r;
      await setSession(profileId);
      return { ok: true, data: { redirectTo: '/artist/profile' } };
    }
    let slug = slugify(displayName);
    while (db.artists.some((a) => a.slug === slug)) slug = `${slug}-${Math.floor(Math.random() * 1000)}`;
    db.artists.push({
      id: newId(), profile_id: profileId, slug, stage_name: displayName, bio: null, genres: [], city: place?.city ?? null,
      county: place?.county ?? null, country: 'RO', debut_year: null, source: 'self', claim_status: 'claimed', links: {}, created_at: now(),
    });
  } else if (role === 'label') {
    db.labels.push({
      id: newId(), profile_id: profileId, slug: `${slugify(displayName)}-${db.labels.length}`, name: displayName, description: null,
      genres: [], target_tiers: [1, 2, 3], city: place?.city ?? null, website: null, is_real: false,
    });
  } else {
    const p = place ?? findPlace('București')!;
    db.organizers.push({ id: newId(), profile_id: profileId, name: displayName, org_type: orgType ?? 'privat', city: p.city, county: p.county, description: null });
  }
  await setSession(profileId);
  return { ok: true, data: { redirectTo: home(role) } };
}

export async function signIn(input: { email: string; password: string }): Promise<Result<{ redirectTo: string }>> {
  const user = db.users.find((u) => u.email === input.email.trim().toLowerCase());
  if (!user || user.password_hash !== hashPassword(input.password)) return { ok: false, error: 'Email sau parolă greșită' };
  const profile = db.profiles.find((p) => p.id === user.profile_id)!;
  await setSession(profile.id);
  return { ok: true, data: { redirectTo: home(profile.role) } };
}

export async function signInDemo(role: Role): Promise<Result<{ redirectTo: string }>> {
  return signIn({ email: DEMO_EMAILS[role], password: demoPassword() });
}

export async function signOut(): Promise<void> {
  await clearSession();
}
