import type { Appearance, Artist, ArtistStat, Campaign, Event, Label, MatchResult, Tier } from '@/lib/types';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatEur } from '@/lib/format';
import { artistTier, feeRange } from './fees';

/* ---- Constants (PLAN.md §8.3, §8.4) ---- */
export const BOOKING_WEIGHTS = { genre: 0.35, fee: 0.25, experience: 0.2, region: 0.1, availability: 0.1 } as const;
export const LABEL_WEIGHTS = { genre: 0.5, campaign: 0.2, tierFit: 0.15, city: 0.15 } as const;
export const MIN_MATCH_SCORE = 40;
export const TOP_N = 5;

const norm = (s: string) => s.trim().toLowerCase();
const intersect = (a: string[], b: string[]) => {
  const B = new Set(b.map(norm));
  return a.filter((x) => B.has(norm(x)));
};
const jaccard = (a: string[], b: string[]) => {
  const union = new Set([...a, ...b].map(norm));
  return union.size === 0 ? 0 : intersect(a, b).length / union.size;
};
const r2 = (n: number) => Math.round(n * 100) / 100;

export function bookingMatch(
  event: Event,
  candidates: { artist: Artist; stats: ArtistStat[]; appearances: Appearance[] }[],
): MatchResult[] {
  const perArtist = event.budget_total_eur / event.artists_needed;
  const results: MatchResult[] = candidates.map(({ artist, stats, appearances }) => {
    const tier = artistTier({ stats, appearances });
    const range = feeRange(tier, event.event_type);
    const common = intersect(artist.genres, event.genres);
    const genre = event.genres.length === 0 ? 0.5 : common.length / event.genres.length;
    const fee = perArtist >= range.min_eur ? 1 : perArtist / range.min_eur;
    const sameType = appearances.filter((a) => a.event_type === event.event_type);
    const experience = sameType.length > 0 ? 1 : 0;
    const sameCounty = appearances.some((a) => a.county === event.county);
    const region = sameCounty ? 1 : appearances.length > 0 ? 0.3 : 0;
    const availability = appearances.some((a) => a.date === event.date) ? 0 : 1;

    const score = Math.round(
      100 *
        (BOOKING_WEIGHTS.genre * genre +
          BOOKING_WEIGHTS.fee * fee +
          BOOKING_WEIGHTS.experience * experience +
          BOOKING_WEIGHTS.region * region +
          BOOKING_WEIGHTS.availability * availability),
    );

    const reasons: string[] = [];
    if (common.length > 0) reasons.push(`Gen potrivit: ${common.join(', ')}`);
    if (experience)
      reasons.push(
        `A cântat la ${sameType.length} ${sameType.length === 1 ? 'eveniment' : 'evenimente'} de tip «${EVENT_TYPE_LABEL[event.event_type]}»`,
      );
    if (fee === 1) reasons.push(`Bugetul pe artist (${formatEur(perArtist)}) intră în intervalul estimat`);
    else reasons.push(`Bugetul pe artist (${formatEur(perArtist)}) e sub intervalul estimat`);
    if (sameCounty) reasons.push(`Are concerte în județul ${event.county}`);
    reasons.push(availability ? 'Liber la data evenimentului' : 'Are deja un concert la această dată');

    return {
      target_id: artist.id,
      score,
      components: { genre: r2(genre), fee: r2(fee), experience, region, availability },
      reasons,
    };
  });
  return results
    .filter((r) => r.score >= MIN_MATCH_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP_N);
}

function labelScore(artist: Artist, tier: Tier, label: Label, campaigns: Campaign[]) {
  const genre = jaccard(artist.genres, label.genres);
  const openMatching = campaigns.filter(
    (c) => c.label_id === label.id && c.status === 'open' && intersect(c.genres, artist.genres).length > 0,
  );
  const campaign = openMatching.length > 0 ? 1 : 0;
  const tierFit = label.target_tiers.includes(tier) ? 1 : 0.3;
  const sameCity = !!artist.city && !!label.city && norm(artist.city) === norm(label.city);
  const city = sameCity ? 1 : 0.5;
  const score = Math.round(
    100 * (LABEL_WEIGHTS.genre * genre + LABEL_WEIGHTS.campaign * campaign + LABEL_WEIGHTS.tierFit * tierFit + LABEL_WEIGHTS.city * city),
  );
  const common = intersect(artist.genres, label.genres);
  const reasons: string[] = [];
  if (common.length) reasons.push(`Genuri comune: ${common.join(', ')}`);
  if (campaign) reasons.push(`Campanie deschisă potrivită: «${openMatching[0]!.title}»`);
  if (tierFit === 1) reasons.push('Nivelul artistului corespunde profilului căutat');
  if (sameCity) reasons.push(`Același oraș: ${artist.city}`);
  return {
    score,
    components: { genre: r2(genre), campaign, tierFit, city },
    reasons,
  };
}

export function labelMatchForArtist(artist: Artist, tier: Tier, labels: Label[], campaigns: Campaign[]): MatchResult[] {
  return labels
    .map((label) => ({ target_id: label.id, ...labelScore(artist, tier, label, campaigns) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP_N);
}

export function artistMatchForLabel(
  label: Label,
  campaigns: Campaign[],
  candidates: { artist: Artist; tier: Tier }[],
): MatchResult[] {
  return candidates
    .map(({ artist, tier }) => ({ target_id: artist.id, ...labelScore(artist, tier, label, campaigns) }))
    .filter((r) => r.score >= MIN_MATCH_SCORE)
    .sort((a, b) => b.score - a.score);
}
