'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, Handshake, Loader2, RefreshCw, Scale, Send, X } from 'lucide-react';
import type { OfferAnalysis, ReplyIntent } from '@/lib/types';
import { draftReply } from '@/lib/ai/reply';
import { acceptOffer, sendMessage } from '@/lib/actions/inbox';
import { formatEur, formatEurRange } from '@/lib/format';
import { Badge, Button, Card, CardBody, Input, Textarea } from '@/components/ui';
import { AiMarker, EstimateTag } from '@/components/shared/badges';
import { cn } from '@/lib/utils';

const VERDICT = {
  sub_piata: { label: 'Below market', tone: 'bad' as const },
  corect: { label: 'Fair offer', tone: 'good' as const },
  peste_piata: { label: 'Above market', tone: 'info' as const },
};

function RangeBar({ analysis }: { analysis: OfferAnalysis }) {
  const { min_eur, max_eur } = analysis.range;
  const values = [analysis.offer_fee_eur, min_eur, max_eur, analysis.suggested_counter_eur ?? min_eur];
  const lo = Math.min(...values) * 0.7;
  const hi = Math.max(...values) * 1.15;
  const pos = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  const offerColor = analysis.verdict === 'sub_piata' ? 'bg-bad' : analysis.verdict === 'corect' ? 'bg-good' : 'bg-info';
  return (
    <div className="pt-7 pb-6">
      <div className="relative h-2.5 rounded-full bg-fg/5">
        <div className="absolute inset-y-0 rounded-full bg-gradient-to-r from-accent/50 to-accent-soft/60" style={{ left: pos(min_eur), right: `calc(100% - ${pos(max_eur)})` }} />
        <div className="absolute -top-7 -translate-x-1/2 text-center" style={{ left: pos(analysis.offer_fee_eur) }}>
          <div className="text-[11px] font-semibold whitespace-nowrap">{formatEur(analysis.offer_fee_eur)}</div>
        </div>
        <div className={cn('absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card', offerColor)} style={{ left: pos(analysis.offer_fee_eur) }} />
        {analysis.suggested_counter_eur && (
          <div className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-card bg-accent-soft" style={{ left: pos(analysis.suggested_counter_eur) }} title="Suggested counter-offer" />
        )}
        <div className="absolute top-4 -translate-x-1/2 text-[10px] text-muted" style={{ left: pos(min_eur) }}>{formatEur(min_eur)}</div>
        <div className="absolute top-4 -translate-x-1/2 text-[10px] text-muted" style={{ left: pos(max_eur) }}>{formatEur(max_eur)}</div>
      </div>
    </div>
  );
}

export function NegotiationPanel({ threadId, analysis, eventType, acceptedFeeEur }: { threadId: string; analysis: OfferAnalysis & { ai?: boolean }; eventType: string; acceptedFeeEur: number | null }) {
  const router = useRouter();
  const [intent, setIntent] = useState<ReplyIntent | null>(null);
  const [counter, setCounter] = useState(String(analysis.suggested_counter_eur ?? analysis.range.min_eur));
  const [draft, setDraft] = useState('');
  const [draftAi, setDraftAi] = useState(false);
  const [drafting, startDraft] = useTransition();
  const [sending, startSend] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const v = VERDICT[analysis.verdict];

  const makeDraft = (i: ReplyIntent) => {
    setIntent(i);
    setError(null);
    setSent(null);
    startDraft(async () => {
      const r = await draftReply({ threadId, intent: i, counterFeeEur: i === 'counter' ? Number(counter) : undefined });
      if (r.ok && r.data) {
        setDraft(r.data.body);
        setDraftAi(r.data.ai);
      } else setError(r.ok ? 'Error' : r.error);
    });
  };

  const send = () => {
    setError(null);
    startSend(async () => {
      const r = await sendMessage({ threadId, body: draft, offerFeeEur: intent === 'counter' ? Number(counter) : undefined, aiAssisted: draftAi });
      if (r.ok && intent === 'accept') {
        // Accepting turns the offer into a contract (shown on the dashboard under Earnings).
        const a = await acceptOffer({ threadId });
        if (!a.ok) {
          setError(a.error);
          return;
        }
        setSent(`Offer accepted: ${formatEur(a.data!.feeEur)} added to your contracts.`);
      } else if (r.ok) setSent('Reply sent.');
      if (r.ok) {
        setDraft('');
        setIntent(null);
        router.refresh();
      } else setError(r.error);
    });
  };

  return (
    <Card className="border-accent/30 lg:sticky lg:top-8">
      <CardBody className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-accent-soft"><Scale className="size-3.5" /> Offer analysis</div>
            <div className="mt-1 text-3xl font-bold">{formatEur(analysis.offer_fee_eur)}</div>
            <div className="text-xs text-muted">for {eventType.toLowerCase()}</div>
          </div>
          <Badge tone={v.tone} className="text-xs">{v.label}</Badge>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">
            <span className="text-muted">Estimated range for your level</span>
            <span className="font-medium">{formatEurRange(analysis.range.min_eur, analysis.range.max_eur)}<EstimateTag /></span>
          </div>
          <RangeBar analysis={analysis} />
        </div>

        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl border border-line bg-surface p-3">
            <div className="text-lg font-bold">{analysis.comparables.count}</div>
            <div className="text-[11px] text-muted">similar events on the platform</div>
          </div>
          <div className="rounded-xl border border-line bg-surface p-3">
            <div className="text-lg font-bold">{formatEur(analysis.comparables.median_per_artist_eur)}</div>
            <div className="text-[11px] text-muted">median budget per artist</div>
          </div>
        </div>

        <div className="rounded-xl bg-accent/5 p-3 text-sm leading-relaxed text-fg/90">
          {analysis.explanation}
          <div className="mt-1.5">{analysis.ai ? <AiMarker /> : <span className="text-[11px] text-subtle">Calculated from platform data</span>}</div>
        </div>

        {acceptedFeeEur !== null && (
          <div className="rounded-xl border border-good/30 bg-good/10 p-3 text-sm text-good">
            <div className="flex items-center gap-2 font-medium"><Check className="size-4" /> Accepted for {formatEur(acceptedFeeEur)}</div>
            <p className="mt-1 text-xs text-good/80">This deal is in your contracts on the dashboard.</p>
          </div>
        )}

        {acceptedFeeEur === null && <>
        <div>
          <div className="mb-2 text-xs font-medium text-muted">Reply with the AI agent</div>
          <div className="grid grid-cols-[1fr_1.3fr_1fr] gap-2">
            <Button variant={intent === 'accept' ? 'success' : 'secondary'} size="sm" className="px-2" onClick={() => makeDraft('accept')} disabled={drafting}><Check className="hidden size-3.5 sm:block" />Accept</Button>
            <Button variant={intent === 'counter' ? 'primary' : 'secondary'} size="sm" className="px-2" onClick={() => makeDraft('counter')} disabled={drafting}><Handshake className="hidden size-3.5 sm:block" />Counter</Button>
            <Button variant={intent === 'decline' ? 'danger' : 'secondary'} size="sm" className="px-2" onClick={() => makeDraft('decline')} disabled={drafting}><X className="hidden size-3.5 sm:block" />Decline</Button>
          </div>
        </div>

        {intent === 'counter' && (
          <div className="flex items-end gap-2">
            <label className="flex-1 space-y-1">
              <span className="text-xs text-muted">Counter-offer amount (€)</span>
              <Input type="number" min={0} step={100} value={counter} onChange={(e) => setCounter(e.target.value)} />
            </label>
            <Button variant="outline" onClick={() => makeDraft('counter')} disabled={drafting} title="Regenerate"><RefreshCw className="size-4" /></Button>
          </div>
        )}

        {drafting && (
          <div className="space-y-2">
            <div className="skeleton h-4 w-3/4 rounded" />
            <div className="skeleton h-4 w-full rounded" />
            <div className="skeleton h-4 w-2/3 rounded" />
            <p className="flex items-center gap-2 text-xs text-muted"><Loader2 className="size-3 animate-spin" /> Writing the reply…</p>
          </div>
        )}

        {!drafting && intent && draft && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">Draft (you can edit it)</span>
              {draftAi ? <AiMarker /> : <span className="text-[11px] text-subtle">Template</span>}
            </div>
            <Textarea rows={7} value={draft} onChange={(e) => setDraft(e.target.value)} />
            <Button className="w-full" onClick={send} disabled={sending || !draft.trim()}>
              {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send
            </Button>
            <p className="text-center text-[11px] text-subtle">The AI never sends anything by itself. The message only goes out when you press “Send”.</p>
          </div>
        )}
        </>}

        {sent && acceptedFeeEur === null && <p className="rounded-xl border border-good/30 bg-good/10 p-3 text-sm text-good">{sent}</p>}
        {error && <p className="text-sm text-bad">{error}</p>}
      </CardBody>
    </Card>
  );
}
