import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarDays, MapPin } from 'lucide-react';
import { getCurrentProfile, getProfileName, getThread } from '@/lib/db/queries';
import { getDb } from '@/lib/db';
import { analyzeOffer } from '@/lib/ai/offer';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatDateTime, formatEur } from '@/lib/format';
import { Avatar } from '@/components/shared/avatar';
import { AiMarker, SourceBadge } from '@/components/shared/badges';
import { Badge, Card } from '@/components/ui';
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
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0">
        <Link href="/inbox" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" /> Inbox</Link>
        <Card className="overflow-hidden">
          <div className="flex items-center gap-3 border-b border-line p-4">
            <Avatar name={otherName} size={40} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 font-semibold break-words">{otherName}</span>
                {!isArtist && <SourceBadge artist={artist} />}
              </div>
              <div className="truncate text-sm text-muted">{thread.subject}</div>
            </div>
          </div>
          {(event || campaign) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-surface px-4 py-2.5 text-xs text-muted">
              {event && (
                <>
                  <Link href={`/events/${event.id}`} className="font-medium text-fg hover:text-accent-soft">{event.title}</Link>
                  <Badge>{EVENT_TYPE_LABEL[event.event_type]}</Badge>
                  <span className="flex items-center gap-1"><CalendarDays className="size-3" />{formatDate(event.date)}</span>
                  <span className="flex items-center gap-1"><MapPin className="size-3" />{event.city}</span>
                </>
              )}
              {campaign && <span>Campaign: <span className="text-fg">{campaign.title}</span></span>}
            </div>
          )}
          {!isArtist && !artist.profile_id && (
            <div className="border-b border-line bg-info/5 px-4 py-2.5 text-xs text-info">
              This artist hasn’t claimed their profile yet. They will get the message once they do.
            </div>
          )}
          <div className="space-y-4 p-4 sm:p-5">
            {messages.map((m) => {
              const mine = m.sender_profile_id === profile.id;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${mine ? 'rounded-br-sm bg-accent/20 text-fg' : 'rounded-bl-sm border border-line bg-surface'}`}>
                    <div className="whitespace-pre-line break-words">{m.body}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                      <span>{formatDateTime(m.created_at)}</span>
                      {m.offer_fee_eur != null && <Badge tone="accent">Offer: {formatEur(m.offer_fee_eur)}</Badge>}
                      {m.ai_assisted && <AiMarker />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {!showNegotiation && (
            <div className="border-t border-line p-4">
              <Composer threadId={thread.id} canOffer={!isArtist} />
            </div>
          )}
        </Card>
      </div>

      {showNegotiation && analysis?.ok && analysis.data && (
        <div className="lg:pt-9">
          <NegotiationPanel threadId={thread.id} analysis={analysis.data} eventType={event ? EVENT_TYPE_LABEL[event.event_type] : 'event'} acceptedFeeEur={contract?.proposed_fee_eur ?? null} />
        </div>
      )}
    </div>
  );
}
