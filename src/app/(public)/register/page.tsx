import Link from 'next/link';
import type { Metadata } from 'next';
import { Card } from '@/components/ui';
import { getArtistBySlug } from '@/lib/db/queries';
import { listPlaces } from '@/lib/actions/organizer';
import { RegisterForm } from './register-form';

export const metadata: Metadata = { title: 'Creează cont' };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ claim?: string }> }) {
  const { claim } = await searchParams;
  const claimTarget = claim ? await getArtistBySlug(claim) : null;
  const claimable = claimTarget && claimTarget.artist.source === 'radar' && claimTarget.artist.claim_status === 'unclaimed' ? claimTarget.artist : null;
  const places = await listPlaces();

  return (
    <div className="glow px-4 py-12 sm:py-20">
      <div className="mx-auto max-w-lg">
        <h1 className="text-center font-display text-3xl font-bold">
          {claimable ? `Revendici profilul «${claimable.stage_name}»` : 'Creează-ți contul'}
        </h1>
        <p className="mt-2 text-center text-sm text-muted">
          {claimable ? 'Creează un cont de artist și profilul public devine al tău.' : 'Alege cum folosești SoundBridge.'}
        </p>
        {claim && !claimable && (
          <p className="mt-4 rounded-xl border border-warn/30 bg-warn/10 p-3 text-center text-sm text-warn">Profilul nu există sau a fost deja revendicat.</p>
        )}
        <Card className="mt-8 p-6">
          <RegisterForm places={places} claim={claimable ? { id: claimable.id, name: claimable.stage_name } : null} />
        </Card>
        {claimable && (
          <p className="mt-4 text-center text-xs text-subtle">
            În versiunea finală, revendicarea se verifică (ex. email oficial sau link din profilul de social media).
          </p>
        )}
        <p className="mt-6 text-center text-sm text-muted">
          Ai deja cont? <Link href="/login" className="font-medium text-accent-soft hover:underline">Autentifică-te</Link>
        </p>
      </div>
    </div>
  );
}
