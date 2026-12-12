import Link from 'next/link';
import { CalendarDays, ClipboardList, Megaphone } from 'lucide-react';
import { listMyApplications } from '@/lib/db/queries';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEur } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { StatusChip } from '@/components/shared/status';
import { ButtonLink, Card, EmptyState } from '@/components/ui';

export const metadata = { title: 'Aplicațiile mele' };

export default async function MyApplicationsPage() {
  const apps = await listMyApplications();
  return (
    <>
      <PageHeader title="Aplicațiile mele" subtitle="Evenimente și campanii la care ai aplicat" />
      {apps.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-8" />}
          title="Nu ai aplicat încă"
          text="Găsește evenimente potrivite și aplică direct din platformă."
          action={<ButtonLink href="/artist/events">Vezi evenimentele</ButtonLink>}
        />
      ) : (
        <div className="space-y-2">
          {apps.map((a) => (
            <Card key={a.id} className="flex items-center gap-4 p-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-soft">
                {a.event ? <CalendarDays className="size-4" /> : <Megaphone className="size-4" />}
              </div>
              <div className="min-w-0 flex-1">
                {a.event ? (
                  <Link href={`/events/${a.event.id}`} className="font-medium break-words hover:text-accent-soft">{a.event.title}</Link>
                ) : (
                  <span className="font-medium break-words">{a.campaign?.title}</span>
                )}
                <div className="text-xs text-muted">
                  {a.event ? `${EVENT_TYPE_LABEL[a.event.event_type]} · ${formatDate(a.event.date)} · ${a.event.city}` : 'Campanie casă de discuri'}
                  {a.proposed_fee_eur ? ` · propus ${formatEur(a.proposed_fee_eur)}` : ''}
                </div>
              </div>
              <StatusChip status={a.status} />
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
