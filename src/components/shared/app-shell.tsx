'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  CalendarDays, CalendarRange, ClipboardList, LayoutDashboard, LogOut, Megaphone, MessageSquare, MoreHorizontal, Search, UserRound,
} from 'lucide-react';
import type { Role } from '@/lib/types';
import { signOut } from '@/lib/actions/auth';
import { cn } from '@/lib/utils';
import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';

type Item = { href: string; label: string; short?: string; icon: React.ComponentType<{ className?: string }>; mobile?: boolean };

const NAV: Record<Role, Item[]> = {
  artist: [
    { href: '/artist', label: 'Dashboard', icon: LayoutDashboard, mobile: true },
    { href: '/artist/events', label: 'Events', icon: CalendarDays, mobile: true },
    { href: '/artist/calendar', label: 'Calendar', icon: CalendarRange, mobile: true },
    { href: '/inbox', label: 'Inbox', icon: MessageSquare, mobile: true },
    { href: '/artist/profile', label: 'Profile', icon: UserRound, mobile: true },
  ],
  label: [
    { href: '/label', label: 'Dashboard', icon: LayoutDashboard, mobile: true },
    { href: '/label/discover', label: 'Discover artists', short: 'Discover', icon: Search, mobile: true },
    { href: '/label/campaigns', label: 'Campaigns', icon: Megaphone, mobile: true },
    { href: '/label/applications', label: 'Applications', icon: ClipboardList, mobile: true },
    { href: '/inbox', label: 'Inbox', icon: MessageSquare, mobile: true },
  ],
  organizer: [
    { href: '/organizer', label: 'Dashboard', icon: LayoutDashboard, mobile: true },
    { href: '/organizer/events', label: 'My events', short: 'Events', icon: CalendarDays, mobile: true },
    { href: '/organizer/applications', label: 'Applications', icon: ClipboardList, mobile: true },
    { href: '/organizer/calendar', label: 'Calendar', icon: CalendarRange },
    { href: '/inbox', label: 'Inbox', icon: MessageSquare, mobile: true },
  ],
};

const ROLE_LABEL: Record<Role, string> = { artist: 'Artist', label: 'Label', organizer: 'Organizer' };

/** Minimal shell: text-only sidebar, a small red bar on the active page, no boxes. */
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
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-56 flex-col border-r border-line bg-bg md:flex">
        <div className="px-6 pt-7 pb-10">
          <Logo href="/" />
        </div>
        <nav className="flex-1 space-y-1">
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              aria-current={isActive(it.href) ? 'page' : undefined}
              className={cn(
                'relative flex items-center justify-between px-6 py-1.5 text-sm transition-colors',
                isActive(it.href)
                  ? 'text-fg before:absolute before:top-1/2 before:left-0 before:h-4 before:w-0.5 before:-translate-y-1/2 before:bg-accent'
                  : 'text-muted hover:text-fg',
              )}
            >
              {it.label}
              {it.href === '/inbox' && unread > 0 && <span className="font-mono text-[11px] tabular-nums text-accent-soft">{unread}</span>}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1 border-t border-line px-6 py-5">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm">{name}</div>
            <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">{ROLE_LABEL[role]}</div>
          </div>
          <ThemeToggle />
          <button onClick={logout} disabled={pending} className="-mr-2 rounded-lg p-2 text-muted hover:text-fg" title="Sign out" aria-label="Sign out">
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>

      {/* Top bar (mobile) */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-bg px-4 py-3 md:hidden">
        <Logo href="/" />
        <div className="flex items-center gap-1">
          <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">{ROLE_LABEL[role]}</span>
          <ThemeToggle />
          <button onClick={logout} disabled={pending} className="rounded-lg p-2 text-muted hover:text-fg" aria-label="Sign out">
            <LogOut className="size-4" />
          </button>
        </div>
      </header>

      <main className="pb-24 md:pb-16 md:pl-56">
        <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 md:px-12 md:py-14">{children}</div>
      </main>

      {/* Bottom nav (mobile) */}
      {moreOpen && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setMoreOpen(false)} />}
      {moreOpen && (
        <div className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 rounded-xl border border-line bg-bg p-2 md:hidden">
          {moreItems.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              onClick={() => setMoreOpen(false)}
              className={cn('flex items-center gap-3 rounded-lg px-3 py-3 text-sm', isActive(it.href) ? 'text-fg' : 'text-muted')}
            >
              <it.icon className="size-4" /> {it.label}
            </Link>
          ))}
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] md:hidden">
        {mobileItems.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            aria-current={isActive(it.href) ? 'page' : undefined}
            className={cn('relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px]', isActive(it.href) ? 'text-fg' : 'text-subtle')}
          >
            <it.icon className="size-5" />
            {it.short ?? it.label}
            {it.href === '/inbox' && unread > 0 && <span className="absolute top-1.5 right-[calc(50%-14px)] size-1.5 rounded-full bg-accent" />}
          </Link>
        ))}
        {moreItems.length > 0 && (
          <button
            onClick={() => setMoreOpen((o) => !o)}
            className={cn('flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px]', moreOpen || moreItems.some((i) => isActive(i.href)) ? 'text-fg' : 'text-subtle')}
            aria-expanded={moreOpen}
          >
            <MoreHorizontal className="size-5" />
            More
          </button>
        )}
      </nav>
    </div>
  );
}
