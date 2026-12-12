'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ChevronDown, Loader2, Map as MapIcon, MessageSquare, Send, Sparkles } from 'lucide-react';
import type { Appearance, Artist, FeeRange, MatchResult, Tier } from '@/lib/types';
import { draftOfferRequest } from '@/lib/ai/offer';
import { startThread } from '@/lib/actions/inbox';
import { formatEur, formatEurRange } from '@/lib/format';
import { TIER_LABEL } from '@/lib/scoring/fees';
import { Badge, Button, ButtonLink, Card, Field, Input, Progress, Textarea } from '@/components/ui';
import { Dialog } from '@/components/ui/dialog';
import { Avatar } from '@/components/shared/avatar';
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

const COMPONENT_LABEL: Record<string, string> = { genre: 'Gen', fee: 'Buget', experience: 'Experiență', region: 'Regiune', availability: 'Disponibil' };

export function MatchCard({ rank, data, eventId, perArtist }: { rank: number; data: MatchCardData; eventId: string; perArtist: number }) {
  const [showMap, setShowMap] = useState(false);
  const { match, artist, range } = data;
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex gap-4">
        <div className="flex flex-col items-center gap-1">
          <ScorePill score={match.score} />
          <span className="text-[10px] text-subtle">#{rank}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Avatar name={artist.stage_name} size={28} />
            <Link href={`/artists/${artist.slug}`} className="font-semibold hover:text-accent-soft">{artist.stage_name}</Link>
            <SourceBadge artist={artist} />
          </div>
          <div className="mt-1 text-xs text-muted">{artist.genres.join(', ')}{artist.city ? ` · ${artist.city}` : ''} · {TIER_LABEL[data.tier]}</div>
          {match.ai_summary && <p className="mt-2 text-sm text-fg/90">{match.ai_summary} <AiMarker className="ml-1 align-middle" /></p>}
          <ul className="mt-2 space-y-1 text-sm text-fg/80">
            {match.reasons.map((r) => (
              <li key={r} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-soft" />{r}</li>
            ))}
          </ul>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {Object.entries(match.components).map(([k, v]) => (
              <div key={k}>
                <div className="mb-1 truncate text-[10px] text-subtle">{COMPONENT_LABEL[k] ?? k}</div>
                <Progress value={v * 100} />
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm">
              <span className="text-muted">Onorariu estimat: </span>
              <span className="font-semibold">{formatEurRange(range.min_eur, range.max_eur)}</span>
              <EstimateTag />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" size="sm" onClick={() => setShowMap((s) => !s)}>
                <MapIcon className="size-3.5" /> Concerte ({data.appearances.length}) <ChevronDown className={`size-3.5 transition ${showMap ? 'rotate-180' : ''}`} />
              </Button>
              {data.threadId ? (
                <ButtonLink href={`/inbox/${data.threadId}`} variant="secondary" size="sm"><MessageSquare className="size-3.5" /> Conversația</ButtonLink>
              ) : (
                <RequestOfferButton eventId={eventId} artist={artist} range={range} perArtist={perArtist} />
              )}
            </div>
          </div>
          {showMap && (
            <div className="mt-3">
              {data.appearances.length ? <AppearancesMap appearances={data.appearances} height={240} /> : <p className="text-sm text-muted">Nicio apariție cunoscută.</p>}
            </div>
          )}
        </div>
      </div>
    </Card>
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
      else setError(r.ok ? 'Eroare' : r.error);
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
      } else setError(r.ok ? 'Eroare' : r.error);
    });
  };

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}><Sparkles className="size-3.5" /> Cere ofertă</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Cere ofertă: ${artist.stage_name}`} subtitle="AI-ul scrie cererea, tu o verifici și o trimiți.">
        <div className="space-y-4">
          {!artist.profile_id && (
            <p className="rounded-xl border border-info/25 bg-info/5 p-3 text-xs text-info">Artistul nu și-a revendicat încă profilul. Mesajul îi va fi livrat după revendicare.</p>
          )}
          <div>
            <div className="flex items-end gap-2">
              <Field label="Onorariu oferit (EUR)" className="flex-1">
                <Input type="number" min={100} step={100} value={fee} onChange={(e) => setFee(e.target.value)} />
              </Field>
              <Button variant={draft ? 'outline' : 'primary'} onClick={generate} disabled={drafting || !Number(fee)}>
                {drafting ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} {draft ? 'Regenerează' : 'Generează'}
              </Button>
            </div>
            <p className="mt-1.5 text-xs text-subtle">Interval estimat: {formatEurRange(range.min_eur, range.max_eur)}<EstimateTag /> · buget/artist {formatEur(perArtist)}</p>
          </div>
          {drafting && <div className="space-y-2"><div className="skeleton h-9 rounded-xl" /><div className="skeleton h-40 rounded-xl" /></div>}
          {draft && !drafting && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted">Ciornă (editabilă)</span>
                {draft.ai ? <AiMarker /> : <Badge>Șablon</Badge>}
              </div>
              <Input value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} />
              <Textarea rows={10} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
              <Button className="w-full" onClick={send} disabled={sending || !draft.body.trim()}>
                {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Trimite cererea ({formatEur(Number(fee))})
              </Button>
            </div>
          )}
          {error && <p className="text-sm text-bad">{error}</p>}
        </div>
      </Dialog>
    </>
  );
}
