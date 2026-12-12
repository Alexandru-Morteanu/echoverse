'use client';

import { Button, ButtonLink } from '@/components/ui';

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="mt-1.5 max-w-sm text-sm text-muted">The page could not load. Try again; if it keeps happening, go back to your dashboard.</p>
      {error.digest && <p className="mt-3 font-mono text-[11px] text-subtle">Code: {error.digest}</p>}
      <div className="mt-6 flex gap-2">
        <Button onClick={reset}>Try again</Button>
        <ButtonLink href="/" variant="outline">Home</ButtonLink>
      </div>
    </div>
  );
}
