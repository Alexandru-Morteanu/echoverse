import 'server-only';
import { redirect } from 'next/navigation';
import type { Profile, Role } from '@/lib/types';
import { getCurrentProfile } from '@/lib/db/queries';

export const ROLE_HOME: Record<Role, string> = { artist: '/artist', label: '/label', organizer: '/organizer' };

/** Role guard: logged-out → /login, wrong role → own dashboard. */
export async function requireRole(role: Role): Promise<Profile> {
  const p = await getCurrentProfile();
  if (!p) redirect('/login');
  if (p.role !== role) redirect(ROLE_HOME[p.role]);
  return p;
}
