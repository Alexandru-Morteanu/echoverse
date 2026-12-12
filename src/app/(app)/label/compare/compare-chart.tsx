'use client';

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCompact, formatNumber } from '@/lib/format';

export interface CompareSeries { key: string; name: string }
export type CompareRow = { month: string } & Record<string, number | string | null>;

const COLORS = ['#f19aa3', '#60a5fa', '#fbbf24'];

export function CompareChart({ data, series }: { data: CompareRow[]; series: CompareSeries[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <CartesianGrid stroke="rgb(255 255 255 / 0.05)" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: '#9090a6', fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(v: number) => formatCompact(v)} tick={{ fill: '#9090a6', fontSize: 12 }} axisLine={false} tickLine={false} width={48} />
          <Tooltip
            contentStyle={{ background: '#15151d', border: '1px solid #262632', borderRadius: 12, fontSize: 12 }}
            labelStyle={{ color: '#ededf3' }}
            formatter={(v, name) => [formatNumber(Number(v)), name]}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: '#9090a6' }} />
          {series.map((s, i) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={COLORS[i % COLORS.length]} strokeWidth={2.5} dot={false} connectNulls />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
