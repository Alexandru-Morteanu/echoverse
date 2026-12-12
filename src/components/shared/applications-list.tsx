'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, ClipboardList, Star, X } from 'lucide-react';
import type { ApplicationStatus, ArtistSource, ClaimStatus } from '@/lib/types';
import { setApplicationStatus } from '@/lib/actions/label';
import { formatDateTime, formatEur } from '@/lib/format';
import { Button, Card, EmptyState } from '@/components/ui';
import { Avatar } from './avatar';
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

export function ApplicationsList({ rows }: { rows: AppRow[] }) {
  const [filter, setFilter] = useState<'all' | ApplicationStatus>('all');
  const shown = rows.filter((r) => filter === 'all' || r.status === filter);
  if (rows.length === 0) return <EmptyState icon={<ClipboardList className="size-8" />} title="Nicio aplicație încă" text="Aplicațiile artiștilor apar aici." />;
  return (
    <div>
      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {(['all', 'pending', 'shortlisted', 'negotiation', 'accepted', 'rejected'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap ${filter === f ? 'border-accent bg-accent/15 text-fg' : 'border-line text-muted'}`}>
            {{ all: 'Toate', pending: 'În așteptare', shortlisted: 'Lista scurtă', negotiation: 'Negociere', accepted: 'Acceptate', rejected: 'Respinse' }[f]}
            <span className="ml-1 text-subtle">{f === 'all' ? rows.length : rows.filter((r) => r.status === f).length}</span>
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {shown.length === 0 && <p className="rounded-2xl border border-dashed border-line px-6 py-8 text-center text-sm text-muted">Nicio aplicație cu acest status.</p>}
        {shown.map((r) => <Row key={r.id} row={r} />)}
      </div>
    </div>
  );
}

function Row({ row }: { row: AppRow }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const set = (status: ApplicationStatus) =>
    start(async () => {
      await setApplicationStatus({ applicationId: row.id, status });
      router.refresh();
    });
  return (
    <Card className="p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex min-w-0 flex-1 gap-3">
          <Avatar name={row.artist.stage_name} size={40} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/artists/${row.artist.slug}`} className="font-semibold hover:text-accent-soft">{row.artist.stage_name}</Link>
              <SourceBadge artist={row.artist} />
              <StatusChip status={row.status} />
            </div>
            <div className="text-xs break-words text-muted">{row.target} · {formatDateTime(row.created_at)}{row.proposed_fee_eur ? ` · propune ${formatEur(row.proposed_fee_eur)}` : ''}</div>
            {row.message && <p className="mt-2 rounded-xl bg-surface p-3 text-sm break-words whitespace-pre-line text-fg/85">{row.message}</p>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
          <Button size="sm" variant="secondary" disabled={pending || row.status === 'shortlisted'} onClick={() => set('shortlisted')}><Star className="size-3.5" /> Shortlist</Button>
          <Button size="sm" variant="success" disabled={pending || row.status === 'accepted'} onClick={() => set('accepted')}><Check className="size-3.5" /> Acceptă</Button>
          <Button size="sm" variant="danger" disabled={pending || row.status === 'rejected'} onClick={() => set('rejected')}><X className="size-3.5" /> Respinge</Button>
        </div>
      </div>
    </Card>
  );
}
