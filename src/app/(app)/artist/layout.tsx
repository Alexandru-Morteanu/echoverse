import { requireRole } from '@/lib/auth/guard';

export default async function ArtistLayout({ children }: { children: React.ReactNode }) {
  await requireRole('artist');
  return children;
}
