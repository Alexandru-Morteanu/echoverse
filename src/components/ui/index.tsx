import * as React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

/*
 * Minimal look (docs/superpowers/specs/2026-12-12-minimal-dashboard-design.md):
 * no boxes, red only on the primary button, small uppercase monospace labels as on the home page.
 */

/** Small uppercase monospace label, the same as the eyebrow on the home page. */
export const labelClass = 'font-mono text-[11px] uppercase tracking-[0.18em] text-subtle';

/* ---------------- Button ---------------- */
type Variant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'success';
type Size = 'sm' | 'md' | 'lg';
const variants: Record<Variant, string> = {
  primary: 'bg-accent text-white hover:bg-accent-hover',
  secondary: 'bg-fg/[0.06] text-fg hover:bg-fg/10',
  outline: 'border border-line text-fg hover:border-line-strong hover:bg-fg/[0.04]',
  ghost: 'text-muted hover:text-fg hover:bg-fg/[0.04]',
  danger: 'bg-bad/10 text-bad hover:bg-bad/15',
  success: 'bg-good/10 text-good hover:bg-good/15',
};
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-base gap-2',
};
export function buttonClass(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(
    'inline-flex items-center justify-center rounded-lg font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg/40',
    variants[variant],
    sizes[size],
    className,
  );
}
export function Button({
  variant = 'primary', size = 'md', className, ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}
export function ButtonLink({
  variant = 'primary', size = 'md', className, ...props
}: React.ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

/* ---------------- Card: a section, separated by a hairline, no box ---------------- */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('border-t border-line', className)} {...props} />;
}
export function CardHeader({ title, subtitle, action, className }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-start justify-between gap-3 pt-6', className)}>
      <div className="min-w-0">
        <h3 className={labelClass}>{title}</h3>
        {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
export function CardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('py-5', className)} {...props} />;
}

/* ---------------- Badge: plain small text, no pill ---------------- */
type Tone = 'neutral' | 'accent' | 'good' | 'warn' | 'bad' | 'info';
const tones: Record<Tone, string> = {
  neutral: 'text-subtle',
  accent: 'text-muted',
  good: 'text-good',
  warn: 'text-warn',
  bad: 'text-bad',
  info: 'text-muted',
};
export function Badge({ tone = 'neutral', className, ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn('inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] whitespace-nowrap [&_svg]:hidden', tones[tone], className)}
      {...props}
    />
  );
}

/* ---------------- Form ---------------- */
const field = 'w-full rounded-lg border border-line bg-transparent px-3 text-sm text-fg placeholder:text-subtle transition focus:border-fg/40 focus:outline-none';
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...props }, ref) {
  return <input ref={ref} className={cn(field, 'h-10', className)} {...props} />;
});
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(field, 'py-2.5 min-h-24 leading-relaxed', className)} {...props} />;
});
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, ...props }, ref) {
  return <select ref={ref} className={cn(field, 'h-10 pr-8 [&>option]:bg-surface', className)} {...props} />;
});
export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn('block space-y-2', className)}>
      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">{label}</span>
      {children}
      {hint && <span className="block text-xs text-subtle">{hint}</span>}
    </label>
  );
}

/* ---------------- Misc ---------------- */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-lg', className)} />;
}

export function EmptyState({ title, text, action }: { icon?: React.ReactNode; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-sm font-medium text-fg">{title}</p>
      {text && <p className="mt-1.5 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Progress({ value, className, tone = 'accent' }: { value: number; className?: string; tone?: 'accent' | 'good' | 'warn' | 'bad' }) {
  const color = { accent: 'bg-fg/60', good: 'bg-good', warn: 'bg-warn', bad: 'bg-bad' }[tone];
  return (
    <div className={cn('h-1 w-full overflow-hidden rounded-full bg-line', className)}>
      <div className={cn('h-full rounded-full', color)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}
