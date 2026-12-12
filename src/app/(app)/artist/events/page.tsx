import { getArtistBySlug, getMyArtist, listEvents, listMyApplications } from '@/lib/db/queries';
import { getDb } from '@/lib/db';
import { artistTier, feeRange } from '@/lib/scoring/fees';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/ui';
import { EventsExplorer } from './events-explorer';

export const metadata = { title: 'Evenimente' };

export default async function ArtistEventsPage() {
  const me = await getMyArtist();
  if (!me) return <EmptyState title="Nu ai un profil de artist" />;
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

  return (
    <>
      <PageHeader eyebrow="Descoperă" title="Evenimente deschise" subtitle="Onorariul afișat este intervalul estimat pentru nivelul tău, în funcție de tipul evenimentului." />
      <EventsExplorer rows={rows} />
    </>
  );
}
