import * as React from 'react';
import { labelClass } from '@/components/ui';
import { cn } from '@/lib/utils';

export function PageHeader({ title, subtitle, action, eyebrow }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode; eyebrow?: React.ReactNode }) {
  return (
    <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className={cn(labelClass, 'mb-3 flex flex-wrap items-center gap-3')}>{eyebrow}</div>}
        <h1 className="font-hero text-3xl leading-[0.95] font-extrabold tracking-tight uppercase break-words sm:text-[2.6rem]">{title}</h1>
        {subtitle && <p className="mt-3 max-w-xl text-sm break-words text-muted">{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  );
}

/** Figures on one line: "1 upcoming   0 accepted   5 past shows". `lg` for the headline figures of a dashboard. */
export function StatLine({ items, size = 'sm', className }: { items: { label: string; value: React.ReactNode }[]; size?: 'sm' | 'lg'; className?: string }) {
  return (
    <p className={cn('flex flex-wrap items-baseline text-sm text-muted', size === 'lg' ? 'gap-x-10 gap-y-3' : 'gap-x-6 gap-y-1', className)}>
      {items.map((it) => (
        <span key={it.label} className="whitespace-nowrap">
          <span className={cn('text-fg tabular-nums', size === 'lg' ? 'mr-1.5 text-2xl font-semibold tracking-tight' : 'font-medium')}>{it.value}</span> {it.label}
        </span>
      ))}
    </p>
  );
}

/** A number with a small label above it. No box. */
export function StatCard({ label, value, delta, hint }: { label: string; value: React.ReactNode; delta?: number | null; icon?: React.ReactNode; hint?: string }) {
  return (
    <div className="min-w-0">
      <div className={labelClass}>{label}</div>
      <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums break-words sm:text-3xl">{value}</div>
      {delta !== undefined && delta !== null && (
        <div className={cn('mt-1 font-mono text-[11px]', delta >= 0 ? 'text-good' : 'text-bad')}>
          {delta >= 0 ? '+' : '−'}{Math.abs(delta).toFixed(1)}% vs last month
        </div>
      )}
      {hint && <div className="mt-1 text-xs text-subtle">{hint}</div>}
    </div>
  );
}
