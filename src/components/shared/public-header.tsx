import { getCurrentProfile } from '@/lib/db/queries';
import { ROLE_HOME } from '@/lib/auth/guard';
import { ButtonLink } from '@/components/ui';
import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';

export async function PublicHeader() {
  const profile = await getCurrentProfile();
  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-bg/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Logo />
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {profile ? (
            <ButtonLink href={ROLE_HOME[profile.role]} size="sm">Panoul meu</ButtonLink>
          ) : (
            <>
              <ButtonLink href="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">Autentificare</ButtonLink>
              <ButtonLink href="/register" size="sm">Creează cont</ButtonLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-line/60 py-8 text-center text-xs text-subtle">
      SoundBridge · prototip HACKSTAGE 2026 · Entitățile marcate „Date demonstrative” sunt fictive · Onorariile sunt estimări
    </footer>
  );
}
