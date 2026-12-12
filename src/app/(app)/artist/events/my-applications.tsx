import Link from 'next/link';
import type { listMyApplications } from '@/lib/db/queries';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEur } from '@/lib/format';
import { StatusChip } from '@/components/shared/status';
import { ButtonLink, EmptyState } from '@/components/ui';

type Apps = Awaited<ReturnType<typeof listMyApplications>>;

/** The "My applications" tab of /artist/events. */
export function MyApplications({ apps }: { apps: Apps }) {
  if (apps.length === 0)
    return (
      <EmptyState
        title="No applications yet"
        text="Find events that fit you and apply right here."
        action={<ButtonLink href="/artist/events">Browse events</ButtonLink>}
      />
    );
  return (
    <ul className="divide-y divide-line border-t border-line">
      {apps.map((a) => (
        <li key={a.id} className="flex items-center justify-between gap-6 py-5">
          <div className="min-w-0">
            {a.event ? (
              <Link href={`/events/${a.event.id}`} className="font-medium break-words hover:text-accent-soft">{a.event.title}</Link>
            ) : (
              <span className="font-medium break-words">{a.campaign?.title}</span>
            )}
            <div className="mt-1 text-sm text-muted">
              {a.event ? `${EVENT_TYPE_LABEL[a.event.event_type]} · ${formatDate(a.event.date)} · ${a.event.city}` : 'Label campaign'}
              {a.proposed_fee_eur ? ` · ${a.status === 'accepted' ? 'agreed' : 'proposed'} ${formatEur(a.proposed_fee_eur)}` : ''}
            </div>
          </div>
          <StatusChip status={a.status} />
        </li>
      ))}
    </ul>
  );
}
