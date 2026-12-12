import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ArrowLeft, CalendarDays, MapPin, Music, Users, Wallet } from 'lucide-react';
import { getEvent, getMyOrganizer } from '@/lib/db/queries';
import { getBookingMatches } from '@/lib/ai/matches';
import { candidateFor } from '@/lib/ai/data';
import { getDb } from '@/lib/db';
import { feeRange } from '@/lib/scoring/fees';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEur } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { Badge, Card, CardBody, CardHeader, EmptyState, Skeleton } from '@/components/ui';
import { MatchCard, type MatchCardData } from './match-card';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getEvent(id);
  return { title: data ? `${data.event.title} · Booking Match` : 'Eveniment' };
}

async function BookingMatch({ eventId }: { eventId: string }) {
  const [res, db] = await Promise.all([getBookingMatches(eventId), getDb()]);
  const event = db.events.find((e) => e.id === eventId)!;
  if (!res.ok || !res.data?.length) return <EmptyState title="Niciun artist potrivit încă" text="Încearcă să adaugi genuri sau să mărești bugetul." />;
  const threads = db.threads.filter((t) => t.event_id === eventId);
  const cards: MatchCardData[] = res.data.map((m) => {
    const c = candidateFor(db, db.artists.find((a) => a.id === m.target_id)!);
    return {
      match: m,
      artist: { id: c.artist.id, slug: c.artist.slug, stage_name: c.artist.stage_name, genres: c.artist.genres, city: c.artist.city, source: c.artist.source, claim_status: c.artist.claim_status, profile_id: c.artist.profile_id },
      tier: c.tier,
      range: feeRange(c.tier, event.event_type),
      appearances: c.appearances,
      threadId: threads.find((t) => t.artist_id === c.artist.id)?.id ?? null,
    };
  });
  return (
    <div className="space-y-3">
      {cards.map((c, i) => <MatchCard key={c.artist.id} rank={i + 1} data={c} eventId={eventId} perArtist={Math.round(event.budget_total_eur / event.artists_needed)} />)}
    </div>
  );
}

export default async function OrganizerEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [org, data, db] = await Promise.all([getMyOrganizer(), getEvent(id), getDb()]);
  if (!data || !org || data.event.organizer_id !== org.id) notFound();
  const { event } = data;
  const apps = db.applications.filter((a) => a.event_id === event.id).length;

  return (
    <>
      <Link href="/organizer/events" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" /> Evenimentele mele</Link>
      <PageHeader eyebrow={EVENT_TYPE_LABEL[event.event_type]} title={event.title} subtitle={event.description} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="h-fit">
          <CardHeader title="Detalii" />
          <CardBody className="space-y-3 text-sm">
            <div className="flex items-center gap-3"><CalendarDays className="size-4 text-muted" />{formatDate(event.date)}</div>
            <div className="flex items-center gap-3"><MapPin className="size-4 text-muted" />{event.city}, jud. {event.county}</div>
            <div className="flex items-center gap-3"><Wallet className="size-4 text-muted" />{formatEur(event.budget_total_eur)} · {event.artists_needed} artiști</div>
            <div className="flex items-center gap-3"><Users className="size-4 shrink-0 text-muted" /><span className="min-w-0 break-words">{event.audience ?? '—'}</span></div>
            <div className="flex items-start gap-3"><Music className="mt-0.5 size-4 text-muted" /><div className="flex flex-wrap gap-1">{event.genres.map((g) => <Badge key={g}>{g}</Badge>)}</div></div>
            {event.requirements && <p className="rounded-xl bg-surface p-3 text-xs text-muted">{event.requirements}</p>}
            <div className="border-t border-line pt-3">
              <div className="text-xs text-muted">Buget per artist</div>
              <div className="text-xl font-bold">{formatEur(event.budget_total_eur / event.artists_needed)}</div>
            </div>
            <Link href="/organizer/applications" className="block rounded-xl border border-line p-3 text-center text-sm hover:bg-card-hover">{apps} aplicații primite →</Link>
          </CardBody>
        </Card>

        <div>
          <div className="mb-3 flex items-end justify-between">
            <div>
              <h2 className="text-lg font-semibold">Booking Match</h2>
              <p className="text-sm text-muted">Top 5 artiști pentru acest eveniment: gen, buget, experiență, regiune, disponibilitate.</p>
            </div>
          </div>
          <Suspense fallback={<div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-36" />)}</div>}>
            <BookingMatch eventId={event.id} />
          </Suspense>
        </div>
      </div>
    </>
  );
}
