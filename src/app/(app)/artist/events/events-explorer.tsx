'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, List, Map as MapIcon, MapPin, SlidersHorizontal, Users, X } from 'lucide-react';
import type { Event, EventType, FeeRange } from '@/lib/types';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEur, formatEurRange } from '@/lib/format';
import { Badge, Card, EmptyState, Input, Select } from '@/components/ui';
import { DemoBadge, EstimateTag } from '@/components/shared/badges';
import { EventMap } from '@/components/map/event-map';
import { EVENT_TYPE_COLOR } from '@/lib/event-colors';
import { cn } from '@/lib/utils';
import { ApplyEventButton } from '@/components/shared/apply-button';

export interface EventRow { event: Event; organizer: string; range: FeeRange; applied: boolean; genreMatch: string[] }

type SortKey = 'date' | 'budget' | 'match';
const perArtist = (e: Event) => e.budget_total_eur / Math.max(1, e.artists_needed);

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
    return new Date(y, mo - 1, 1).toLocaleDateString('ro-RO', { month: 'long', year: 'numeric' });
  };

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
          <Select value={type} onChange={(e) => setType(e.target.value as EventType | '')} aria-label="Tip eveniment">
            <option value="">Toate tipurile</option>
            {(Object.keys(EVENT_TYPE_LABEL) as EventType[]).map((t) => <option key={t} value={t}>{EVENT_TYPE_LABEL[t]}</option>)}
          </Select>
          <Select value={county} onChange={(e) => setCounty(e.target.value)} aria-label="Județ">
            <option value="">Toate județele</option>
            {counties.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Gen">
            <option value="">Toate genurile</option>
            {genres.map((g) => <option key={g} value={g}>{g}</option>)}
          </Select>
        </div>
        <div className="flex rounded-xl border border-line bg-surface p-1">
          {(['list', 'map'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn('flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium', view === v ? 'bg-accent text-white' : 'text-muted hover:text-fg')}
            >
              {v === 'list' ? <List className="size-4" /> : <MapIcon className="size-4" />} {v === 'list' ? 'Listă' : 'Hartă'}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setAdvOpen((o) => !o)}
            aria-expanded={advOpen}
            className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium text-muted hover:text-fg"
          >
            <SlidersHorizontal className="size-4" /> Filtre avansate
            {advCount > 0 && <span className="rounded-full bg-accent px-1.5 text-[11px] text-white">{advCount}</span>}
            <ChevronDown className={cn('size-4 transition', advOpen && 'rotate-180')} />
          </button>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-muted" aria-live="polite">
              <span className="font-semibold text-fg">{filtered.length}</span> {filtered.length === 1 ? 'eveniment' : 'evenimente'} din {rows.length}
            </span>
            {anyFilter && (
              <button type="button" onClick={resetAll} className="flex items-center gap-1 text-xs text-subtle hover:text-fg">
                <X className="size-3.5" /> Resetează
              </button>
            )}
          </div>
        </div>
        {advOpen && (
          <Card className="mt-2 grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs text-muted">
              Buget minim / artist (EUR)
              <Input type="number" inputMode="numeric" min={0} step={100} placeholder="ex. 1000" value={minBudget} onChange={(e) => setMinBudget(e.target.value)} className="mt-1" />
            </label>
            <label className="text-xs text-muted">
              Din luna
              <Select value={fromMonth} onChange={(e) => setFromMonth(e.target.value)} className="mt-1">
                <option value="">Oricând</option>
                {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
              </Select>
            </label>
            <label className="text-xs text-muted">
              Până în luna
              <Select value={toMonth} onChange={(e) => setToMonth(e.target.value)} className="mt-1">
                <option value="">Oricând</option>
                {months.filter((m) => !fromMonth || m >= fromMonth).map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
              </Select>
            </label>
            <label className="text-xs text-muted">
              Sortează după
              <Select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="mt-1">
                <option value="date">Dată (cele mai apropiate)</option>
                <option value="budget">Buget / artist (descrescător)</option>
                <option value="match">Potrivire gen muzical</option>
              </Select>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-fg sm:col-span-2 lg:col-span-4">
              <input type="checkbox" checked={futureDeadline} onChange={(e) => setFutureDeadline(e.target.checked)} className="size-4 accent-[var(--color-accent)]" />
              Doar cu termen de aplicare viitor
            </label>
          </Card>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Niciun eveniment pentru filtrele alese" text="Încearcă alt județ, alt gen sau relaxează filtrele avansate." />
      ) : view === 'map' ? (
        <EventMap
          height={520}
          pins={filtered.map((r) => ({
            id: r.event.id,
            lat: r.event.lat,
            lng: r.event.lng,
            title: r.event.title,
            lines: [`${EVENT_TYPE_LABEL[r.event.event_type]} · ${formatDate(r.event.date)}`, `${r.event.city} · onorariu estimat ${formatEurRange(r.range.min_eur, r.range.max_eur)}`],
            href: `/events/${r.event.id}`,
            hrefLabel: 'Vezi evenimentul',
            color: EVENT_TYPE_COLOR[r.event.event_type],
          }))}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((r) => (
            <Card key={r.event.id} className="flex flex-col p-4 transition hover:border-line-strong">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge style={{ color: EVENT_TYPE_COLOR[r.event.event_type], borderColor: `${EVENT_TYPE_COLOR[r.event.event_type]}55`, background: `${EVENT_TYPE_COLOR[r.event.event_type]}15` }}>
                      {EVENT_TYPE_LABEL[r.event.event_type]}
                    </Badge>
                    <DemoBadge />
                  </div>
                  <Link href={`/events/${r.event.id}`} className="font-semibold break-words hover:text-accent-soft">{r.event.title}</Link>
                  <div className="text-xs text-muted">{r.organizer}</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted">
                <span className="flex items-center gap-1.5"><CalendarDays className="size-3.5" />{formatDate(r.event.date)}</span>
                <span className="flex items-center gap-1.5"><MapPin className="size-3.5" />{r.event.city}, {r.event.county}</span>
                <span className="col-span-2 flex items-center gap-1.5"><Users className="size-3.5" />{r.event.audience ?? '—'}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {r.event.genres.map((g) => (
                  <span key={g} className={cn('rounded-md px-1.5 py-0.5 text-[11px]', r.genreMatch.includes(g) ? 'bg-accent/15 text-accent-soft' : 'bg-white/5 text-muted')}>{g}</span>
                ))}
              </div>
              <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
                <div>
                  <div className="text-[11px] text-subtle">Onorariu estimat pentru tine</div>
                  <div className="font-semibold">{formatEurRange(r.range.min_eur, r.range.max_eur)}<EstimateTag /></div>
                  <div className="text-[11px] text-subtle">Buget/artist: {formatEur(r.event.budget_total_eur / r.event.artists_needed)}</div>
                </div>
                <ApplyEventButton eventId={r.event.id} title={r.event.title} applied={r.applied} suggestedFee={r.range.min_eur} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
