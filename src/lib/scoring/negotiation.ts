import type { Event, EventType, OfferAnalysis, OfferVerdict, Tier } from '@/lib/types';
import { feeRange, round100 } from './fees';

/* ---- Constants (PLAN.md §8.5) ---- */
export const UNDER_MARKET_FACTOR = 0.85;
export const VERDICT_LABEL: Record<OfferVerdict, string> = {
  sub_piata: 'Sub piață',
  corect: 'Ofertă corectă',
  peste_piata: 'Peste piață',
};

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : Math.round((s[m - 1]! + s[m]!) / 2);
}

export function analyzeOfferNumbers(input: {
  offerFeeEur: number;
  tier: Tier;
  eventType: EventType;
  platformEvents: Event[];
}): Omit<OfferAnalysis, 'explanation'> {
  const range = feeRange(input.tier, input.eventType);
  let verdict: OfferVerdict;
  if (input.offerFeeEur < UNDER_MARKET_FACTOR * range.min_eur) verdict = 'sub_piata';
  else if (input.offerFeeEur > range.max_eur) verdict = 'peste_piata';
  else verdict = 'corect';

  const same = input.platformEvents.filter((e) => e.event_type === input.eventType);
  return {
    offer_fee_eur: input.offerFeeEur,
    range,
    verdict,
    suggested_counter_eur: verdict === 'sub_piata' ? round100((range.min_eur + range.max_eur) / 2) : null,
    comparables: {
      count: same.length,
      median_per_artist_eur: median(same.map((e) => Math.round(e.budget_total_eur / e.artists_needed))),
    },
  };
}
