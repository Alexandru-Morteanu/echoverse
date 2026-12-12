'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  Calculator, CalendarDays, CalendarRange, ClipboardList, Disc3, LayoutDashboard, LogOut, Megaphone, MessageSquare, Mic2, MoreHorizontal, Search, Sparkles, UserRound,
} from 'lucide-react';
import type { Role } from '@/lib/types';
import { signOut } from '@/lib/actions/auth';
import { cn } from '@/lib/utils';
import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';
import { Avatar } from './avatar';

type Item = { href: string; label: string; short?: string; icon: React.ComponentType<{ className?: string }>; mobile?: boolean };

const NAV: Record<Role, Item[]> = {
  artist: [
    { href: '/artist', label: 'Panou', icon: LayoutDashboard, mobile: true },
    { href: '/artist/report', label: 'Raport AI', icon: Sparkles, mobile: true },
    { href: '/artist/events', label: 'Evenimente', icon: CalendarDays, mobile: true },
    { href: '/artist/labels', label: 'Case de discuri', short: 'Labels', icon: Disc3 },
    { href: '/artist/applications', label: 'Aplicațiile mele', icon: ClipboardList },
    { href: '/artist/calendar', label: 'Calendar', icon: CalendarRange },
    { href: '/artist/earnings', label: 'Estimator venituri', short: 'Venituri', icon: Calculator },
    { href: '/inbox', label: 'Inbox', icon: MessageSquare, mobile: true },
    { href: '/artist/voice', label: 'Vocea mea (AI)', icon: Mic2 },
    { href: '/artist/profile', label: 'Profil', icon: UserRound },
  ],
  label: [
    { href: '/label', label: 'Panou', icon: LayoutDashboard, mobile: true },
    { href: '/label/discover', label: 'Descoperă artiști', short: 'Descoperă', icon: Search, mobile: true },
    { href: '/label/campaigns', label: 'Campanii', icon: Megaphone, mobile: true },
    { href: '/label/applications', label: 'Aplicații primite', short: 'Aplicații', icon: ClipboardList, mobile: true },
    { href: '/inbox', label: 'Inbox', icon: MessageSquare, mobile: true },
  ],
  organizer: [
    { href: '/organizer', label: 'Panou', icon: LayoutDashboard, mobile: true },
    { href: '/organizer/events', label: 'Evenimentele mele', short: 'Evenimente', icon: CalendarDays, mobile: true },
    { href: '/organizer/applications', label: 'Aplicații primite', short: 'Aplicații', icon: ClipboardList, mobile: true },
    { href: '/organizer/calendar', label: 'Calendar', icon: CalendarRange },
    { href: '/inbox', label: 'Inbox', icon: MessageSquare, mobile: true },
  ],
};

const ROLE_LABEL: Record<Role, string> = { artist: 'Artist', label: 'Casă de discuri', organizer: 'Organizator' };

export function AppShell({ role, name, unread, children }: { role: Role; name: string; unread: number; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, start] = useTransition();
  const items = NAV[role];
  const mobileItems = items.filter((i) => i.mobile);
  const moreItems = items.filter((i) => !i.mobile);
  const [moreOpen, setMoreOpen] = useState(false);
  const home = items[0]!.href;
  const isActive = (href: string) => (href === home ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
  const logout = () =>
    start(async () => {
      await signOut();
      router.push('/');
      router.refresh();
    });

  return (
    <div className="min-h-dvh">
      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-surface/80 backdrop-blur md:flex">
        <div className="px-5 py-5">
          <Logo href={home} />
        </div>
        <nav className="flex-1 space-y-0.5 px-3">
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive(it.href) ? 'bg-accent/15 text-fg' : 'text-muted hover:bg-card-hover hover:text-fg',
              )}
            >
              <it.icon className={cn('size-4', isActive(it.href) && 'text-accent-soft')} />
              <span className="flex-1">{it.label}</span>
              {it.href === '/inbox' && unread > 0 && <span className="rounded-full bg-accent px-1.5 text-[10px] font-bold text-white">{unread}</span>}
            </Link>
          ))}
        </nav>
        <div className="m-3 flex items-center gap-3 rounded-2xl border border-line bg-card p-3">
          <Avatar name={name} size={36} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{name}</div>
            <div className="text-xs text-muted">{ROLE_LABEL[role]}</div>
          </div>
          <ThemeToggle />
          <button onClick={logout} disabled={pending} className="rounded-lg p-2 text-muted hover:bg-card-hover hover:text-fg" title="Ieșire" aria-label="Ieșire">
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>

      {/* Top bar (mobile) */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-bg/85 px-4 py-3 backdrop-blur md:hidden">
        <Logo href={home} />
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted">{ROLE_LABEL[role]}</span>
          <ThemeToggle />
          <button onClick={logout} disabled={pending} className="rounded-lg p-2 text-muted hover:text-fg" aria-label="Ieșire">
            <LogOut className="size-4" />
          </button>
        </div>
      </header>

      <main className="pb-24 md:pb-10 md:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:py-8">{children}</div>
      </main>

      {/* Bottom nav (mobile) */}
      {moreOpen && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setMoreOpen(false)} />}
      {moreOpen && (
        <div className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 rounded-2xl border border-line bg-card p-2 shadow-2xl md:hidden">
          {moreItems.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              onClick={() => setMoreOpen(false)}
              className={cn('flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium', isActive(it.href) ? 'bg-accent/15 text-fg' : 'text-muted')}
            >
              <it.icon className="size-4" /> {it.label}
            </Link>
          ))}
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {mobileItems.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            className={cn('relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium', isActive(it.href) ? 'text-accent-soft' : 'text-muted')}
          >
            <it.icon className="size-5" />
            {it.short ?? it.label}
            {it.href === '/inbox' && unread > 0 && <span className="absolute top-1.5 right-[calc(50%-16px)] size-2 rounded-full bg-accent" />}
          </Link>
        ))}
        {moreItems.length > 0 && (
          <button
            onClick={() => setMoreOpen((o) => !o)}
            className={cn('flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium', moreOpen || moreItems.some((i) => isActive(i.href)) ? 'text-accent-soft' : 'text-muted')}
            aria-expanded={moreOpen}
          >
            <MoreHorizontal className="size-5" />
            Mai mult
          </button>
        )}
      </nav>
    </div>
  );
}
