import { CalendarDays, ClipboardList, History, MessagesSquare } from 'lucide-react';
import { getDb } from '@/lib/db';
import { getMyArtist, listAppearances, listMyApplications, listMyThreads } from '@/lib/db/queries';
import { PageHeader, StatCard } from '@/components/shared/page-header';
import { StatusChip } from '@/components/shared/status';
import { MonthCalendar, resolveMonth, todayIso, type CalendarItem } from '@/components/shared/month-calendar';
import { Badge, ButtonLink, EmptyState } from '@/components/ui';

export const metadata = { title: 'Calendar' };

export default async function ArtistCalendarPage({ searchParams }: { searchParams: Promise<{ m?: string | string[] }> }) {
  const artist = await getMyArtist();
  if (!artist) return <EmptyState title="No artist profile" />;
  const [{ m }, db, apps, threads, appearances] = await Promise.all([
    searchParams, getDb(), listMyApplications(), listMyThreads(), listAppearances(artist.id),
  ]);
  const today = todayIso();

  const items: CalendarItem[] = [];
  const eventIds = new Set<string>();

  // Events the artist applied to
  for (const a of apps) {
    if (!a.event) continue;
    eventIds.add(a.event.id);
    items.push({
      id: `app-${a.id}`,
      date: a.event.date,
      title: a.event.title,
      eventType: a.event.event_type,
      href: `/events/${a.event.id}`,
      subtitle: a.event.city,
      badge: <StatusChip status={a.status} />,
      muted: a.status === 'rejected' || a.event.date.slice(0, 10) < today,
    });
  }

  // Events discussed in conversations (negotiation without a formal application)
  for (const t of threads) {
    if (!t.event_id || eventIds.has(t.event_id)) continue;
    const ev = db.events.find((e) => e.id === t.event_id);
    if (!ev) continue;
    eventIds.add(ev.id);
    items.push({
      id: `thread-${t.id}`,
      date: ev.date,
      title: ev.title,
      eventType: ev.event_type,
      href: `/inbox/${t.id}`,
      subtitle: `${ev.city} · with ${t.counterpart_name}`,
      badge: <Badge tone="warn">Conversation</Badge>,
      muted: ev.date.slice(0, 10) < today,
    });
  }

  // Public appearances (past ones dimmed)
  for (const ap of appearances) {
    const past = ap.date.slice(0, 10) < today;
    items.push({
      id: `appearance-${ap.id}`,
      date: ap.date,
      title: ap.event_name,
      eventType: ap.event_type,
      subtitle: ap.city,
      badge: <Badge tone="neutral">{past ? 'Past show' : 'Show'}</Badge>,
      muted: past,
    });
  }

  const month = resolveMonth(m, items.filter((i) => !i.muted), today);
  const upcoming = items.filter((i) => !i.muted && i.date.slice(0, 10) >= today).length;
  const confirmed = apps.filter((a) => a.event && a.status === 'accepted').length;
  const pastCount = appearances.filter((ap) => ap.date.slice(0, 10) < today).length;

  return (
    <>
      <PageHeader
        title="Calendar"
        subtitle="Your applications, negotiations and shows, month by month"
        action={<ButtonLink href="/artist/events" variant="secondary" size="sm">Find events</ButtonLink>}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Upcoming" value={upcoming} icon={<CalendarDays className="size-4" />} />
        <StatCard label="Accepted" value={confirmed} icon={<ClipboardList className="size-4" />} />
        <StatCard label="In conversation" value={items.filter((i) => i.id.startsWith('thread-')).length} icon={<MessagesSquare className="size-4" />} />
        <StatCard label="Past shows" value={pastCount} icon={<History className="size-4" />} />
      </div>
      {items.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="size-8" />}
          title="Your calendar is empty"
          text="Apply to events and they will show up here, next to your shows."
          action={<ButtonLink href="/artist/events">Browse events</ButtonLink>}
        />
      ) : (
        <MonthCalendar items={items} month={month} basePath="/artist/calendar" today={today} />
      )}
    </>
  );
}
