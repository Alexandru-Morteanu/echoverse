import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getMyOrganizer, listApplicationsReceived, listEvents } from '@/lib/db/queries';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEur } from '@/lib/format';
import { PageHeader, StatLine } from '@/components/shared/page-header';
import { DemoBadge } from '@/components/shared/badges';
import { StatusChip } from '@/components/shared/status';
import { ButtonLink, Card, CardHeader, EmptyState } from '@/components/ui';

export const metadata = { title: 'Organizer dashboard' };

export default async function OrganizerDashboard() {
  const org = await getMyOrganizer();
  if (!org) return <EmptyState title="No organizer profile" />;
  const [events, apps] = await Promise.all([listEvents({ organizerId: org.id }), listApplicationsReceived()]);
  const budget = events.reduce((s, e) => s + e.budget_total_eur, 0);
  const pending = apps.filter((a) => a.status === 'pending').length;

  return (
    <>
      <PageHeader
        eyebrow={<span className="flex flex-wrap items-center gap-3">Organizer <DemoBadge /></span>}
        title={org.name}
        subtitle={`${EVENT_TYPE_LABEL[org.org_type]} · ${org.city}, ${org.county}`}
        action={<ButtonLink href="/organizer/events?new=1">New event</ButtonLink>}
      />
      <StatLine
        size="lg"
        className="mb-12"
        items={[
          { value: events.length, label: events.length === 1 ? 'event' : 'events' },
          { value: apps.length, label: `${apps.length === 1 ? 'application' : 'applications'} · ${pending} pending` },
          { value: formatEur(budget), label: 'total budget' },
        ]}
      />

      <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Your events" subtitle="Open an event for Booking Match" />
          {events.length === 0 ? (
            <p className="py-5 text-sm text-muted">No events yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {events.map((e) => (
                <li key={e.id}>
                  <Link href={`/organizer/events/${e.id}`} className="group flex items-center gap-5 py-4">
                    <span className="w-16 shrink-0 font-mono text-[11px] whitespace-nowrap uppercase tracking-[0.12em] text-subtle">{formatDate(e.date, { day: 'numeric', month: 'short' })}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium group-hover:text-accent-soft">{e.title}</span>
                      <span className="block truncate text-sm text-muted">
                        {EVENT_TYPE_LABEL[e.event_type]} · {e.city} · {formatEur(e.budget_total_eur)} · {e.artists_needed} {e.artists_needed === 1 ? 'artist' : 'artists'}
                      </span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-subtle transition group-hover:translate-x-0.5 group-hover:text-fg" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Recent applications" action={<Link href="/organizer/applications" className="text-sm text-muted hover:text-fg">All →</Link>} />
          {apps.length === 0 ? (
            <p className="py-5 text-sm text-muted">No applications yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {apps.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <Link href={`/artists/${a.artist.slug}`} className="font-medium hover:text-accent-soft">{a.artist.stage_name}</Link>
                    <div className="truncate text-sm text-muted">{a.event?.title}</div>
                  </div>
                  <StatusChip status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
