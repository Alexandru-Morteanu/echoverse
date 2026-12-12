import Link from 'next/link';
import { getArtistBySlug, getMyArtist, listEvents, listMyApplications } from '@/lib/db/queries';
import { getDb } from '@/lib/db';
import { artistTier, feeRange } from '@/lib/scoring/fees';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/ui';
import { cn } from '@/lib/utils';
import { EventsExplorer } from './events-explorer';
import { MyApplications } from './my-applications';

export const metadata = { title: 'Events' };

export default async function ArtistEventsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const showApps = tab === 'applications';
  const me = await getMyArtist();
  if (!me) return <EmptyState title="You don't have an artist profile" />;
  const bundle = (await getArtistBySlug(me.slug))!;
  const tier = artistTier({ stats: bundle.stats, appearances: bundle.appearances });
  const [events, apps, db] = await Promise.all([listEvents({ status: 'open' }), listMyApplications(), getDb()]);
  const applied = new Set(apps.map((a) => a.event_id).filter(Boolean));

  const rows = events.map((e) => ({
    event: e,
    organizer: db.organizers.find((o) => o.id === e.organizer_id)?.name ?? '',
    range: feeRange(tier, e.event_type),
    applied: applied.has(e.id),
    genreMatch: e.genres.filter((g) => me.genres.includes(g)),
  }));

  const tabs = [
    { href: '/artist/events', label: 'Open events', count: events.length, active: !showApps },
    { href: '/artist/events?tab=applications', label: 'My applications', count: apps.length, active: showApps },
  ];

  return (
    <>
      <PageHeader
        title="Events"
        subtitle={showApps ? 'Events and campaigns you applied to, and where each one stands.' : 'Open events you can apply to. The fee shown is the estimated range for your level.'}
      />
      <nav className="mb-5 flex gap-1 border-b border-line" aria-label="Events">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={t.active ? 'page' : undefined}
            className={cn(
              '-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition',
              t.active ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg',
            )}
          >
            {t.label}
            <span className="rounded-full bg-fg/8 px-1.5 text-[11px] tabular-nums text-muted">{t.count}</span>
          </Link>
        ))}
      </nav>
      {showApps ? <MyApplications apps={apps} /> : <EventsExplorer rows={rows} />}
    </>
  );
}
