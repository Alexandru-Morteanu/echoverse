import { getArtistVoice, getMyArtist } from '@/lib/db/queries';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/ui';
import { VoiceForm } from './voice-form';

export const metadata = { title: 'My voice (AI)' };

export default async function VoicePage() {
  const me = await getMyArtist();
  if (!me) return <EmptyState title="You don't have an artist profile" />;
  const voice = await getArtistVoice(me.id);
  return (
    <>
      <PageHeader eyebrow="Your AI agent" title="Your voice" subtitle="The AI writes offer replies in your style. You always approve before anything is sent." />
      <VoiceForm
        artistName={me.stage_name}
        initial={{ tone: voice?.tone ?? 'profesionist', samples: [0, 1, 2].map((i) => voice?.sample_messages[i] ?? ''), signature: voice?.signature ?? me.stage_name }}
      />
    </>
  );
}
