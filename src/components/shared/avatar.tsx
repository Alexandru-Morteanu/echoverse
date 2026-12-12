import { avatarGradient, initials } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Initials + gradient only — never photos of real people (PLAN.md §2.4). */
export function Avatar({ name, size = 40, className, square }: { name: string; size?: number; className?: string; square?: boolean }) {
  return (
    <div
      className={cn('flex shrink-0 items-center justify-center font-semibold text-white', square ? 'rounded-xl' : 'rounded-full', className)}
      style={{ width: size, height: size, background: avatarGradient(name), fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials(name)}
    </div>
  );
}
