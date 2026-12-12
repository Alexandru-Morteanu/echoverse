'use client';

import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

export const THEME_KEY = 'sb-theme';

/** Runs in <head> before paint, so the saved theme applies without a flash. */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

/** Light / dark switch. Dark is the default; the choice is kept in localStorage. */
export function ThemeToggle({ className }: { className?: string }) {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Schimbă tema (luminoasă / întunecată)"
      title="Schimbă tema"
      className={cn('rounded-lg p-2 text-muted transition-colors hover:bg-card-hover hover:text-fg', className)}
    >
      {/* Icons swap purely in CSS, so server and client render the same markup. */}
      <Sun className="size-4 [html[data-theme=light]_&]:hidden" />
      <Moon className="hidden size-4 [html[data-theme=light]_&]:block" />
    </button>
  );
}
