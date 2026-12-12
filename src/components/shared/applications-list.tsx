'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { ApplicationStatus, ArtistSource, ClaimStatus } from '@/lib/types';
import { setApplicationStatus } from '@/lib/actions/label';
import { formatDateTime, formatEur } from '@/lib/format';
import { EmptyState } from '@/components/ui';
import { cn } from '@/lib/utils';
import { SourceBadge } from './badges';
import { StatusChip } from './status';

export interface AppRow {
  id: string;
  status: ApplicationStatus;
  message: string | null;
  proposed_fee_eur: number | null;
  created_at: string;
  target: string;
  artist: { slug: string; stage_name: string; genres: string[]; source: ArtistSource; claim_status: ClaimStatus };
}

const FILTERS = ['all', 'pending', 'shortlisted', 'negotiation', 'accepted', 'rejected'] as const;
const FILTER_LABEL = { all: 'All', pending: 'Pending', shortlisted: 'Shortlisted', negotiation: 'Negotiation', accepted: 'Accepted', rejected: 'Rejected' };

export function ApplicationsList({ rows }: { rows: AppRow[] }) {
  const [filter, setFilter] = useState<'all' | ApplicationStatus>('all');
  const shown = rows.filter((r) => filter === 'all' || r.status === filter);
  if (rows.length === 0) return <EmptyState title="No applications yet" text="Applications from artists show up here." />;
  return (
    <div>
      <div className="mb-6 flex gap-6 overflow-x-auto pb-1" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={cn('flex items-baseline gap-1.5 text-sm whitespace-nowrap transition-colors', filter === f ? 'text-fg' : 'text-subtle hover:text-fg')}
          >
            {FILTER_LABEL[f]}
            <span className="font-mono text-[11px] tabular-nums text-subtle">{f === 'all' ? rows.length : rows.filter((r) => r.status === f).length}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="border-t border-line py-10 text-center text-sm text-muted">No applications with this status.</p>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {shown.map((r) => <Row key={r.id} row={r} />)}
        </ul>
      )}
    </div>
  );
}

const action = 'text-sm font-medium transition-colors disabled:cursor-default disabled:opacity-30';

function Row({ row }: { row: AppRow }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const set = (status: ApplicationStatus) =>
    start(async () => {
      await setApplicationStatus({ applicationId: row.id, status });
      router.refresh();
    });
  return (
    <li className="py-6">
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link href={`/artists/${row.artist.slug}`} className="font-medium hover:text-accent-soft">{row.artist.stage_name}</Link>
            <SourceBadge artist={row.artist} />
          </div>
          <div className="mt-1 text-sm break-words text-muted">
            {row.target} · {formatDateTime(row.created_at)}{row.proposed_fee_eur ? ` · proposes ${formatEur(row.proposed_fee_eur)}` : ''}
          </div>
        </div>
        <StatusChip status={row.status} />
      </div>
      {row.message && <p className="mt-3 max-w-2xl border-l border-line pl-4 text-sm break-words whitespace-pre-line text-fg/85">{row.message}</p>}
      <div className="mt-4 flex gap-6">
        <button type="button" className={cn(action, 'text-muted hover:text-fg')} disabled={pending || row.status === 'shortlisted'} onClick={() => set('shortlisted')}>Shortlist</button>
        <button type="button" className={cn(action, 'text-good hover:opacity-80')} disabled={pending || row.status === 'accepted'} onClick={() => set('accepted')}>Accept</button>
        <button type="button" className={cn(action, 'text-bad hover:opacity-80')} disabled={pending || row.status === 'rejected'} onClick={() => set('rejected')}>Reject</button>
      </div>
    </li>
  );
}
