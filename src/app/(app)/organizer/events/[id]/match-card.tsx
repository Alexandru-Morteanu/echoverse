'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ArrowRight, ChevronDown, Loader2 } from 'lucide-react';
import type { Appearance, Artist, FeeRange, MatchResult, Tier } from '@/lib/types';
import { draftOfferRequest } from '@/lib/ai/offer';
import { startThread } from '@/lib/actions/inbox';
import { formatEur, formatEurRange } from '@/lib/format';
import { TIER_LABEL } from '@/lib/scoring/fees';
import { Badge, Button, Field, Input, Textarea } from '@/components/ui';
import { Dialog } from '@/components/ui/dialog';
import { AiMarker, EstimateTag, ScorePill, SourceBadge } from '@/components/shared/badges';
import { AppearancesMap } from '@/components/map/AppearancesMap';

export interface MatchCardData {
  match: MatchResult;
  artist: Pick<Artist, 'id' | 'slug' | 'stage_name' | 'genres' | 'city' | 'source' | 'claim_status' | 'profile_id'>;
  tier: Tier;
  range: FeeRange;
  appearances: Appearance[];
  threadId: string | null;
}

const actionLink = 'group inline-flex items-center gap-1.5 text-sm font-medium text-fg hover:text-accent-soft';

export function MatchCard({ rank, data, eventId, perArtist }: { rank: number; data: MatchCardData; eventId: string; perArtist: number }) {
  const [showMap, setShowMap] = useState(false);
  const { match, artist, range } = data;
  return (
    <li className="flex gap-5 py-7">
      <span className="w-6 shrink-0 pt-0.5 font-mono text-[11px] tabular-nums text-subtle">{String(rank).padStart(2, '0')}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Link href={`/artists/${artist.slug}`} className="font-medium hover:text-accent-soft">{artist.stage_name}</Link>
              <SourceBadge artist={artist} />
            </div>
            <div className="mt-1 text-sm text-muted">{artist.genres.join(', ')}{artist.city ? ` · ${artist.city}` : ''} · {TIER_LABEL[data.tier]}</div>
          </div>
          <ScorePill score={match.score} />
        </div>
        {match.ai_summary && (
          <p className="mt-3 max-w-2xl text-sm text-fg/90">{match.ai_summary} <AiMarker className="ml-1.5 align-middle" /></p>
        )}
        {match.reasons.length > 0 && <p className="mt-2 text-sm text-muted">{match.reasons.slice(0, 2).join(' · ')}</p>}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm tabular-nums">
            {formatEurRange(range.min_eur, range.max_eur)}<EstimateTag />
          </span>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => setShowMap((s) => !s)} aria-expanded={showMap} className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
              Shows ({data.appearances.length}) <ChevronDown className={`size-3.5 transition ${showMap ? 'rotate-180' : ''}`} />
            </button>
            {data.threadId ? (
              <Link href={`/inbox/${data.threadId}`} className={actionLink}>Conversation <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></Link>
            ) : (
              <RequestOfferButton eventId={eventId} artist={artist} range={range} perArtist={perArtist} />
            )}
          </div>
        </div>
        {showMap && (
          <div className="mt-4">
            {data.appearances.length ? <AppearancesMap appearances={data.appearances} height={240} /> : <p className="text-sm text-muted">No known shows.</p>}
          </div>
        )}
      </div>
    </li>
  );
}

function RequestOfferButton({ eventId, artist, range, perArtist }: { eventId: string; artist: MatchCardData['artist']; range: FeeRange; perArtist: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [fee, setFee] = useState(String(Math.min(perArtist, range.max_eur)));
  const [draft, setDraft] = useState<{ subject: string; body: string; ai: boolean } | null>(null);
  const [drafting, startDraft] = useTransition();
  const [sending, startSend] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    setError(null);
    startDraft(async () => {
      const r = await draftOfferRequest({ eventId, artistId: artist.id, offerFeeEur: Number(fee) });
      if (r.ok && r.data) setDraft(r.data);
      else setError(r.ok ? 'Error' : r.error);
    });
  };
  const send = () => {
    if (!draft) return;
    setError(null);
    startSend(async () => {
      const r = await startThread({ artistId: artist.id, subject: draft.subject, eventId, body: draft.body, offerFeeEur: Number(fee), aiAssisted: draft.ai });
      if (r.ok && r.data) {
        setOpen(false);
        router.push(`/inbox/${r.data.threadId}`);
      } else setError(r.ok ? 'Error' : r.error);
    });
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={actionLink}>
        Request offer <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Request offer: ${artist.stage_name}`} subtitle="The AI writes the request; you check it and send it.">
        <div className="space-y-5">
          {!artist.profile_id && (
            <p className="text-sm text-muted">This artist hasn’t claimed their profile yet. They will get the message once they do.</p>
          )}
          <div>
            <div className="flex items-end gap-2">
              <Field label="Offered fee (EUR)" className="flex-1">
                <Input type="number" min={100} step={100} value={fee} onChange={(e) => setFee(e.target.value)} />
              </Field>
              <Button variant={draft ? 'outline' : 'primary'} className="h-10" onClick={generate} disabled={drafting || !Number(fee)}>
                {drafting && <Loader2 className="size-4 animate-spin" />} {draft ? 'Regenerate' : 'Generate'}
              </Button>
            </div>
            <p className="mt-1.5 text-xs text-subtle">Estimated range: {formatEurRange(range.min_eur, range.max_eur)}<EstimateTag /> · budget per artist {formatEur(perArtist)}</p>
          </div>
          {drafting && <div className="space-y-2"><div className="skeleton h-9 rounded-lg" /><div className="skeleton h-40 rounded-lg" /></div>}
          {draft && !drafting && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">Draft · editable</span>
                {draft.ai ? <AiMarker /> : <Badge>Template</Badge>}
              </div>
              <Input value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} />
              <Textarea rows={10} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
              <Button className="w-full" onClick={send} disabled={sending || !draft.body.trim()}>
                {sending && <Loader2 className="size-4 animate-spin" />} Send request ({formatEur(Number(fee))})
              </Button>
            </div>
          )}
          {error && <p className="text-sm text-bad">{error}</p>}
        </div>
      </Dialog>
    </>
  );
}
