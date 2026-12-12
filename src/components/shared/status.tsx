import type { ApplicationStatus } from '@/lib/types';
import { Badge } from '@/components/ui';

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  pending: 'Pending',
  shortlisted: 'Shortlisted',
  negotiation: 'Negotiation',
  accepted: 'Accepted',
  rejected: 'Rejected',
};
const TONE = { pending: 'neutral', shortlisted: 'info', negotiation: 'warn', accepted: 'good', rejected: 'bad' } as const;

export function StatusChip({ status }: { status: ApplicationStatus }) {
  return <Badge tone={TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}
