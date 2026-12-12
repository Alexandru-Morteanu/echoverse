import type { ApplicationStatus } from '@/lib/types';
import { Badge } from '@/components/ui';

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  pending: 'În așteptare',
  shortlisted: 'Pe lista scurtă',
  negotiation: 'În negociere',
  accepted: 'Acceptată',
  rejected: 'Respinsă',
};
const TONE = { pending: 'neutral', shortlisted: 'info', negotiation: 'warn', accepted: 'good', rejected: 'bad' } as const;

export function StatusChip({ status }: { status: ApplicationStatus }) {
  return <Badge tone={TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}
