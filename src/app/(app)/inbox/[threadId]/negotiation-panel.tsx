'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import type { OfferAnalysis, ReplyIntent } from '@/lib/types';
import { draftReply } from '@/lib/ai/reply';
import { acceptOffer, sendMessage } from '@/lib/actions/inbox';
import { formatEur, formatEurRange } from '@/lib/format';
import { Badge, Button, Field, Input, Textarea, labelClass } from '@/components/ui';
import { AiMarker, EstimateTag } from '@/components/shared/badges';
import { StatLine } from '@/components/shared/page-header';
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
  const offerColor = analysis.verdict === 'sub_piata' ? 'bg-bad' : analysis.verdict === 'corect' ? 'bg-good' : 'bg-fg';
  return (
    <div className="pt-7 pb-6">
      <div className="relative h-1 rounded-full bg-line">
        <div className="absolute inset-y-0 rounded-full bg-fg/40" style={{ left: pos(min_eur), right: `calc(100% - ${pos(max_eur)})` }} />
        <div className="absolute -top-7 -translate-x-1/2 text-center" style={{ left: pos(analysis.offer_fee_eur) }}>
          <div className="text-[11px] font-medium whitespace-nowrap tabular-nums">{formatEur(analysis.offer_fee_eur)}</div>
        </div>
        <div className={cn('absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-bg', offerColor)} style={{ left: pos(analysis.offer_fee_eur) }} />
        {analysis.suggested_counter_eur && (
          <div className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-fg ring-2 ring-bg" style={{ left: pos(analysis.suggested_counter_eur) }} title="Suggested counter-offer" />
        )}
        <div className="absolute top-3 -translate-x-1/2 font-mono text-[10px] text-subtle tabular-nums" style={{ left: pos(min_eur) }}>{formatEur(min_eur)}</div>
        <div className="absolute top-3 -translate-x-1/2 font-mono text-[10px] text-subtle tabular-nums" style={{ left: pos(max_eur) }}>{formatEur(max_eur)}</div>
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
    <aside className="space-y-7 border-t border-line pt-6 lg:sticky lg:top-8 lg:self-start lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className={labelClass}>Offer analysis</div>
          <div className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{formatEur(analysis.offer_fee_eur)}</div>
          <div className="mt-1 text-sm text-muted">for {eventType.toLowerCase()}</div>
        </div>
        <Badge tone={v.tone}>{v.label}</Badge>
      </div>

      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-sm">
          <span className="text-muted">Estimated range for your level</span>
          <span className="tabular-nums">{formatEurRange(analysis.range.min_eur, analysis.range.max_eur)}<EstimateTag /></span>
        </div>
        <RangeBar analysis={analysis} />
      </div>

      <StatLine
        items={[
          { value: analysis.comparables.count, label: analysis.comparables.count === 1 ? 'similar event' : 'similar events' },
          { value: formatEur(analysis.comparables.median_per_artist_eur), label: 'median per artist' },
        ]}
      />

      <div className="text-sm leading-relaxed text-fg/90">
        {analysis.explanation}
        <div className="mt-2">{analysis.ai ? <AiMarker /> : <span className={labelClass}>Calculated from platform data</span>}</div>
      </div>

      {acceptedFeeEur !== null && (
        <div className="border-t border-line pt-6 text-sm">
          <p className="font-medium text-good">Accepted for {formatEur(acceptedFeeEur)}</p>
          <p className="mt-1 text-muted">This deal is in your contracts on the dashboard.</p>
        </div>
      )}

      {acceptedFeeEur === null && <>
      <div className="border-t border-line pt-6">
        <div className={cn(labelClass, 'mb-3')}>Reply with the AI agent</div>
        <div className="grid grid-cols-3 gap-2">
          <Button variant={intent === 'accept' ? 'success' : 'secondary'} size="sm" className="px-2" onClick={() => makeDraft('accept')} disabled={drafting}>Accept</Button>
          <Button variant={intent === 'counter' ? 'primary' : 'secondary'} size="sm" className="px-2" onClick={() => makeDraft('counter')} disabled={drafting}>Counter</Button>
          <Button variant={intent === 'decline' ? 'danger' : 'secondary'} size="sm" className="px-2" onClick={() => makeDraft('decline')} disabled={drafting}>Decline</Button>
        </div>
      </div>

      {intent === 'counter' && (
        <div className="flex items-end gap-2">
          <Field label="Counter-offer (€)" className="flex-1">
            <Input type="number" min={0} step={100} value={counter} onChange={(e) => setCounter(e.target.value)} />
          </Field>
          <Button variant="outline" className="h-10" onClick={() => makeDraft('counter')} disabled={drafting} title="Regenerate" aria-label="Regenerate the draft"><RefreshCw className="size-4" /></Button>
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
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className={labelClass}>Draft · you can edit it</span>
            {draftAi ? <AiMarker /> : <span className={labelClass}>Template</span>}
          </div>
          <Textarea rows={7} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <Button className="w-full" onClick={send} disabled={sending || !draft.trim()}>
            {sending && <Loader2 className="size-4 animate-spin" />} Send
          </Button>
          <p className="text-center text-xs text-subtle">The AI never sends anything by itself. The message only goes out when you press “Send”.</p>
        </div>
      )}
      </>}

      {sent && acceptedFeeEur === null && <p className="text-sm text-good">{sent}</p>}
      {error && <p className="text-sm text-bad">{error}</p>}
    </aside>
  );
}
