import { ExternalLink } from 'lucide-react';
import { getMyArtist } from '@/lib/db/queries';
import { listPlaces } from '@/lib/actions/organizer';
import { PageHeader } from '@/components/shared/page-header';
import { SourceBadge } from '@/components/shared/badges';
import { ButtonLink, EmptyState } from '@/components/ui';
import { ProfileForm } from './profile-form';

export const metadata = { title: 'Profil' };

export default async function ProfilePage() {
  const me = await getMyArtist();
  if (!me) return <EmptyState title="Nu ai un profil de artist" />;
  const places = await listPlaces();
  return (
    <>
      <PageHeader
        eyebrow={<SourceBadge artist={me} />}
        title="Profilul tău"
        subtitle="Aceste informații apar pe profilul public și sunt folosite la potriviri."
        action={<ButtonLink href={`/artists/${me.slug}`} variant="outline"><ExternalLink className="size-4" /> Profil public</ButtonLink>}
      />
      <ProfileForm artist={{ stage_name: me.stage_name, bio: me.bio ?? '', genres: me.genres.join(', '), city: me.city ?? '' }} places={places} />
    </>
  );
}
