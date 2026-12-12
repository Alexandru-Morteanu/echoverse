import Link from 'next/link';
import { ArrowRight, CalendarDays, ClipboardList, MapPin, Plus, Wallet } from 'lucide-react';
import { getMyOrganizer, listApplicationsReceived, listEvents } from '@/lib/db/queries';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEur } from '@/lib/format';
import { PageHeader, StatCard } from '@/components/shared/page-header';
import { DemoBadge } from '@/components/shared/badges';
import { StatusChip } from '@/components/shared/status';
import { ButtonLink, Card, CardBody, CardHeader, EmptyState } from '@/components/ui';

export const metadata = { title: 'Panou organizator' };

export default async function OrganizerDashboard() {
  const org = await getMyOrganizer();
  if (!org) return <EmptyState title="Profil de organizator lipsă" />;
  const [events, apps] = await Promise.all([listEvents({ organizerId: org.id }), listApplicationsReceived()]);
  const budget = events.reduce((s, e) => s + e.budget_total_eur, 0);

  return (
    <>
      <PageHeader
        eyebrow={<span className="flex flex-wrap items-center gap-2">Organizator <DemoBadge /></span>}
        title={org.name}
        subtitle={`${EVENT_TYPE_LABEL[org.org_type]} · ${org.city}, ${org.county}`}
        action={<ButtonLink href="/organizer/events?new=1"><Plus className="size-4" /> Eveniment nou</ButtonLink>}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Evenimente" value={events.length} icon={<CalendarDays className="size-4" />} />
        <StatCard label="Aplicații primite" value={apps.length} icon={<ClipboardList className="size-4" />} hint={`${apps.filter((a) => a.status === 'pending').length} în așteptare`} />
        <StatCard label="Buget total" value={formatEur(budget)} icon={<Wallet className="size-4" />} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Evenimentele tale" subtitle="Deschide un eveniment pentru Booking Match" />
          <CardBody className="space-y-2">
            {events.length === 0 && <p className="text-sm text-muted">Niciun eveniment încă.</p>}
            {events.map((e) => (
              <Link key={e.id} href={`/organizer/events/${e.id}`} className="group flex items-center gap-4 rounded-xl border border-line p-4 transition hover:border-accent/40 hover:bg-card-hover">
                <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-accent/15 text-accent-soft">
                  <span className="text-lg leading-none font-bold">{new Date(e.date).getDate()}</span>
                  <span className="text-[10px] uppercase">{formatDate(e.date, { month: 'short' })}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{e.title}</div>
                  <div className="flex flex-wrap gap-x-3 text-xs text-muted">
                    <span>{EVENT_TYPE_LABEL[e.event_type]}</span>
                    <span className="flex items-center gap-1"><MapPin className="size-3" />{e.city}</span>
                    <span>{formatEur(e.budget_total_eur)} · {e.artists_needed} artiști</span>
                  </div>
                </div>
                <span className="hidden shrink-0 items-center gap-1 text-xs font-medium text-accent-soft sm:flex">Booking Match <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>
              </Link>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Aplicații recente" action={<Link href="/organizer/applications" className="text-sm text-accent-soft hover:underline">Toate</Link>} />
          <CardBody className="space-y-2">
            {apps.length === 0 && <p className="text-sm text-muted">Nicio aplicație încă.</p>}
            {apps.slice(0, 5).map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
                <div className="min-w-0">
                  <Link href={`/artists/${a.artist.slug}`} className="text-sm font-medium hover:text-accent-soft">{a.artist.stage_name}</Link>
                  <div className="truncate text-xs text-muted">{a.event?.title}</div>
                </div>
                <StatusChip status={a.status} />
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
