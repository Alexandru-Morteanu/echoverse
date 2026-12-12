import { getArtistVoice, getMyArtist } from '@/lib/db/queries';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/ui';
import { VoiceForm } from './voice-form';

export const metadata = { title: 'Vocea mea (AI)' };

export default async function VoicePage() {
  const me = await getMyArtist();
  if (!me) return <EmptyState title="Nu ai un profil de artist" />;
  const voice = await getArtistVoice(me.id);
  return (
    <>
      <PageHeader eyebrow="Agentul tău AI" title="Vocea ta" subtitle="AI-ul scrie răspunsurile la oferte în stilul tău. Tu aprobi întotdeauna înainte de trimitere." />
      <VoiceForm
        artistName={me.stage_name}
        initial={{ tone: voice?.tone ?? 'profesionist', samples: [0, 1, 2].map((i) => voice?.sample_messages[i] ?? ''), signature: voice?.signature ?? me.stage_name }}
      />
    </>
  );
}
