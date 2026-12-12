'use server';

import type { Artist, ArtistReport, ArtistStat, GrowthResult, Result, Song } from '@/lib/types';
import { getDb } from '@/lib/db';
import { computeGrowth, TRAJECTORY_LABEL } from '@/lib/scoring/growth';
import { formatNumber, formatPct } from '@/lib/format';
import { aiJson } from './client';
import { ArtistReportSchema } from './schemas';
import { REPORT_INSTRUCTIONS } from './prompts';

function fallbackReport(artist: Artist, growth: GrowthResult, stats: ArtistStat[], songs: Song[]): ArtistReport {
  const last = stats[stats.length - 1]!;
  const c = growth.components;
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  if (c.listeners >= 40) strengths.push(`Ascultătorii lunari au crescut cu ${formatPct(growth.listeners_growth_pct)} în ultima lună (${formatNumber(last.monthly_listeners)} acum).`);
  else weaknesses.push(`Ascultătorii lunari au evoluat cu ${formatPct(growth.listeners_growth_pct)} în ultima lună.`);
  if (c.consistency >= 60) strengths.push(`Creștere constantă: ${c.consistency}% din lunile analizate au fost pe plus.`);
  else weaknesses.push(`Evoluție neregulată: doar ${c.consistency}% din luni au fost pe plus.`);
  if (c.engagement >= 50) strengths.push(`Engagement bun pe social media (${String(last.engagement_rate).replace('.', ',')}%).`);
  else weaknesses.push(`Engagement modest pe social media (${String(last.engagement_rate).replace('.', ',')}%).`);
  if (c.releases < 50) weaknesses.push('Puține lansări în ultimele 12 luni.');
  else strengths.push('Ritm bun de lansări în ultimele 12 luni.');
  if (c.social < 50) weaknesses.push('Numărul de urmăritori pe Instagram, TikTok și YouTube crește mai încet decât ascultătorii.');
  else strengths.push('Comunitatea de pe social media crește constant.');
  if (!weaknesses.length) {
    // Everything is above threshold: still name the weakest area, so the section is never empty.
    const names: Record<keyof typeof c, string> = { listeners: 'ascultători', social: 'social media', engagement: 'engagement', consistency: 'consecvență', releases: 'lansări' };
    const weakest = (Object.keys(c) as (keyof typeof c)[]).sort((a, b) => c[a] - c[b])[0]!;
    weaknesses.push(`Cel mai mic scor parțial este la ${names[weakest]} (${c[weakest]}/100): acolo ai cel mai mult loc de creștere.`);
  }
  const top = [...songs].sort((a, b) => b.streams - a.streams)[0];
  return {
    summary: `${artist.stage_name} are un Growth Score de ${growth.score}/100 și o traiectorie „${TRAJECTORY_LABEL[growth.trajectory]}”. ${top ? `Piesa cu cele mai multe stream-uri este „${top.title}” (${formatNumber(top.streams)}).` : ''}`.trim(),
    strengths,
    weaknesses,
    opportunities: [
      `Evenimentele de tip zilele orașului și festivalurile caută artiști ${artist.genres.slice(0, 2).join(' și ') || 'noi'} pentru vara 2027.`,
      'Casele de discuri cu campanii deschise pe genurile tale pot accelera promovarea.',
    ],
    recommendations: [
      c.releases < 70 ? 'Planifică un single nou în următoarele 2 luni pentru a menține ritmul.' : 'Continuă ritmul de lansări și grupează-le în jurul concertelor de vară.',
      c.engagement < 60 ? 'Publică mai des conținut scurt (TikTok/Reels) din culisele concertelor.' : 'Folosește comunitatea activă pentru a anunța concertele din vară.',
      'Aplică la evenimentele din județele unde ai deja public.',
    ],
    data_gaps: growth.data_gaps,
  };
}

export async function generateArtistReport(artistId: string): Promise<Result<{ growth: GrowthResult; report: ArtistReport; ai: boolean }>> {
  const db = await getDb();
  const artist = db.artists.find((a) => a.id === artistId);
  if (!artist) return { ok: false, error: 'Artistul nu există' };
  const stats = db.artist_stats.filter((s) => s.artist_id === artistId).sort((a, b) => a.recorded_at.localeCompare(b.recorded_at));
  const songs = db.songs.filter((s) => s.artist_id === artistId);
  const growth = computeGrowth(stats, songs);
  if (!growth) return { ok: false, error: 'Statistici indisponibile pentru acest profil' };

  const input = {
    artist: { name: artist.stage_name, genres: artist.genres, city: artist.city },
    growth,
    stats: stats.slice(-6).map(({ recorded_at, monthly_listeners, instagram_followers, tiktok_followers, youtube_subscribers, engagement_rate }) => ({
      recorded_at, monthly_listeners, instagram_followers, tiktok_followers, youtube_subscribers, engagement_rate,
    })),
    songs: songs.map(({ title, release_date, streams }) => ({ title, release_date, streams })),
  };
  const res = await aiJson({ kind: 'artist_report', input, instructions: REPORT_INSTRUCTIONS, schema: ArtistReportSchema });
  if (res) return { ok: true, data: { growth, report: { ...res.data, data_gaps: growth.data_gaps }, ai: true } };
  return { ok: true, data: { growth, report: fallbackReport(artist, growth, stats, songs), ai: false } };
}
