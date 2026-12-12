import { CalendarDays, ClipboardList, Users } from 'lucide-react';
import { getDb } from '@/lib/db';
import { getMyOrganizer, listEvents } from '@/lib/db/queries';
import { PageHeader, StatCard } from '@/components/shared/page-header';
import { MonthCalendar, resolveMonth, todayIso, type CalendarItem } from '@/components/shared/month-calendar';
import { Badge, ButtonLink, EmptyState } from '@/components/ui';

export const metadata = { title: 'Event calendar' };

export default async function OrganizerCalendarPage({ searchParams }: { searchParams: Promise<{ m?: string | string[] }> }) {
  const org = await getMyOrganizer();
  if (!org) return <EmptyState title="No organizer profile" />;
  const [{ m }, db, events] = await Promise.all([searchParams, getDb(), listEvents({ organizerId: org.id })]);
  const today = todayIso();

  const appCount = new Map<string, number>();
  for (const a of db.applications) {
    if (a.event_id) appCount.set(a.event_id, (appCount.get(a.event_id) ?? 0) + 1);
  }

  const items: CalendarItem[] = events.map((e) => {
    const n = appCount.get(e.id) ?? 0;
    return {
      id: e.id,
      date: e.date,
      title: e.title,
      eventType: e.event_type,
      href: `/organizer/events/${e.id}`,
      subtitle: `${e.city}${e.status === 'closed' ? ' · closed' : ''}`,
      badge: <Badge tone={n > 0 ? 'accent' : 'neutral'}>{n === 1 ? '1 application' : `${n} applications`}</Badge>,
      muted: e.date.slice(0, 10) < today,
    };
  });

  const month = resolveMonth(m, items, today);
  const upcoming = events.filter((e) => e.date.slice(0, 10) >= today).length;
  const totalApps = events.reduce((s, e) => s + (appCount.get(e.id) ?? 0), 0);

  return (
    <>
      <PageHeader
        title="Event calendar"
        subtitle="Your events and applications, month by month"
        action={<ButtonLink href="/organizer/events?new=1" size="sm">New event</ButtonLink>}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Upcoming events" value={upcoming} icon={<CalendarDays className="size-4" />} />
        <StatCard label="Applications" value={totalApps} icon={<ClipboardList className="size-4" />} />
        <StatCard label="Artists needed" value={events.filter((e) => e.date.slice(0, 10) >= today).reduce((s, e) => s + e.artists_needed, 0)} icon={<Users className="size-4" />} />
      </div>
      {items.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="size-8" />}
          title="No events"
          text="Create your first event and it will show up here."
          action={<ButtonLink href="/organizer/events?new=1">Create event</ButtonLink>}
        />
      ) : (
        <MonthCalendar items={items} month={month} basePath="/organizer/calendar" today={today} />
      )}
    </>
  );
}
