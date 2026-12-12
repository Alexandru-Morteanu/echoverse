'use client';

import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui';

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-line bg-card px-6 py-16 text-center">
      <AlertTriangle className="size-8 text-warn" />
      <h1 className="mt-3 text-lg font-semibold">Something went wrong</h1>
      <p className="mt-1 max-w-sm text-sm text-muted">The page could not load. Try again; if it keeps happening, go back to your dashboard.</p>
      {error.digest && <p className="mt-2 font-mono text-[11px] text-subtle">Cod: {error.digest}</p>}
      <div className="mt-6 flex gap-2">
        <Button onClick={reset}><RotateCcw className="size-4" /> Try again</Button>
        <ButtonLink href="/" variant="outline">Home</ButtonLink>
      </div>
    </div>
  );
}
