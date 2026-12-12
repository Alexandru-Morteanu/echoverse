import Link from 'next/link';
import { Banknote, Inbox as InboxIcon } from 'lucide-react';
import { getCurrentProfile, listMyThreads } from '@/lib/db/queries';
import { formatDateTime, formatEur } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { Avatar } from '@/components/shared/avatar';
import { Badge, EmptyState } from '@/components/ui';

export const metadata = { title: 'Inbox' };

export default async function InboxPage() {
  const [profile, threads] = await Promise.all([getCurrentProfile(), listMyThreads()]);
  const isArtist = profile?.role === 'artist';
  return (
    <>
      <PageHeader title="Inbox" subtitle={isArtist ? 'Oferte și mesaje de la organizatori și case de discuri' : 'Conversațiile tale cu artiștii'} />
      {threads.length === 0 ? (
        <EmptyState icon={<InboxIcon className="size-8" />} title="Nicio conversație încă" text={isArtist ? 'Când un organizator îți trimite o ofertă, o vezi aici.' : 'Trimite o cerere de ofertă sau un mesaj unui artist.'} />
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
          {threads.map((t) => {
            const other = isArtist ? t.counterpart_name : t.artist_name;
            const unread = t.last_message && t.last_message.sender_profile_id !== profile?.id;
            return (
              <Link key={t.id} href={`/inbox/${t.id}`} className="flex items-start gap-3 p-4 transition hover:bg-card-hover">
                <Avatar name={other} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`truncate text-sm ${unread ? 'font-semibold' : 'font-medium'}`}>{other}</span>
                    <span className="shrink-0 text-[11px] text-subtle">{formatDateTime(t.last_message?.created_at ?? t.created_at)}</span>
                  </div>
                  <div className="truncate text-sm text-fg/80">{t.subject}</div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="truncate text-xs text-muted">{t.last_message?.body.split('\n')[0]}</span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {t.last_message?.offer_fee_eur && (
                    <Badge tone="accent"><Banknote className="size-3" />{formatEur(t.last_message.offer_fee_eur)}</Badge>
                  )}
                  {unread && <span className="size-2 rounded-full bg-accent" />}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
