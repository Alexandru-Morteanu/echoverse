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
              <stop offset="0%" stopColor="#c0283a" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#c0283a" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="soc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60a5fa" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#60a5fa" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgb(255 255 255 / 0.05)" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: '#9090a6', fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(v: number) => formatCompact(v)} tick={{ fill: '#9090a6', fontSize: 12 }} axisLine={false} tickLine={false} width={48} />
          <Tooltip
            contentStyle={{ background: '#15151d', border: '1px solid #262632', borderRadius: 12, fontSize: 12 }}
            labelStyle={{ color: '#ededf3' }}
            formatter={(v, name) => [formatNumber(Number(v)), name === 'listeners' ? 'Ascultători lunari' : 'Urmăritori social']}
          />
          <Area type="monotone" dataKey="social" stroke="#60a5fa" strokeWidth={1.5} fill="url(#soc)" />
          <Area type="monotone" dataKey="listeners" stroke="#f19aa3" strokeWidth={2.5} fill="url(#lis)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
