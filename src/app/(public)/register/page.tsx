import Link from 'next/link';
import type { Metadata } from 'next';
import { Card } from '@/components/ui';
import { getArtistBySlug } from '@/lib/db/queries';
import { listPlaces } from '@/lib/actions/organizer';
import { RegisterForm } from './register-form';

export const metadata: Metadata = { title: 'Create account' };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ claim?: string }> }) {
  const { claim } = await searchParams;
  const claimTarget = claim ? await getArtistBySlug(decodeURIComponent(claim)) : null;
  const claimable = claimTarget && claimTarget.artist.source === 'radar' && claimTarget.artist.claim_status === 'unclaimed' ? claimTarget.artist : null;
  const places = await listPlaces();

  return (
    <div className="glow px-4 py-12 sm:py-20">
      <div className="mx-auto max-w-lg">
        <h1 className="text-center font-display text-3xl font-bold">
          {claimable ? `Claim the profile “${claimable.stage_name}”` : 'Create your account'}
        </h1>
        <p className="mt-2 text-center text-sm text-muted">
          {claimable ? 'Create an artist account and the public profile becomes yours.' : 'Choose how you use EchoVerse.'}
        </p>
        {claim && !claimable && (
          <p className="mt-4 rounded-xl border border-warn/30 bg-warn/10 p-3 text-center text-sm text-warn">This profile doesn’t exist or has already been claimed.</p>
        )}
        <Card className="mt-8 p-6">
          <RegisterForm places={places} claim={claimable ? { id: claimable.id, name: claimable.stage_name } : null} />
        </Card>
        {claimable && (
          <p className="mt-4 text-center text-xs text-subtle">
            In the final version, claims are verified (e.g. an official email or a link from a social media profile).
          </p>
        )}
        <p className="mt-6 text-center text-sm text-muted">
          Already have an account? <Link href="/login" className="font-medium text-accent-soft hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
