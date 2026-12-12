'use server';

import { z } from 'zod';
import type { EventType, Result, Role } from '@/lib/types';
import { demoPassword, hashPassword, memoryDb, newId, now } from '@/lib/db/store';
import { getDb, insertRow } from '@/lib/db';
import { DEMO_EMAILS } from '@/lib/db/seed-data';
import { supabaseAdmin, supabaseAnon, supabaseEnabled } from '@/lib/supabase/admin';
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

/** Creates the auth identity and returns its id (= profile id). */
async function createIdentity(email: string, password: string): Promise<Result<{ id: string }>> {
  if (supabaseEnabled()) {
    const { data, error } = await supabaseAdmin().auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data.user) {
      const exists = error && /already|registered|exists/i.test(error.message);
      return { ok: false, error: exists ? 'Există deja un cont cu acest email' : 'Contul nu a putut fi creat' };
    }
    return { ok: true, data: { id: data.user.id } };
  }
  const mem = memoryDb();
  if (mem.users.some((u) => u.email === email)) return { ok: false, error: 'Există deja un cont cu acest email' };
  const id = newId();
  mem.users.push({ email, password_hash: hashPassword(password), profile_id: id });
  return { ok: true, data: { id } };
}

/** Verifies email + password and returns the profile id. */
async function verifyIdentity(email: string, password: string): Promise<string | null> {
  if (supabaseEnabled()) {
    const { data, error } = await supabaseAnon().auth.signInWithPassword({ email, password });
    return error || !data.user ? null : data.user.id;
  }
  const user = memoryDb().users.find((u) => u.email === email);
  return user && user.password_hash === hashPassword(password) ? user.profile_id : null;
}

export async function signUp(input: {
  email: string; password: string; role: Role; displayName: string; claimArtistId?: string; orgType?: EventType; city?: string;
}): Promise<Result<{ redirectTo: string }>> {
  const parsed = SignUpSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const { email, password, role, displayName, claimArtistId, orgType, city } = parsed.data;
  const db = await getDb();

  if (claimArtistId) {
    if (role !== 'artist') return { ok: false, error: 'Doar artiștii pot revendica un profil' };
    const target = db.artists.find((a) => a.id === claimArtistId);
    if (!target || target.claim_status !== 'unclaimed') return { ok: false, error: 'Profilul nu mai poate fi revendicat' };
  }

  const identity = await createIdentity(email.toLowerCase(), password);
  if (!identity.ok) return identity;
  const profileId = identity.data!.id;
  await insertRow('profiles', { id: profileId, role, display_name: displayName, created_at: now() });
  const place = city ? findPlace(city) : null;

  if (role === 'artist') {
    if (claimArtistId) {
      const r = await claimArtistForUser(profileId, claimArtistId);
      if (!r.ok) return r;
      await setSession(profileId);
      return { ok: true, data: { redirectTo: '/artist/profile' } };
    }
    let slug = slugify(displayName);
    while (db.artists.some((a) => a.slug === slug)) slug = `${slugify(displayName)}-${Math.floor(Math.random() * 10000)}`;
    await insertRow('artists', {
      id: newId(), profile_id: profileId, slug, stage_name: displayName, bio: null, genres: [], city: place?.city ?? null,
      county: place?.county ?? null, country: 'RO', debut_year: null, source: 'self', claim_status: 'claimed', links: {}, created_at: now(),
    });
  } else if (role === 'label') {
    let slug = slugify(displayName);
    while (db.labels.some((l) => l.slug === slug)) slug = `${slugify(displayName)}-${Math.floor(Math.random() * 10000)}`;
    await insertRow('labels', {
      id: newId(), profile_id: profileId, slug, name: displayName, description: null,
      genres: [], target_tiers: [1, 2, 3], city: place?.city ?? null, website: null, is_real: false,
    });
  } else {
    const p = place ?? findPlace('București')!;
    await insertRow('organizers', { id: newId(), profile_id: profileId, name: displayName, org_type: orgType ?? 'privat', city: p.city, county: p.county, description: null });
  }
  await setSession(profileId);
  return { ok: true, data: { redirectTo: home(role) } };
}

export async function signIn(input: { email: string; password: string }): Promise<Result<{ redirectTo: string }>> {
  const profileId = await verifyIdentity(input.email.trim().toLowerCase(), input.password);
  if (!profileId) return { ok: false, error: 'Email sau parolă greșită' };
  const profile = (await getDb()).profiles.find((p) => p.id === profileId);
  if (!profile) return { ok: false, error: 'Contul nu are profil. Rulează scriptul de seed sau creează un cont nou.' };
  await setSession(profile.id);
  return { ok: true, data: { redirectTo: home(profile.role) } };
}

export async function signInDemo(role: Role): Promise<Result<{ redirectTo: string }>> {
  return signIn({ email: DEMO_EMAILS[role], password: demoPassword() });
}

export async function signOut(): Promise<void> {
  await clearSession();
}
