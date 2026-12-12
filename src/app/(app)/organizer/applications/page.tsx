import { listApplicationsReceived } from '@/lib/db/queries';
import { PageHeader } from '@/components/shared/page-header';
import { ApplicationsList } from '@/components/shared/applications-list';

export const metadata = { title: 'Aplicații primite' };

export default async function OrganizerApplicationsPage() {
  const apps = await listApplicationsReceived();
  return (
    <>
      <PageHeader title="Aplicații primite" subtitle="Artiști care au aplicat la evenimentele tale" />
      <ApplicationsList
        rows={apps.map((a) => ({
          id: a.id, status: a.status, message: a.message, proposed_fee_eur: a.proposed_fee_eur, created_at: a.created_at,
          target: a.event?.title ?? '—',
          artist: { slug: a.artist.slug, stage_name: a.artist.stage_name, genres: a.artist.genres, source: a.artist.source, claim_status: a.artist.claim_status },
        }))}
      />
    </>
  );
}
