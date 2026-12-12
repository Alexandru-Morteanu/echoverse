import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrentProfile, getProfileName, getThread } from '@/lib/db/queries';
import { getDb } from '@/lib/db';
import { analyzeOffer } from '@/lib/ai/offer';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatDateTime, formatEur } from '@/lib/format';
import { AiMarker, SourceBadge } from '@/components/shared/badges';
import { cn } from '@/lib/utils';
import { NegotiationPanel } from './negotiation-panel';
import { Composer } from './composer';

export const metadata = { title: 'Conversation' };

export default async function ThreadPage({ params }: { params: Promise<{ threadId: string }> }) {
  const { threadId } = await params;
  const [profile, data] = await Promise.all([getCurrentProfile(), getThread(threadId)]);
  if (!profile || !data) notFound();
  const { thread, messages, event, campaign, artist } = data;
  const isArtist = artist.profile_id === profile.id;
  const counterpartName = await getProfileName(thread.counterpart_profile_id);
  const otherName = isArtist ? counterpartName : artist.stage_name;

  // Negotiation panel: viewer is the artist and the latest counterpart message carries an offer (PLAN.md §9.5).
  const lastCounterpart = [...messages].reverse().find((m) => m.sender_profile_id !== profile.id);
  const showNegotiation = isArtist && lastCounterpart?.offer_fee_eur != null;
  const analysis = showNegotiation ? await analyzeOffer(lastCounterpart!.id) : null;
  // Already a contract? (the artist's application for this event/campaign was accepted)
  const contract = showNegotiation
    ? (await getDb()).applications.find(
        (a) => a.artist_id === artist.id && a.status === 'accepted' && (thread.event_id ? a.event_id === thread.event_id : !!thread.campaign_id && a.campaign_id === thread.campaign_id),
      )
    : undefined;

  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <Link href="/inbox" className="text-sm text-muted hover:text-fg">← Inbox</Link>

        <div className="mt-6 border-b border-line pb-5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="min-w-0 text-xl font-semibold break-words">{otherName}</h1>
            {!isArtist && <SourceBadge artist={artist} />}
          </div>
          <p className="mt-1 text-sm text-muted">{thread.subject}</p>
          {event && (
            <p className="mt-3 text-sm text-muted">
              <Link href={`/events/${event.id}`} className="text-fg hover:text-accent-soft">{event.title}</Link>
              {` · ${EVENT_TYPE_LABEL[event.event_type]} · ${formatDate(event.date)} · ${event.city}`}
            </p>
          )}
          {campaign && <p className="mt-3 text-sm text-muted">Campaign: <span className="text-fg">{campaign.title}</span></p>}
          {!isArtist && !artist.profile_id && (
            <p className="mt-3 text-sm text-muted">This artist hasn’t claimed their profile yet. They will get the message once they do.</p>
          )}
        </div>

        <div className="space-y-4 py-6">
          {messages.map((m) => {
            const mine = m.sender_profile_id === profile.id;
            return (
              <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                <div className={cn('max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed', mine ? 'bg-fg/[0.08]' : 'bg-fg/[0.03]')}>
                  <div className="whitespace-pre-line break-words">{m.body}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-[0.14em] text-subtle">
                    <span>{formatDateTime(m.created_at)}</span>
                    {m.offer_fee_eur != null && <span className="text-fg">Offer {formatEur(m.offer_fee_eur)}</span>}
                    {m.ai_assisted && <AiMarker />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {!showNegotiation && (
          <div className="border-t border-line pt-6">
            <Composer threadId={thread.id} canOffer={!isArtist} />
          </div>
        )}
      </div>

      {showNegotiation && analysis?.ok && analysis.data && (
        <NegotiationPanel threadId={thread.id} analysis={analysis.data} eventType={event ? EVENT_TYPE_LABEL[event.event_type] : 'event'} acceptedFeeEur={contract?.proposed_fee_eur ?? null} />
      )}
    </div>
  );
}
