import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { getEvent, getMyOrganizer } from '@/lib/db/queries';
import { getBookingMatches } from '@/lib/ai/matches';
import { candidateFor } from '@/lib/ai/data';
import { getDb } from '@/lib/db';
import { feeRange } from '@/lib/scoring/fees';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEur } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState, Skeleton, labelClass } from '@/components/ui';
import { MatchCard, type MatchCardData } from './match-card';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getEvent(id);
  return { title: data ? `${data.event.title} · Booking Match` : 'Event' };
}

async function BookingMatch({ eventId }: { eventId: string }) {
  const [res, db] = await Promise.all([getBookingMatches(eventId), getDb()]);
  const event = db.events.find((e) => e.id === eventId)!;
  if (!res.ok || !res.data?.length) return <EmptyState title="No matching artists yet" text="Try adding genres or raising the budget." />;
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
    <ul className="divide-y divide-line border-t border-line">
      {cards.map((c, i) => <MatchCard key={c.artist.id} rank={i + 1} data={c} eventId={eventId} perArtist={Math.round(event.budget_total_eur / event.artists_needed)} />)}
    </ul>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-3">
      <dt className={labelClass}>{label}</dt>
      <dd className="mt-1 text-sm break-words">{children}</dd>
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
      <Link href="/organizer/events" className="mb-6 inline-block text-sm text-muted hover:text-fg">← My events</Link>
      <PageHeader eyebrow={EVENT_TYPE_LABEL[event.event_type]} title={event.title} subtitle={event.description} />
      <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside>
          <dl className="divide-y divide-line border-t border-line">
            <Detail label="Date">{formatDate(event.date)}</Detail>
            <Detail label="Place">{event.city}, {event.county} County</Detail>
            <Detail label="Budget">{formatEur(event.budget_total_eur)} · {event.artists_needed} {event.artists_needed === 1 ? 'artist' : 'artists'}</Detail>
            <Detail label="Per artist">{formatEur(event.budget_total_eur / event.artists_needed)}</Detail>
            <Detail label="Audience">{event.audience ?? '—'}</Detail>
            <Detail label="Genres">{event.genres.join(', ') || '—'}</Detail>
            {event.requirements && <Detail label="Requirements"><span className="text-muted">{event.requirements}</span></Detail>}
          </dl>
          <Link href="/organizer/applications" className="mt-4 inline-block text-sm font-medium hover:text-accent-soft">
            {apps} {apps === 1 ? 'application' : 'applications'} →
          </Link>
        </aside>

        <section>
          <h2 className={labelClass}>Booking Match</h2>
          <p className="mt-1.5 mb-5 text-sm text-muted">Top 5 artists for this event: genre, budget, experience, region, availability.</p>
          <Suspense fallback={<div className={cn('space-y-6 border-t border-line pt-6')}>{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}</div>}>
            <BookingMatch eventId={event.id} />
          </Suspense>
        </section>
      </div>
    </>
  );
}
