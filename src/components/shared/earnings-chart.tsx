'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCompact, formatEur } from '@/lib/format';

export interface EarningsPoint { month: string; earned: number; confirmed: number }

/** Contract money per month: paid shows (solid) and confirmed upcoming shows (light). One y-axis, euros. */
export function EarningsChart({ data }: { data: EarningsPoint[] }) {
  return (
    <div>
      <div className="mb-3 flex gap-5 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-fg/80" /> Earned</span>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-fg/25" /> Confirmed</span>
      </div>
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -8, bottom: 0 }} barCategoryGap="25%">
            <CartesianGrid stroke="var(--color-line)" vertical={false} />
            <XAxis dataKey="month" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
            <YAxis tickFormatter={(v: number) => `€${formatCompact(v)}`} tick={{ fill: 'var(--color-muted)', fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
            <Tooltip
              cursor={{ fill: 'var(--color-fg)', fillOpacity: 0.04 }}
              contentStyle={{ background: 'var(--color-bg)', border: '1px solid var(--color-line)', borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: 'var(--color-fg)' }}
              itemStyle={{ color: 'var(--color-fg)' }}
              formatter={(v, name) => (Number(v) ? [formatEur(Number(v)), name === 'earned' ? 'Earned' : 'Confirmed'] : [null, null])}
            />
            <Bar dataKey="earned" stackId="m" fill="var(--color-fg)" fillOpacity={0.8} radius={[3, 3, 0, 0]} />
            <Bar dataKey="confirmed" stackId="m" fill="var(--color-fg)" fillOpacity={0.25} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
