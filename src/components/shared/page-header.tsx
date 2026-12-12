import * as React from 'react';

export function PageHeader({ title, subtitle, action, eyebrow }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode; eyebrow?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5 text-xs font-medium uppercase tracking-wider text-accent-soft">{eyebrow}</div>}
        <h1 className="font-display text-2xl font-bold tracking-tight break-words sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm break-words text-muted sm:text-base">{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function StatCard({ label, value, delta, icon, hint }: { label: string; value: React.ReactNode; delta?: number | null; icon?: React.ReactNode; hint?: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-card p-4">
      <div className="flex items-center justify-between gap-2 text-muted">
        <span className="min-w-0 text-xs font-medium">{label}</span>
        {icon}
      </div>
      <div className="mt-2 text-xl font-bold tracking-tight break-words sm:text-2xl">{value}</div>
      {delta !== undefined && delta !== null && (
        <div className={`mt-1 text-xs font-medium ${delta >= 0 ? 'text-good' : 'text-bad'}`}>
          {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1).replace('.', ',')}% față de luna trecută
        </div>
      )}
      {hint && <div className="mt-1 text-xs text-subtle">{hint}</div>}
    </div>
  );
}
