import Link from 'next/link';
import { getDb } from '@/lib/db';
import { getMyLabel } from '@/lib/db/queries';
import { candidateFor } from '@/lib/ai/data';
import { computeGrowth, TRAJECTORY_LABEL } from '@/lib/scoring/growth';
import { artistMatchForLabel } from '@/lib/scoring/match';
import { latestStat, TIER_LABEL } from '@/lib/scoring/fees';
import { formatNumber, formatPct } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { SourceBadge } from '@/components/shared/badges';
import { ButtonLink, Card, CardBody, CardHeader, EmptyState } from '@/components/ui';
import { CompareChart, type CompareRow, type CompareSeries } from './compare-chart';

export const metadata = { title: 'Compare artists' };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string | string[] }> }) {
  const { ids: raw } = await searchParams;
  const ids = [...new Set((Array.isArray(raw) ? raw.join(',') : raw ?? '').split(',').map((s) => s.trim()).filter(Boolean))].slice(0, 3);
  const back = <ButtonLink href="/label/discover" variant="ghost">← Back to discover</ButtonLink>;

  const [db, label] = await Promise.all([getDb(), getMyLabel()]);
  if (!label) return <EmptyState title="Labels only" />;
  const artists = ids.map((id) => db.artists.find((a) => a.id === id)).filter((a): a is NonNullable<typeof a> => Boolean(a));
  if (artists.length < 2) {
    return (
      <>
        <PageHeader eyebrow="Talent" title="Compare artists" />
        <EmptyState title="Pick 2–3 artists to compare" text="Tick artists in the discover list and press “Compare”." action={back} />
      </>
    );
  }

  const items = artists.map((artist) => {
    const c = candidateFor(db, artist);
    const hasStats = artist.source !== 'radar' && c.stats.length > 0;
    const songs = db.songs.filter((s) => s.artist_id === artist.id);
    const growth = hasStats ? computeGrowth(c.stats, songs) : null;
    const last = hasStats ? latestStat(c.stats) : null;
    const match = artistMatchForLabel(label, db.campaigns, [{ artist, tier: c.tier }])[0] ?? null;
    return { artist, tier: c.tier, stats: hasStats ? c.stats : [], hasStats, growth, last, match };
  });

  const withStats = items.filter((i) => i.hasStats);
  const months = [...new Set(withStats.flatMap((i) => i.stats.map((s) => s.recorded_at.slice(0, 7))))].sort();
  const series: CompareSeries[] = withStats.map((i) => ({ key: i.artist.id, name: i.artist.stage_name }));
  const data: CompareRow[] = months.map((m) => {
    const row: CompareRow = { month: new Date(`${m}-15T12:00:00`).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }) };
    for (const i of withStats) row[i.artist.id] = i.stats.find((s) => s.recorded_at.startsWith(m))?.monthly_listeners ?? null;
    return row;
  });

  return (
    <>
      <PageHeader eyebrow="Talent" title="Compare artists" subtitle="Level, Growth Score, audience and fit with your label, side by side." action={back} />
      <div className={`grid gap-x-10 gap-y-8 ${items.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        {items.map((i) => (
          <div key={i.artist.id} className="border-t border-line pt-6">
            <Link href={`/artists/${i.artist.slug}`} className="block truncate font-medium hover:text-accent-soft">{i.artist.stage_name}</Link>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <SourceBadge artist={i.artist} />
              {[i.artist.city, i.artist.genres.join(', ')].filter(Boolean).join(' · ')}
            </div>
            <dl className="mt-5 divide-y divide-line text-sm">
              <Row label="Level">{TIER_LABEL[i.tier]}</Row>
              <Row label="Fit with your label">
                {i.match ? <span className="font-medium tabular-nums">{i.match.score}</span> : <span className="text-muted">below 40</span>}
              </Row>
              {i.hasStats ? (
                <>
                  <Row label="Growth Score">
                    {i.growth ? <span className="flex items-baseline gap-2"><span className="font-medium tabular-nums">{i.growth.score}</span><span className="text-xs text-muted">{TRAJECTORY_LABEL[i.growth.trajectory]}</span></span> : <span className="text-muted">Not enough data</span>}
                  </Row>
                  <Row label="Monthly listeners">{formatNumber(i.last?.monthly_listeners)}</Row>
                  <Row label="Engagement">{i.last ? `${i.last.engagement_rate.toFixed(1)}%` : '—'}</Row>
                  {i.growth && <Row label="Growth last month"><span className={i.growth.listeners_growth_pct >= 0 ? 'text-good' : 'text-bad'}>{formatPct(i.growth.listeners_growth_pct)}</span></Row>}
                </>
              ) : (
                <p className="py-2.5 text-muted">No stats</p>
              )}
            </dl>
          </div>
        ))}
      </div>
      <Card className="mt-12">
        <CardHeader title="Monthly listeners" subtitle="Side-by-side trend (only artists with stats)" />
        <CardBody>
          {series.length === 0 ? <p className="text-sm text-muted">No stats for the selected artists.</p> : <CompareChart data={data} series={series} />}
        </CardBody>
      </Card>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}
