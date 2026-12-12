import { getArtistMatchesForLabel } from '@/lib/ai/matches';
import { getDb } from '@/lib/db';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/ui';
import { DiscoverList, type DiscoverRow } from './discover-list';

export const metadata = { title: 'Descoperă artiști' };

export default async function DiscoverPage() {
  const [res, db] = await Promise.all([getArtistMatchesForLabel(), getDb()]);
  if (!res.ok) return <EmptyState title={res.error} />;
  const rows: DiscoverRow[] = (res.data ?? []).map((m) => {
    const a = db.artists.find((x) => x.id === m.target_id)!;
    return {
      match: m,
      artist: { id: a.id, slug: a.slug, stage_name: a.stage_name, genres: a.genres, city: a.city, county: a.county, source: a.source, claim_status: a.claim_status, profile_id: a.profile_id },
      existingThread: db.threads.find((t) => t.artist_id === a.id && t.campaign_id === null && t.event_id === null && db.labels.some((l) => l.profile_id === t.counterpart_profile_id))?.id ?? null,
    };
  });
  return (
    <>
      <PageHeader eyebrow="Talent" title="Descoperă artiști" subtitle="Artiști potriviți pentru casa ta de discuri, cu scor și motive clare." />
      <DiscoverList rows={rows} />
    </>
  );
}
