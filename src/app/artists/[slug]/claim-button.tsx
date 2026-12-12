'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import { claimArtistProfile } from '@/lib/actions/claim';
import { Button } from '@/components/ui';

export function ClaimButton({ artistId }: { artistId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <Button
        size="lg"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await claimArtistProfile({ artistId });
            if (r.ok) router.push('/artist/profile');
            else setError(r.error);
          })
        }
      >
        {pending && <Loader2 className="size-4 animate-spin" />} Revendică profilul
      </Button>
      {error && <p className="mt-1 text-sm text-bad">{error}</p>}
    </div>
  );
}
