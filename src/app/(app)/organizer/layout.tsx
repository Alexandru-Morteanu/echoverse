import { requireRole } from '@/lib/auth/guard';

export default async function OrganizerLayout({ children }: { children: React.ReactNode }) {
  await requireRole('organizer');
  return children;
}
