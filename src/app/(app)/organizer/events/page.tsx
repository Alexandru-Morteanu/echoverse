import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getMyOrganizer, listEvents } from '@/lib/db/queries';
import { listPlaces } from '@/lib/actions/organizer';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEur } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { Badge, EmptyState } from '@/components/ui';
import { NewEventButton } from './new-event';

export const metadata = { title: 'My events' };

export default async function OrganizerEventsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const org = await getMyOrganizer();
  if (!org) return <EmptyState title="No organizer profile" />;
  const [{ new: openNew }, events, places] = await Promise.all([searchParams, listEvents({ organizerId: org.id }), listPlaces()]);

  return (
    <>
      <PageHeader title="My events" subtitle="Create events and find the right artists" action={<NewEventButton places={places} defaultType={org.org_type} defaultOpen={openNew === '1'} />} />
      {events.length === 0 ? (
        <EmptyState title="No events" text="Create your first event and get artist recommendations right away." />
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/organizer/events/${e.id}`} className="group flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-medium break-words group-hover:text-accent-soft">{e.title}</span>
                    {e.status !== 'open' && <Badge>Closed</Badge>}
                  </span>
                  <span className="mt-1 block text-sm text-muted">
                    {EVENT_TYPE_LABEL[e.event_type]} · {formatDate(e.date)} · {e.city} · {formatEur(e.budget_total_eur)} · {e.artists_needed} {e.artists_needed === 1 ? 'artist' : 'artists'}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium">
                  Booking Match <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
