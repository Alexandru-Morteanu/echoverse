'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCompact, formatEur } from '@/lib/format';

export interface EarningsPoint { month: string; earned: number; confirmed: number }

/** Contract money per month: paid shows (solid) and confirmed upcoming shows (light). One y-axis, euros. */
export function EarningsChart({ data }: { data: EarningsPoint[] }) {
  return (
    <div>
      <div className="mb-2 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-accent" /> Earned</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-accent bg-accent/25" /> Confirmed</span>
      </div>
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -8, bottom: 0 }} barCategoryGap="25%">
            <CartesianGrid stroke="var(--color-line)" vertical={false} />
            <XAxis dataKey="month" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
            <YAxis tickFormatter={(v: number) => `€${formatCompact(v)}`} tick={{ fill: 'var(--color-muted)', fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
            <Tooltip
              cursor={{ fill: 'var(--color-fg)', fillOpacity: 0.04 }}
              contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-line)', borderRadius: 12, fontSize: 12 }}
              labelStyle={{ color: 'var(--color-fg)' }}
              itemStyle={{ color: 'var(--color-fg)' }}
              formatter={(v, name) => (Number(v) ? [formatEur(Number(v)), name === 'earned' ? 'Earned' : 'Confirmed'] : [null, null])}
            />
            <Bar dataKey="earned" stackId="m" fill="var(--color-accent)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="confirmed" stackId="m" fill="var(--color-accent)" fillOpacity={0.25} stroke="var(--color-accent)" strokeWidth={1.5} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
