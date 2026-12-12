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
  if (c.listeners >= 40) strengths.push(`Monthly listeners changed by ${formatPct(growth.listeners_growth_pct)} last month (${formatNumber(last.monthly_listeners)} now).`);
  else weaknesses.push(`Monthly listeners changed by ${formatPct(growth.listeners_growth_pct)} last month.`);
  if (c.consistency >= 60) strengths.push(`Steady growth: ${c.consistency}% of the months analysed went up.`);
  else weaknesses.push(`Uneven trend: only ${c.consistency}% of months went up.`);
  if (c.engagement >= 50) strengths.push(`Good social media engagement (${last.engagement_rate}%).`);
  else weaknesses.push(`Modest social media engagement (${last.engagement_rate}%).`);
  if (c.releases < 50) weaknesses.push('Few releases in the last 12 months.');
  else strengths.push('A good release pace over the last 12 months.');
  if (c.social < 50) weaknesses.push('Followers on Instagram, TikTok and YouTube grow slower than listeners.');
  else strengths.push('Your social media community is growing steadily.');
  if (!weaknesses.length) {
    // Everything is above threshold: still name the weakest area, so the section is never empty.
    const names: Record<keyof typeof c, string> = { listeners: 'listeners', social: 'social media', engagement: 'engagement', consistency: 'consistency', releases: 'releases' };
    const weakest = (Object.keys(c) as (keyof typeof c)[]).sort((a, b) => c[a] - c[b])[0]!;
    weaknesses.push(`Your lowest partial score is ${names[weakest]} (${c[weakest]}/100): that is where you have the most room to grow.`);
  }
  const top = [...songs].sort((a, b) => b.streams - a.streams)[0];
  return {
    summary: `${artist.stage_name} has a Growth Score of ${growth.score}/100 and a “${TRAJECTORY_LABEL[growth.trajectory]}” trajectory. ${top ? `The most-streamed song is “${top.title}” (${formatNumber(top.streams)}).` : ''}`.trim(),
    strengths,
    weaknesses,
    opportunities: [
      `Town days and festivals are looking for ${artist.genres.slice(0, 2).join(' and ') || 'new'} artists for summer 2027.`,
      'Labels with open campaigns in your genres can speed up promotion.',
    ],
    recommendations: [
      c.releases < 70 ? 'Plan a new single in the next 2 months to keep the pace.' : 'Keep the release pace and group releases around summer shows.',
      c.engagement < 60 ? 'Post short behind-the-scenes clips (TikTok/Reels) from shows more often.' : 'Use your active community to announce summer shows.',
      'Apply to events in counties where you already have an audience.',
    ],
    data_gaps: growth.data_gaps,
  };
}

export async function generateArtistReport(artistId: string): Promise<Result<{ growth: GrowthResult; report: ArtistReport; ai: boolean }>> {
  const db = await getDb();
  const artist = db.artists.find((a) => a.id === artistId);
  if (!artist) return { ok: false, error: "This artist doesn't exist" };
  const stats = db.artist_stats.filter((s) => s.artist_id === artistId).sort((a, b) => a.recorded_at.localeCompare(b.recorded_at));
  const songs = db.songs.filter((s) => s.artist_id === artistId);
  const growth = computeGrowth(stats, songs);
  if (!growth) return { ok: false, error: 'No stats for this profile' };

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
