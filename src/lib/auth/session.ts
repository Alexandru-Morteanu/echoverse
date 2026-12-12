import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

/** Signed cookie session for the in-memory backend. Replaced by Supabase Auth later (PLAN.md §6). */
export const SESSION_COOKIE = 'sb_session';
const secret = () => process.env.SESSION_SECRET || 'soundbridge-dev-secret';
const sign = (v: string) => createHmac('sha256', secret()).update(v).digest('base64url');

export function encodeSession(profileId: string): string {
  return `${profileId}.${sign(profileId)}`;
}

export function decodeSession(value: string | undefined): string | null {
  if (!value) return null;
  const i = value.lastIndexOf('.');
  if (i <= 0) return null;
  const id = value.slice(0, i);
  const a = Buffer.from(value.slice(i + 1));
  const b = Buffer.from(sign(id));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}

export async function getSessionProfileId(): Promise<string | null> {
  const store = await cookies();
  return decodeSession(store.get(SESSION_COOKIE)?.value);
}

export async function setSession(profileId: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, encodeSession(profileId), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
