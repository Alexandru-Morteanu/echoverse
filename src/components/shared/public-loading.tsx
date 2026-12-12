import { Skeleton } from '@/components/ui';
import { Logo } from './logo';

/**
 * Instant loading state for public profile pages (artists, labels, events).
 * Mirrors PublicFrame's layout without its data-dependent header, so it can show before any data arrives.
 */
export function PublicLoading() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-bg/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Logo />
          <Skeleton className="h-8 w-28" />
        </div>
      </header>
      <main className="glow flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12" aria-busy="true" aria-label="Se încarcă">
          <div className="flex items-center gap-4">
            <Skeleton className="size-16 shrink-0 rounded-2xl" />
            <div className="min-w-0 flex-1">
              <Skeleton className="mb-2 h-8 w-64 max-w-full" />
              <Skeleton className="h-4 w-40 max-w-full" />
            </div>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Skeleton className="h-64 lg:col-span-2" />
            <Skeleton className="h-64" />
          </div>
        </div>
      </main>
    </div>
  );
}
