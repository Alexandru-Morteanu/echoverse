import * as React from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { EventType } from '@/lib/types';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { cn } from '@/lib/utils';
import { labelClass } from '@/components/ui';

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

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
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
  return `${MONTHS[m - 1]} ${y}`;
}

function Chip({ item }: { item: CalendarItem }) {
  const cls = cn(
    'block truncate border-l pl-1.5 text-[11px] leading-snug transition-colors',
    item.muted ? 'border-line text-subtle' : 'border-fg/50 text-fg',
    item.href && 'hover:text-accent-soft',
  );
  const label = `${item.title} · ${EVENT_TYPE_LABEL[item.eventType]}`;
  return item.href ? (
    <Link href={item.href} className={cls} title={label}>{item.title}</Link>
  ) : (
    <span className={cls} title={label}>{item.title}</span>
  );
}

const navLink = 'rounded-lg p-1.5 text-muted transition-colors hover:bg-fg/[0.04] hover:text-fg';

export function MonthCalendar({
  items, month, basePath, today = todayIso(), emptyText = 'Nothing scheduled this month.',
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

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Link href={`${basePath}?m=${prev}`} className={navLink} aria-label="Previous month" scroll={false}>
            <ChevronLeft className="size-4" />
          </Link>
          <h2 className="min-w-36 text-center font-medium">{monthLabel(month)}</h2>
          <Link href={`${basePath}?m=${next}`} className={navLink} aria-label="Next month" scroll={false}>
            <ChevronRight className="size-4" />
          </Link>
        </div>
        <div className="flex items-center gap-5">
          {month !== today.slice(0, 7) && (
            <Link href={`${basePath}?m=${today.slice(0, 7)}`} className="text-sm text-subtle hover:text-fg" scroll={false}>Today</Link>
          )}
          <span className={labelClass}>{inMonth.length} {inMonth.length === 1 ? 'event' : 'events'}</span>
        </div>
      </div>

      {/* Grid (tablet and up) */}
      <div className="hidden md:block">
        <div className="grid grid-cols-7 border-b border-line pb-2">
          {WEEKDAYS.map((d) => <div key={d} className={cn(labelClass, 'px-2')}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: cellCount }, (_, idx) => {
            const dayNum = idx - firstWeekday + 1;
            const valid = dayNum >= 1 && dayNum <= daysInMonth;
            const iso = `${month}-${pad(dayNum)}`;
            const dayItems = valid ? (byDay.get(iso) ?? []) : [];
            const isToday = valid && iso === today;
            return (
              <div key={idx} className={cn('min-h-24 border-b border-line p-2', idx % 7 !== 6 && 'border-r')}>
                {valid && (
                  <>
                    <div
                      className={cn(
                        'mb-1.5 flex size-5 items-center justify-center rounded-full text-xs tabular-nums',
                        isToday ? 'bg-fg font-semibold text-bg' : idx % 7 >= 5 ? 'text-subtle' : 'text-muted',
                      )}
                    >
                      {dayNum}
                    </div>
                    <div className="space-y-1">
                      {dayItems.slice(0, MAX_CHIPS).map((i) => <Chip key={i.id} item={i} />)}
                      {dayItems.length > MAX_CHIPS && (
                        <div className="text-[11px] text-subtle">+{dayItems.length - MAX_CHIPS} more</div>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Agenda (all sizes; the only view on mobile) */}
      {inMonth.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted md:hidden">{emptyText}</p>
      ) : (
        <div>
          <h3 className={cn(labelClass, 'mb-3 hidden md:block')}>This month</h3>
          <ul className="divide-y divide-line border-t border-line md:border-t-0">
            {inMonth.map((i) => {
              const d = dayOf(i.date);
              const dayNum = Number(d.slice(8, 10));
              const weekday = (new Date(Date.UTC(year, mon - 1, dayNum)).getUTCDay() + 6) % 7;
              return (
                <li key={i.id} className={cn('flex items-center gap-4 py-4', i.muted && 'opacity-60')}>
                  <div className="w-9 shrink-0 text-center">
                    <div className="text-lg leading-none font-semibold tabular-nums">{dayNum}</div>
                    <div className="mt-1 font-mono text-[10px] tracking-[0.14em] text-subtle uppercase">{WEEKDAYS[weekday]}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    {i.href ? (
                      <Link href={i.href} className="block truncate font-medium hover:text-accent-soft">{i.title}</Link>
                    ) : (
                      <span className="block truncate font-medium">{i.title}</span>
                    )}
                    <div className="truncate text-sm text-muted">
                      {EVENT_TYPE_LABEL[i.eventType]}
                      {i.subtitle ? ` · ${i.subtitle}` : ''}
                    </div>
                  </div>
                  {i.badge && <div className="shrink-0">{i.badge}</div>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
