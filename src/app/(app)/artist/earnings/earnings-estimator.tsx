'use client';

import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Info, RotateCcw } from 'lucide-react';
import type { Tier } from '@/lib/types';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { clampCount, estimateRevenue, EVENT_TYPES, PER_STREAM_EUR, type EventCounts } from '@/lib/scoring/revenue';
import { formatCompact, formatEur, formatEurRange, formatNumber } from '@/lib/format';
import { EstimateTag } from '@/components/shared/badges';
import { Button, Card, CardBody, CardHeader, Field, Input } from '@/components/ui';

const SLIDER_MAX = 30;
const SHORT_LABEL: Record<keyof EventCounts, string> = {
  zilele_orasului: 'Town days',
  corporate: 'Corporate',
  privat: 'Private',
  club: 'Club',
  festival: 'Festival',
};

export function EarningsEstimator({ tier, defaults, listeners }: { tier: Tier; defaults: EventCounts; listeners: number | null }) {
  const [counts, setCounts] = useState<EventCounts>(defaults);
  const [streams, setStreams] = useState('');
  const monthlyStreams = streams.trim() === '' ? null : Number(streams.replace(/\D/g, ''));
  const est = useMemo(() => estimateRevenue({ tier, counts, monthlyStreams }), [tier, counts, monthlyStreams]);
  const setCount = (type: keyof EventCounts, value: number) => setCounts((c) => ({ ...c, [type]: clampCount(value) }));
  const fromHistory = EVENT_TYPES.some((t) => defaults[t] > 0);
  const chartData = est.rows.map((r) => ({ name: SHORT_LABEL[r.eventType], min: r.min, max: r.max }));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <Card className="lg:col-span-2">
        <CardHeader
          title="Events per year"
          subtitle={fromHistory ? 'Prefilled from your shows in the last 12 months' : 'No shows found in the last 12 months, fill in manually'}
          action={
            <Button variant="ghost" size="sm" onClick={() => { setCounts(defaults); setStreams(''); }} title="Reset" aria-label="Reset">
              <RotateCcw className="size-4" />
            </Button>
          }
        />
        <CardBody className="space-y-5">
          {EVENT_TYPES.map((type) => {
            const row = est.rows.find((r) => r.eventType === type)!;
            return (
              <div key={type}>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <label htmlFor={`count-${type}`} className="text-sm font-medium">{EVENT_TYPE_LABEL[type]}</label>
                  <Input
                    id={`count-${type}`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    value={counts[type]}
                    onChange={(e) => setCount(type, Number(e.target.value))}
                    className="h-8 w-20 text-right"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(SLIDER_MAX, counts[type])}
                  value={counts[type]}
                  onChange={(e) => setCount(type, Number(e.target.value))}
                  aria-label={`Number of events: ${EVENT_TYPE_LABEL[type]}`}
                  className="w-full accent-accent"
                />
                <div className="mt-0.5 text-xs text-subtle">
                  {formatEurRange(row.unitMin, row.unitMax)} per event
                </div>
              </div>
            );
          })}
          <Field
            label="Streams per month (optional)"
            hint={`Calculated at €${PER_STREAM_EUR.min}–${PER_STREAM_EUR.max} per stream${listeners ? ` · you have ~${formatNumber(listeners)} monthly listeners` : ''}`}
          >
            <Input inputMode="numeric" placeholder="e.g. 150000" value={streams} onChange={(e) => setStreams(e.target.value)} />
          </Field>
        </CardBody>
      </Card>

      <div className="space-y-4 lg:col-span-3">
        <Card>
          <CardBody className="pt-5">
            <div className="flex items-center text-xs font-medium text-muted">Estimated yearly income <EstimateTag /></div>
            <div className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{formatEurRange(est.total.min, est.total.max)}</div>
            <div className="mt-1 text-sm text-muted">
              {formatNumber(est.events)} events · live {formatEurRange(est.live.min, est.live.max)}
              {est.streaming && <> · streaming {formatEurRange(est.streaming.min, est.streaming.max)}</>}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={<span className="flex items-center">By event type <EstimateTag /></span>} subtitle="Yearly minimum and maximum, from the estimated fees for your level" />
          <CardBody>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barGap={2}>
                  <CartesianGrid stroke="var(--color-line)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: 'var(--color-muted)', fontSize: 12 }} axisLine={false} tickLine={false} interval={0} />
                  <YAxis tickFormatter={(v: number) => formatCompact(v)} tick={{ fill: 'var(--color-muted)', fontSize: 12 }} axisLine={false} tickLine={false} width={48} />
                  <Tooltip
                    cursor={{ fill: 'var(--color-card-hover)' }}
                    contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-line)', borderRadius: 12, fontSize: 12 }}
                    labelStyle={{ color: 'var(--color-fg)' }}
                    formatter={(v, name) => [formatEur(Number(v)), name === 'min' ? 'Minimum' : 'Maximum']}
                  />
                  <Bar dataKey="min" fill="var(--color-accent)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="max" fill="var(--color-accent-soft)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 divide-y divide-line text-sm">
              {est.rows.map((r) => (
                <div key={r.eventType} className="flex items-center justify-between gap-3 py-2">
                  <span className="text-muted">{EVENT_TYPE_LABEL[r.eventType]} <span className="text-subtle">× {r.count}</span></span>
                  <span className="font-medium">{r.count ? formatEurRange(r.min, r.max) : '—'}</span>
                </div>
              ))}
              {est.streaming && (
                <div className="flex items-center justify-between gap-3 py-2">
                  <span className="text-muted">Streaming <span className="text-subtle">× 12 months</span></span>
                  <span className="font-medium">{formatEurRange(est.streaming.min, est.streaming.max)}</span>
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        <p className="flex gap-2 text-xs leading-relaxed text-subtle">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          These are rough estimates, calculated from demo fee ranges for your level and event type. They exclude taxes, management fees, travel and production costs, and are not a guaranteed income.
        </p>
      </div>
    </div>
  );
}
