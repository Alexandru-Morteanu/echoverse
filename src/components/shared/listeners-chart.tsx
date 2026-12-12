'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCompact, formatNumber } from '@/lib/format';

export interface ChartPoint { month: string; listeners: number; social: number }

export function ListenersChart({ data }: { data: ChartPoint[] }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="lis" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-accent-hover)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="var(--color-accent-hover)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="soc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-info)" stopOpacity={0.25} />
              <stop offset="100%" stopColor="var(--color-info)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: 'var(--color-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(v: number) => formatCompact(v)} tick={{ fill: 'var(--color-muted)', fontSize: 12 }} axisLine={false} tickLine={false} width={48} />
          <Tooltip
            contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-line)', borderRadius: 12, fontSize: 12 }}
            labelStyle={{ color: 'var(--color-fg)' }}
            formatter={(v, name) => [formatNumber(Number(v)), name === 'listeners' ? 'Ascultători lunari' : 'Urmăritori social']}
          />
          <Area type="monotone" dataKey="social" stroke="var(--color-info)" strokeWidth={1.5} fill="url(#soc)" />
          <Area type="monotone" dataKey="listeners" stroke="var(--color-accent-soft)" strokeWidth={2.5} fill="url(#lis)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
