import { notFound } from 'next/navigation';
import { CalendarDays, MapPin, Music, Users, Wallet } from 'lucide-react';
import { getEvent } from '@/lib/db/queries';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEur } from '@/lib/format';
import { PublicFrame } from '@/components/shared/public-frame';
import { DemoBadge } from '@/components/shared/badges';
import { EventMap } from '@/components/map/event-map';
import { Badge, Card, CardBody } from '@/components/ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getEvent(id);
  return { title: data?.event.title ?? 'Event' };
}

export default async function EventPublicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getEvent(id);
  if (!data) notFound();
  const { event, organizer } = data;
  return (
    <PublicFrame>
      <div className="mb-2 flex flex-wrap gap-2"><Badge tone="accent">{EVENT_TYPE_LABEL[event.event_type]}</Badge><DemoBadge /></div>
      <h1 className="font-display text-3xl font-bold break-words sm:text-4xl">{event.title}</h1>
      <p className="mt-1 text-muted">Organized by {organizer.name}</p>
      <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {event.description && <p className="text-fg/85">{event.description}</p>}
          <EventMap height={360} pins={[{ id: event.id, lat: event.lat, lng: event.lng, title: event.title, lines: [`${event.city}, ${event.county}`] }]} />
        </div>
        <Card className="h-fit">
          <CardBody className="space-y-3 text-sm">
            <div className="flex items-center gap-3"><CalendarDays className="size-4 text-muted" />{formatDate(event.date)}</div>
            <div className="flex items-center gap-3"><MapPin className="size-4 text-muted" />{event.city}, {event.county} County</div>
            <div className="flex items-center gap-3"><Users className="size-4 shrink-0 text-muted" /><span className="min-w-0 break-words">{event.audience ?? '—'}</span></div>
            <div className="flex items-center gap-3"><Wallet className="size-4 shrink-0 text-muted" />{formatEur(event.budget_total_eur / event.artists_needed)} budget per artist · {event.artists_needed} artists</div>
            <div className="flex items-start gap-3"><Music className="mt-0.5 size-4 text-muted" /><div className="flex flex-wrap gap-1">{event.genres.map((g) => <Badge key={g}>{g}</Badge>)}</div></div>
            {event.requirements && <p className="rounded-xl bg-surface p-3 text-xs text-muted">{event.requirements}</p>}
          </CardBody>
        </Card>
      </div>
    </PublicFrame>
  );
}
