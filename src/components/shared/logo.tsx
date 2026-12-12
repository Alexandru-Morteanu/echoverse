import Link from 'next/link';
import { cn } from '@/lib/utils';

export function Logo({ href = '/', className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn('flex items-center gap-2 font-display text-lg font-bold tracking-tight', className)}>
      <span className="relative flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-fuchsia-500 shadow-lg shadow-accent/30">
        <svg viewBox="0 0 24 24" className="size-4 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M4 14v-4M8 17V7M12 20V4M16 17V7M20 14v-4" />
        </svg>
      </span>
      <span>
        Sound<span className="text-accent-soft">Bridge</span>
      </span>
    </Link>
  );
}
