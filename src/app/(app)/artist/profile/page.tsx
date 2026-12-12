import { ExternalLink } from 'lucide-react';
import { getMyArtist } from '@/lib/db/queries';
import { listPlaces } from '@/lib/actions/organizer';
import { PageHeader } from '@/components/shared/page-header';
import { SourceBadge } from '@/components/shared/badges';
import { ButtonLink, EmptyState } from '@/components/ui';
import { ProfileForm } from './profile-form';

export const metadata = { title: 'Profile' };

export default async function ProfilePage() {
  const me = await getMyArtist();
  if (!me) return <EmptyState title="You don't have an artist profile" />;
  const places = await listPlaces();
  return (
    <>
      <PageHeader
        eyebrow={<SourceBadge artist={me} />}
        title="Your profile"
        subtitle="This shows on your public profile and is used for matching."
        action={<ButtonLink href={`/artists/${me.slug}`} variant="outline"><ExternalLink className="size-4" /> Public profile</ButtonLink>}
      />
      <ProfileForm artist={{ stage_name: me.stage_name, bio: me.bio ?? '', genres: me.genres.join(', '), city: me.city ?? '' }} places={places} />
    </>
  );
}
