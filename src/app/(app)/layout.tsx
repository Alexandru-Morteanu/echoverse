import { redirect } from 'next/navigation';
import { getCurrentProfile, listMyThreads } from '@/lib/db/queries';
import { AppShell } from '@/components/shared/app-shell';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect('/login');
  const threads = await listMyThreads();
  const unread = threads.filter((t) => t.last_message && t.last_message.sender_profile_id !== profile.id).length;
  return (
    <AppShell role={profile.role} name={profile.display_name} unread={unread}>
      {children}
    </AppShell>
  );
}
