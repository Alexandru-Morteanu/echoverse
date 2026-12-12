'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Building2, Disc3, Loader2, Mic2 } from 'lucide-react';
import type { Role } from '@/lib/types';
import { signInDemo } from '@/lib/actions/auth';
import { cn } from '@/lib/utils';

const OPTIONS: { role: Role; label: string; who: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { role: 'artist', label: 'Intră ca artist', who: 'Mara Ilie', icon: Mic2 },
  { role: 'label', label: 'Intră ca casă de discuri', who: 'Nord Records', icon: Disc3 },
  { role: 'organizer', label: 'Intră ca organizator', who: 'Primăria Valea Argintie', icon: Building2 },
];

export function DemoLoginButtons({ layout = 'stack' }: { layout?: 'stack' | 'row' }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [active, setActive] = useState<Role | null>(null);
  const [error, setError] = useState<string | null>(null);

  const go = (role: Role) => {
    setActive(role);
    setError(null);
    start(async () => {
      const r = await signInDemo(role);
      if (r.ok && r.data) {
        router.push(r.data.redirectTo);
        router.refresh();
      } else {
        setError(r.ok ? 'Eroare' : r.error);
        setActive(null);
      }
    });
  };

  return (
    <div>
      <div className={cn('grid gap-2', layout === 'row' ? 'sm:grid-cols-3' : 'grid-cols-1')}>
        {OPTIONS.map((o) => (
          <button
            key={o.role}
            onClick={() => go(o.role)}
            disabled={pending}
            className="group flex items-center gap-3 rounded-xl border border-line bg-card px-4 py-3 text-left transition hover:border-accent/50 hover:bg-card-hover disabled:opacity-60"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent-soft">
              {pending && active === o.role ? <Loader2 className="size-4 animate-spin" /> : <o.icon className="size-4" />}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium">{o.label} <span className="text-subtle">(demo)</span></span>
              <span className="block truncate text-xs text-muted">{o.who}</span>
            </span>
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-sm text-bad">{error}</p>}
    </div>
  );
}
