import { ButtonLink } from '@/components/ui';

export default function NotFound() {
  return (
    <div className="glow flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <div className="font-display text-7xl font-bold text-accent-soft">404</div>
      <h1 className="mt-2 text-xl font-semibold">Pagina nu există</h1>
      <p className="mt-1 text-muted">Poate a fost mutată sau linkul e greșit.</p>
      <ButtonLink href="/" className="mt-6">Înapoi acasă</ButtonLink>
    </div>
  );
}
