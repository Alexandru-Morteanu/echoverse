import * as React from 'react';
import Link from 'next/link';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import type { EventType } from '@/lib/types';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { EVENT_TYPE_COLOR } from '@/lib/event-colors';
import { cn } from '@/lib/utils';
import { ButtonLink, Card } from '@/components/ui';

/* Server-rendered month calendar. Navigation is plain links with ?m=YYYY-MM; no client state. */

export interface CalendarItem {
  id: string;
  /** ISO date; only the first 10 chars (YYYY-MM-DD) are used. */
  date: string;
  title: string;
  eventType: EventType;
  href?: string;
  /** Secondary line in the agenda (city, organizer...). */
  subtitle?: string;
  /** Right-side element in the agenda (status badge, counts...). */
  badge?: React.ReactNode;
  /** Past / informational items rendered dimmed. */
  muted?: boolean;
}

const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ', 'Du'];
const WEEKDAYS_LONG = ['luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă', 'duminică'];
const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;
const MAX_CHIPS = 3;

/** Today's date (YYYY-MM-DD) in Romania's time zone. */
export function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

const dayOf = (iso: string) => iso.slice(0, 10);
const pad = (n: number) => String(n).padStart(2, '0');

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${pad((idx % 12) + 1)}`;
}

/**
 * Month to display: a valid ?m param wins; otherwise the month of the next upcoming item,
 * else the most recent past item, else the current month.
 */
export function resolveMonth(param: string | string[] | undefined, items: Pick<CalendarItem, 'date'>[], today = todayIso()): string {
  const p = Array.isArray(param) ? param[0] : param;
  if (p && MONTH_RE.test(p)) return p;
  const dates = items.map((i) => dayOf(i.date)).sort();
  const next = dates.find((d) => d >= today);
  const pick = next ?? dates[dates.length - 1] ?? today;
  return pick.slice(0, 7);
}

function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const name = MONTHS[m - 1]!;
  return `${name[0]!.toUpperCase()}${name.slice(1)} ${y}`;
}

function Chip({ item }: { item: CalendarItem }) {
  const color = EVENT_TYPE_COLOR[item.eventType];
  const cls = cn('block truncate rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-tight transition', item.muted && 'opacity-50', item.href && 'hover:brightness-125');
  const style = { backgroundColor: `${color}1f`, borderColor: `${color}55`, color };
  const label = `${item.title} · ${EVENT_TYPE_LABEL[item.eventType]}`;
  return item.href ? (
    <Link href={item.href} className={cls} style={style} title={label}>{item.title}</Link>
  ) : (
    <span className={cls} style={style} title={label}>{item.title}</span>
  );
}

export function MonthCalendar({
  items, month, basePath, today = todayIso(), emptyText = 'Nimic programat în această lună.',
}: {
  items: CalendarItem[];
  /** YYYY-MM */
  month: string;
  /** Route the nav links point to, e.g. "/artist/calendar". */
  basePath: string;
  today?: string;
  emptyText?: string;
}) {
  const [year, mon] = month.split('-').map(Number) as [number, number];
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const firstWeekday = (new Date(Date.UTC(year, mon - 1, 1)).getUTCDay() + 6) % 7; // Monday = 0
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

  const inMonth = items
    .filter((i) => dayOf(i.date).startsWith(`${month}-`))
    .sort((a, b) => dayOf(a.date).localeCompare(dayOf(b.date)) || a.title.localeCompare(b.title, 'ro'));
  const byDay = new Map<string, CalendarItem[]>();
  for (const i of inMonth) byDay.set(dayOf(i.date), [...(byDay.get(dayOf(i.date)) ?? []), i]);

  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const usedTypes = [...new Set(items.map((i) => i.eventType))];

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ButtonLink href={`${basePath}?m=${prev}`} variant="secondary" size="sm" aria-label="Luna anterioară" scroll={false}>
            <ChevronLeft className="size-4" />
          </ButtonLink>
          <h2 className="min-w-40 text-center font-display text-lg font-semibold">{monthLabel(month)}</h2>
          <ButtonLink href={`${basePath}?m=${next}`} variant="secondary" size="sm" aria-label="Luna următoare" scroll={false}>
            <ChevronRight className="size-4" />
          </ButtonLink>
        </div>
        <div className="flex items-center gap-2">
          {month !== today.slice(0, 7) && (
            <ButtonLink href={`${basePath}?m=${today.slice(0, 7)}`} variant="ghost" size="sm" scroll={false}>Azi</ButtonLink>
          )}
          <span className="text-xs text-muted">{inMonth.length} {inMonth.length === 1 ? 'eveniment' : 'evenimente'}</span>
        </div>
      </div>

      {usedTypes.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
          {usedTypes.map((t) => (
            <span key={t} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: EVENT_TYPE_COLOR[t] }} />
              {EVENT_TYPE_LABEL[t]}
            </span>
          ))}
        </div>
      )}

      {/* Grid (tablet and up) */}
      <Card className="hidden overflow-hidden md:block">
        <div className="grid grid-cols-7 border-b border-line bg-surface text-center text-xs font-medium text-muted">
          {WEEKDAYS.map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: cellCount }, (_, idx) => {
            const dayNum = idx - firstWeekday + 1;
            const valid = dayNum >= 1 && dayNum <= daysInMonth;
            const iso = `${month}-${pad(dayNum)}`;
            const dayItems = valid ? (byDay.get(iso) ?? []) : [];
            const isToday = valid && iso === today;
            return (
              <div
                key={idx}
                className={cn(
                  'min-h-24 border-line p-1.5',
                  idx % 7 !== 6 && 'border-r',
                  idx < cellCount - 7 && 'border-b',
                  !valid && 'bg-surface/40',
                  isToday && 'bg-accent/10',
                )}
              >
                {valid && (
                  <>
                    <div className="mb-1 flex justify-end">
                      <span
                        className={cn(
                          'flex size-6 items-center justify-center rounded-full text-xs',
                          isToday ? 'bg-accent font-semibold text-white' : idx % 7 >= 5 ? 'text-subtle' : 'text-muted',
                        )}
                      >
                        {dayNum}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {dayItems.slice(0, MAX_CHIPS).map((i) => <Chip key={i.id} item={i} />)}
                      {dayItems.length > MAX_CHIPS && (
                        <div className="px-1 text-[11px] text-subtle">+{dayItems.length - MAX_CHIPS} în plus</div>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Agenda (all sizes; the only view on mobile) */}
      {inMonth.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-10 text-center md:hidden">
          <CalendarDays className="mb-2 size-7 text-subtle" />
          <p className="text-sm text-muted">{emptyText}</p>
        </div>
      ) : (
        <div className="space-y-2">
          <h3 className="hidden text-sm font-semibold text-muted md:block">Agenda lunii</h3>
          {inMonth.map((i) => {
            const d = dayOf(i.date);
            const dayNum = Number(d.slice(8, 10));
            const weekday = (new Date(Date.UTC(year, mon - 1, dayNum)).getUTCDay() + 6) % 7;
            const color = EVENT_TYPE_COLOR[i.eventType];
            const isToday = d === today;
            return (
              <Card key={i.id} className={cn('flex items-center gap-3 p-3', i.muted && 'opacity-60')}>
                <div
                  className={cn('flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border', isToday ? 'border-accent bg-accent/15' : 'border-line bg-surface')}
                >
                  <span className="text-base font-bold leading-none">{dayNum}</span>
                  <span className="mt-0.5 text-[10px] text-muted">{WEEKDAYS[weekday]}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                    {i.href ? (
                      <Link href={i.href} className="truncate font-medium hover:text-accent-soft">{i.title}</Link>
                    ) : (
                      <span className="truncate font-medium">{i.title}</span>
                    )}
                  </div>
                  <div className="truncate text-xs text-muted">
                    {WEEKDAYS_LONG[weekday]} · {EVENT_TYPE_LABEL[i.eventType]}
                    {i.subtitle ? ` · ${i.subtitle}` : ''}
                  </div>
                </div>
                {i.badge && <div className="shrink-0">{i.badge}</div>}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
