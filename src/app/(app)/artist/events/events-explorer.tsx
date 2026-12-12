'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Event, EventType, FeeRange } from '@/lib/types';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEurRange } from '@/lib/format';
import { EmptyState, Field, Input, Select, labelClass } from '@/components/ui';
import { EstimateTag } from '@/components/shared/badges';
import { EventMap } from '@/components/map/event-map';
import { EVENT_TYPE_COLOR } from '@/lib/event-colors';
import { cn } from '@/lib/utils';
import { ApplyEventButton } from '@/components/shared/apply-button';

export interface EventRow { event: Event; organizer: string; range: FeeRange; applied: boolean; genreMatch: string[] }

type SortKey = 'date' | 'budget' | 'match';
const perArtist = (e: Event) => e.budget_total_eur / Math.max(1, e.artists_needed);

const textToggle = (active: boolean) => cn('transition-colors', active ? 'text-fg' : 'text-subtle hover:text-fg');

export function EventsExplorer({ rows }: { rows: EventRow[] }) {
  const [view, setView] = useState<'list' | 'map'>('list');
  const [type, setType] = useState<EventType | ''>('');
  const [county, setCounty] = useState('');
  const [genre, setGenre] = useState('');

  const [advOpen, setAdvOpen] = useState(false);
  const [minBudget, setMinBudget] = useState('');
  const [fromMonth, setFromMonth] = useState('');
  const [toMonth, setToMonth] = useState('');
  const [futureDeadline, setFutureDeadline] = useState(false);
  const [sort, setSort] = useState<SortKey>('date');

  const counties = useMemo(() => [...new Set(rows.map((r) => r.event.county))].sort((a, b) => a.localeCompare(b, 'ro')), [rows]);
  const genres = useMemo(() => [...new Set(rows.flatMap((r) => r.event.genres))].sort(), [rows]);
  const months = useMemo(() => [...new Set(rows.map((r) => r.event.date.slice(0, 7)))].sort(), [rows]);

  const filtered = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const min = Number(minBudget) || 0;
    const out = rows.filter((r) => {
      const e = r.event;
      const month = e.date.slice(0, 7);
      return (
        (!type || e.event_type === type) &&
        (!county || e.county === county) &&
        (!genre || e.genres.includes(genre)) &&
        (!min || perArtist(e) >= min) &&
        (!fromMonth || month >= fromMonth) &&
        (!toMonth || month <= toMonth) &&
        (!futureDeadline || (!!e.application_deadline && e.application_deadline.slice(0, 10) >= today))
      );
    });
    const byDate = (a: EventRow, b: EventRow) => a.event.date.localeCompare(b.event.date);
    return out.sort((a, b) =>
      sort === 'budget' ? perArtist(b.event) - perArtist(a.event) || byDate(a, b)
      : sort === 'match' ? b.genreMatch.length - a.genreMatch.length || byDate(a, b)
      : byDate(a, b),
    );
  }, [rows, type, county, genre, minBudget, fromMonth, toMonth, futureDeadline, sort]);

  const advCount = [minBudget, fromMonth, toMonth].filter(Boolean).length + (futureDeadline ? 1 : 0) + (sort !== 'date' ? 1 : 0);
  const anyFilter = advCount > 0 || !!type || !!county || !!genre;
  const resetAll = () => {
    setType(''); setCounty(''); setGenre(''); setMinBudget(''); setFromMonth(''); setToMonth(''); setFutureDeadline(false); setSort('date');
  };
  const monthLabel = (m: string) => {
    const [y, mo] = m.split('-').map(Number);
    return new Date(y, mo - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  };

  return (
    <div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Select value={type} onChange={(e) => setType(e.target.value as EventType | '')} aria-label="Event type">
          <option value="">All types</option>
          {(Object.keys(EVENT_TYPE_LABEL) as EventType[]).map((t) => <option key={t} value={t}>{EVENT_TYPE_LABEL[t]}</option>)}
        </Select>
        <Select value={county} onChange={(e) => setCounty(e.target.value)} aria-label="County">
          <option value="">All counties</option>
          {counties.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Genre">
          <option value="">All genres</option>
          {genres.map((g) => <option key={g} value={g}>{g}</option>)}
        </Select>
      </div>

      <div className="mt-4 mb-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm">
        <div className="flex items-center gap-5">
          <button type="button" onClick={() => setAdvOpen((o) => !o)} aria-expanded={advOpen} className={textToggle(advOpen || advCount > 0)}>
            More filters{advCount > 0 ? ` (${advCount})` : ''}
          </button>
          {anyFilter && (
            <button type="button" onClick={resetAll} className="text-subtle hover:text-fg">Reset</button>
          )}
        </div>
        <div className="flex items-center gap-6">
          <span className={labelClass} aria-live="polite">
            {filtered.length === rows.length ? rows.length : `${filtered.length} of ${rows.length}`} {rows.length === 1 ? 'event' : 'events'} · all demo data
          </span>
          <div className="flex items-center gap-3" role="group" aria-label="View">
            {(['list', 'map'] as const).map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} className={textToggle(view === v)}>
                {v === 'list' ? 'List' : 'Map'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {advOpen && (
        <div className="mb-4 grid grid-cols-1 gap-4 border-t border-line pt-5 pb-2 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Min. budget per artist (EUR)">
            <Input type="number" inputMode="numeric" min={0} step={100} placeholder="e.g. 1000" value={minBudget} onChange={(e) => setMinBudget(e.target.value)} />
          </Field>
          <Field label="From month">
            <Select value={fromMonth} onChange={(e) => setFromMonth(e.target.value)}>
              <option value="">Any time</option>
              {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </Select>
          </Field>
          <Field label="Until month">
            <Select value={toMonth} onChange={(e) => setToMonth(e.target.value)}>
              <option value="">Any time</option>
              {months.filter((m) => !fromMonth || m >= fromMonth).map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </Select>
          </Field>
          <Field label="Sort by">
            <Select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="date">Date (soonest first)</option>
              <option value="budget">Budget per artist (highest first)</option>
              <option value="match">Genre match</option>
            </Select>
          </Field>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted sm:col-span-2 lg:col-span-4">
            <input type="checkbox" checked={futureDeadline} onChange={(e) => setFutureDeadline(e.target.checked)} className="size-3.5 accent-[var(--color-fg)]" />
            Only with an upcoming application deadline
          </label>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState title="No events match these filters" text="Try another county or genre, or loosen the filters." />
      ) : view === 'map' ? (
        <div className="mt-4">
          <EventMap
            height={520}
            pins={filtered.map((r) => ({
              id: r.event.id,
              lat: r.event.lat,
              lng: r.event.lng,
              title: r.event.title,
              lines: [`${EVENT_TYPE_LABEL[r.event.event_type]} · ${formatDate(r.event.date)}`, `${r.event.city} · estimated fee ${formatEurRange(r.range.min_eur, r.range.max_eur)}`],
              href: `/events/${r.event.id}`,
              hrefLabel: 'View event',
              color: EVENT_TYPE_COLOR[r.event.event_type],
            }))}
          />
        </div>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {filtered.map((r) => (
            <li key={r.event.id} className="flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
              <div className="min-w-0">
                <Link href={`/events/${r.event.id}`} className="font-medium break-words hover:text-accent-soft">{r.event.title}</Link>
                <div className="mt-1 text-sm text-muted">
                  {EVENT_TYPE_LABEL[r.event.event_type]} · {formatDate(r.event.date)} · {r.event.city}
                </div>
              </div>
              <div className="flex shrink-0 items-center justify-between gap-8 sm:justify-end">
                <span className="text-sm tabular-nums">
                  {formatEurRange(r.range.min_eur, r.range.max_eur)}<EstimateTag />
                </span>
                <ApplyEventButton eventId={r.event.id} title={r.event.title} applied={r.applied} suggestedFee={r.range.min_eur} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
