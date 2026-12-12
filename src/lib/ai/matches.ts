'use server';

import type { MatchResult, Result } from '@/lib/types';
import { getDb } from '@/lib/db';
import { getMyLabel } from '@/lib/db/queries';
import { artistMatchForLabel, bookingMatch, labelMatchForArtist } from '@/lib/scoring/match';
import { aiJson } from './client';
import { allCandidates, candidateFor } from './data';
import { SummariesSchema } from './schemas';
import { SUMMARY_INSTRUCTIONS } from './prompts';

/**
 * Optional one-line AI summary per match (PLAN.md §12.4). When AI is unavailable, ai_summary stays
 * undefined so the UI never labels deterministic text as AI (the reasons are shown anyway).
 */
async function withSummaries(kind: string, matches: MatchResult[]): Promise<MatchResult[]> {
  if (matches.length === 0) return matches;
  const res = await aiJson({
    kind,
    input: matches.map((m) => ({ id: m.target_id, reasons: m.reasons })),
    instructions: SUMMARY_INSTRUCTIONS,
    schema: SummariesSchema,
  });
  if (!res) return matches;
  return matches.map((m) => ({ ...m, ai_summary: res.data.summaries.find((s) => s.id === m.target_id)?.summary }));
}

export async function getBookingMatches(eventId: string): Promise<Result<MatchResult[]>> {
  const db = await getDb();
  const event = db.events.find((e) => e.id === eventId);
  if (!event) return { ok: false, error: 'Evenimentul nu există' };
  return { ok: true, data: await withSummaries('booking_summary', bookingMatch(event, allCandidates(db))) };
}

export async function getLabelMatches(artistId: string): Promise<Result<MatchResult[]>> {
  const db = await getDb();
  const artist = db.artists.find((a) => a.id === artistId);
  if (!artist) return { ok: false, error: 'Artistul nu există' };
  const { tier } = candidateFor(db, artist);
  return { ok: true, data: await withSummaries('label_summary', labelMatchForArtist(artist, tier, db.labels, db.campaigns)) };
}

export async function getArtistMatchesForLabel(): Promise<Result<MatchResult[]>> {
  const label = await getMyLabel();
  if (!label) return { ok: false, error: 'Doar casele de discuri au acces' };
  const db = await getDb();
  const candidates = allCandidates(db).map(({ artist, tier }) => ({ artist, tier }));
  return { ok: true, data: artistMatchForLabel(label, db.campaigns, candidates) };
}
