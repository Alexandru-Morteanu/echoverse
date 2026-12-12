import { PublicFooter, PublicHeader } from './public-header';

export function PublicFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main className="glow flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">{children}</div>
      </main>
      <PublicFooter />
    </div>
  );
}
