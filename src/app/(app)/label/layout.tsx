import { requireRole } from '@/lib/auth/guard';

export default async function LabelLayout({ children }: { children: React.ReactNode }) {
  await requireRole('label');
  return children;
}
