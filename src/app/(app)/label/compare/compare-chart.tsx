'use client';

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCompact, formatNumber } from '@/lib/format';

export interface CompareSeries { key: string; name: string }
export type CompareRow = { month: string } & Record<string, number | string | null>;

/* Neutral lines told apart by their dash, not by colour (minimal look). */
const STYLES = [
  { stroke: 'var(--color-fg)', dash: undefined },
  { stroke: 'var(--color-muted)', dash: '6 4' },
  { stroke: 'var(--color-muted)', dash: '2 3' },
];

export function CompareChart({ data, series }: { data: CompareRow[]; series: CompareSeries[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: 'var(--color-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(v: number) => formatCompact(v)} tick={{ fill: 'var(--color-muted)', fontSize: 12 }} axisLine={false} tickLine={false} width={48} />
          <Tooltip
            contentStyle={{ background: 'var(--color-bg)', border: '1px solid var(--color-line)', borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: 'var(--color-fg)' }}
            formatter={(v, name) => [formatNumber(Number(v)), name]}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: 'var(--color-muted)' }} />
          {series.map((s, i) => {
            const st = STYLES[i % STYLES.length]!;
            return (
              <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={st.stroke} strokeDasharray={st.dash} legendType="plainline" strokeWidth={2} dot={false} connectNulls />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
