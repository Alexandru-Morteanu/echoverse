import Link from 'next/link';
import { getCurrentProfile, listMyThreads } from '@/lib/db/queries';
import { formatDateTime, formatEur } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/ui';
import { cn } from '@/lib/utils';

export const metadata = { title: 'Inbox' };

export default async function InboxPage() {
  const [profile, threads] = await Promise.all([getCurrentProfile(), listMyThreads()]);
  const isArtist = profile?.role === 'artist';
  return (
    <>
      <PageHeader title="Inbox" subtitle={isArtist ? 'Offers and messages from organizers and labels' : 'Your conversations with artists'} />
      {threads.length === 0 ? (
        <EmptyState title="No conversations yet" text={isArtist ? 'When an organizer sends you an offer, you will see it here.' : 'Send an offer request or a message to an artist.'} />
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {threads.map((t) => {
            const other = isArtist ? t.counterpart_name : t.artist_name;
            const unread = t.last_message && t.last_message.sender_profile_id !== profile?.id;
            return (
              <li key={t.id}>
                <Link href={`/inbox/${t.id}`} className="group flex items-start justify-between gap-6 py-5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={cn('truncate group-hover:text-accent-soft', unread ? 'font-semibold' : 'font-medium')}>{other}</span>
                      {unread && <span className="size-1.5 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                    </div>
                    <div className="mt-0.5 truncate text-sm text-fg/80">{t.subject}</div>
                    <div className="mt-0.5 truncate text-sm text-muted">{t.last_message?.body.split('\n')[0]}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono text-[11px] text-subtle">{formatDateTime(t.last_message?.created_at ?? t.created_at)}</div>
                    {t.last_message?.offer_fee_eur && <div className="mt-1.5 text-sm tabular-nums">{formatEur(t.last_message.offer_fee_eur)}</div>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
