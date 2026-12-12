'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CalendarDays, List, Map as MapIcon, MapPin, Users } from 'lucide-react';
import type { Event, EventType, FeeRange } from '@/lib/types';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEur, formatEurRange } from '@/lib/format';
import { Badge, Card, EmptyState, Select } from '@/components/ui';
import { DemoBadge, EstimateTag } from '@/components/shared/badges';
import { EventMap } from '@/components/map/event-map';
import { EVENT_TYPE_COLOR } from '@/lib/event-colors';
import { cn } from '@/lib/utils';
import { ApplyEventButton } from '@/components/shared/apply-button';

export interface EventRow { event: Event; organizer: string; range: FeeRange; applied: boolean; genreMatch: string[] }

export function EventsExplorer({ rows }: { rows: EventRow[] }) {
  const [view, setView] = useState<'list' | 'map'>('list');
  const [type, setType] = useState<EventType | ''>('');
  const [county, setCounty] = useState('');
  const [genre, setGenre] = useState('');

  const counties = useMemo(() => [...new Set(rows.map((r) => r.event.county))].sort((a, b) => a.localeCompare(b, 'ro')), [rows]);
  const genres = useMemo(() => [...new Set(rows.flatMap((r) => r.event.genres))].sort(), [rows]);
  const filtered = rows.filter(
    (r) => (!type || r.event.event_type === type) && (!county || r.event.county === county) && (!genre || r.event.genres.includes(genre)),
  );

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="grid flex-1 grid-cols-3 gap-2">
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

      {filtered.length === 0 ? (
        <EmptyState title="Niciun eveniment pentru filtrele alese" text="Încearcă alt județ sau alt gen." />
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
                  <Link href={`/events/${r.event.id}`} className="font-semibold hover:text-accent-soft">{r.event.title}</Link>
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
              <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-3 mt-4">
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
