import Link from 'next/link';
import { CalendarDays, MapPin } from 'lucide-react';
import { getMyOrganizer, listEvents } from '@/lib/db/queries';
import { listPlaces } from '@/lib/actions/organizer';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEur } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { Badge, Card, EmptyState } from '@/components/ui';
import { NewEventButton } from './new-event';

export const metadata = { title: 'Evenimentele mele' };

export default async function OrganizerEventsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const org = await getMyOrganizer();
  if (!org) return <EmptyState title="Profil de organizator lipsă" />;
  const [{ new: openNew }, events, places] = await Promise.all([searchParams, listEvents({ organizerId: org.id }), listPlaces()]);

  return (
    <>
      <PageHeader title="Evenimentele mele" subtitle="Creează evenimente și găsește artiștii potriviți" action={<NewEventButton places={places} defaultType={org.org_type} defaultOpen={openNew === '1'} />} />
      {events.length === 0 ? (
        <EmptyState icon={<CalendarDays className="size-8" />} title="Niciun eveniment" text="Creează primul eveniment și primești imediat recomandări de artiști." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {events.map((e) => (
            <Link key={e.id} href={`/organizer/events/${e.id}`}>
              <Card className="h-full p-4 transition hover:border-accent/40 hover:bg-card-hover">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="accent">{EVENT_TYPE_LABEL[e.event_type]}</Badge>
                  <Badge tone={e.status === 'open' ? 'good' : 'neutral'}>{e.status === 'open' ? 'Deschis' : 'Închis'}</Badge>
                </div>
                <div className="mt-2 font-semibold break-words">{e.title}</div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                  <span className="flex items-center gap-1"><CalendarDays className="size-3.5" />{formatDate(e.date)}</span>
                  <span className="flex items-center gap-1"><MapPin className="size-3.5" />{e.city}, {e.county}</span>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line pt-3 text-sm">
                  <span className="text-muted">Buget {formatEur(e.budget_total_eur)} · {e.artists_needed} artiști</span>
                  <span className="font-medium text-accent-soft">Booking Match →</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
