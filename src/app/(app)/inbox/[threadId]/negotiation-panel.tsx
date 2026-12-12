'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, Handshake, Loader2, RefreshCw, Scale, Send, X } from 'lucide-react';
import type { OfferAnalysis, ReplyIntent } from '@/lib/types';
import { draftReplyInVoice } from '@/lib/ai/voice';
import { sendMessage } from '@/lib/actions/inbox';
import { formatEur, formatEurRange } from '@/lib/format';
import { Badge, Button, Card, CardBody, Input, Textarea } from '@/components/ui';
import { AiMarker, EstimateTag } from '@/components/shared/badges';
import { cn } from '@/lib/utils';

const VERDICT = {
  sub_piata: { label: 'Sub piață', tone: 'bad' as const },
  corect: { label: 'Ofertă corectă', tone: 'good' as const },
  peste_piata: { label: 'Peste piață', tone: 'info' as const },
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
      <div className="relative h-2.5 rounded-full bg-white/5">
        <div className="absolute inset-y-0 rounded-full bg-gradient-to-r from-accent/50 to-accent-soft/60" style={{ left: pos(min_eur), right: `calc(100% - ${pos(max_eur)})` }} />
        <div className="absolute -top-7 -translate-x-1/2 text-center" style={{ left: pos(analysis.offer_fee_eur) }}>
          <div className="text-[11px] font-semibold whitespace-nowrap">{formatEur(analysis.offer_fee_eur)}</div>
        </div>
        <div className={cn('absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card', offerColor)} style={{ left: pos(analysis.offer_fee_eur) }} />
        {analysis.suggested_counter_eur && (
          <div className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-card bg-accent-soft" style={{ left: pos(analysis.suggested_counter_eur) }} title="Contraofertă sugerată" />
        )}
        <div className="absolute top-4 -translate-x-1/2 text-[10px] text-muted" style={{ left: pos(min_eur) }}>{formatEur(min_eur)}</div>
        <div className="absolute top-4 -translate-x-1/2 text-[10px] text-muted" style={{ left: pos(max_eur) }}>{formatEur(max_eur)}</div>
      </div>
    </div>
  );
}

export function NegotiationPanel({ threadId, analysis, eventType }: { threadId: string; analysis: OfferAnalysis & { ai?: boolean }; eventType: string }) {
  const router = useRouter();
  const [intent, setIntent] = useState<ReplyIntent | null>(null);
  const [counter, setCounter] = useState(String(analysis.suggested_counter_eur ?? analysis.range.min_eur));
  const [draft, setDraft] = useState('');
  const [draftAi, setDraftAi] = useState(false);
  const [drafting, startDraft] = useTransition();
  const [sending, startSend] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const v = VERDICT[analysis.verdict];

  const makeDraft = (i: ReplyIntent) => {
    setIntent(i);
    setError(null);
    setSent(false);
    startDraft(async () => {
      const r = await draftReplyInVoice({ threadId, intent: i, counterFeeEur: i === 'counter' ? Number(counter) : undefined });
      if (r.ok && r.data) {
        setDraft(r.data.body);
        setDraftAi(r.data.ai);
      } else setError(r.ok ? 'Eroare' : r.error);
    });
  };

  const send = () => {
    setError(null);
    startSend(async () => {
      const r = await sendMessage({ threadId, body: draft, offerFeeEur: intent === 'counter' ? Number(counter) : undefined, aiAssisted: draftAi });
      if (r.ok) {
        setSent(true);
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
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-accent-soft"><Scale className="size-3.5" /> Analiza ofertei</div>
            <div className="mt-1 text-3xl font-bold">{formatEur(analysis.offer_fee_eur)}</div>
            <div className="text-xs text-muted">pentru {eventType.toLowerCase()}</div>
          </div>
          <Badge tone={v.tone} className="text-xs">{v.label}</Badge>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">
            <span className="text-muted">Interval estimat pentru nivelul tău</span>
            <span className="font-medium">{formatEurRange(analysis.range.min_eur, analysis.range.max_eur)}<EstimateTag /></span>
          </div>
          <RangeBar analysis={analysis} />
        </div>

        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl border border-line bg-surface p-3">
            <div className="text-lg font-bold">{analysis.comparables.count}</div>
            <div className="text-[11px] text-muted">evenimente similare pe platformă</div>
          </div>
          <div className="rounded-xl border border-line bg-surface p-3">
            <div className="text-lg font-bold">{formatEur(analysis.comparables.median_per_artist_eur)}</div>
            <div className="text-[11px] text-muted">buget median / artist</div>
          </div>
        </div>

        <div className="rounded-xl bg-accent/5 p-3 text-sm leading-relaxed text-fg/90">
          {analysis.explanation}
          <div className="mt-1.5">{analysis.ai ? <AiMarker /> : <span className="text-[11px] text-subtle">Calcul automat din datele platformei</span>}</div>
        </div>

        <div>
          <div className="mb-2 text-xs font-medium text-muted">Răspunde cu agentul AI</div>
          <div className="grid grid-cols-[1fr_1.3fr_1fr] gap-2">
            <Button variant={intent === 'accept' ? 'success' : 'secondary'} size="sm" className="px-2" onClick={() => makeDraft('accept')} disabled={drafting}><Check className="hidden size-3.5 sm:block" />Acceptă</Button>
            <Button variant={intent === 'counter' ? 'primary' : 'secondary'} size="sm" className="px-2" onClick={() => makeDraft('counter')} disabled={drafting}><Handshake className="hidden size-3.5 sm:block" />Contraofertă</Button>
            <Button variant={intent === 'decline' ? 'danger' : 'secondary'} size="sm" className="px-2" onClick={() => makeDraft('decline')} disabled={drafting}><X className="hidden size-3.5 sm:block" />Refuză</Button>
          </div>
        </div>

        {intent === 'counter' && (
          <div className="flex items-end gap-2">
            <label className="flex-1 space-y-1">
              <span className="text-xs text-muted">Suma contraofertei (€)</span>
              <Input type="number" min={0} step={100} value={counter} onChange={(e) => setCounter(e.target.value)} />
            </label>
            <Button variant="outline" onClick={() => makeDraft('counter')} disabled={drafting} title="Regenerează"><RefreshCw className="size-4" /></Button>
          </div>
        )}

        {drafting && (
          <div className="space-y-2">
            <div className="skeleton h-4 w-3/4 rounded" />
            <div className="skeleton h-4 w-full rounded" />
            <div className="skeleton h-4 w-2/3 rounded" />
            <p className="flex items-center gap-2 text-xs text-muted"><Loader2 className="size-3 animate-spin" /> Scriu răspunsul în vocea ta…</p>
          </div>
        )}

        {!drafting && intent && draft && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">Ciornă (o poți edita)</span>
              {draftAi ? <AiMarker /> : <span className="text-[11px] text-subtle">Șablon în vocea ta</span>}
            </div>
            <Textarea rows={7} value={draft} onChange={(e) => setDraft(e.target.value)} />
            <Button className="w-full" onClick={send} disabled={sending || !draft.trim()}>
              {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Trimite
            </Button>
            <p className="text-center text-[11px] text-subtle">AI-ul nu trimite nimic singur. Mesajul pleacă doar când apeși „Trimite”.</p>
          </div>
        )}

        {sent && <p className="rounded-xl border border-good/30 bg-good/10 p-3 text-sm text-good">Răspuns trimis.</p>}
        {error && <p className="text-sm text-bad">{error}</p>}
      </CardBody>
    </Card>
  );
}
