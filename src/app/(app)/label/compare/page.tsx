import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getDb } from '@/lib/db';
import { getMyLabel } from '@/lib/db/queries';
import { candidateFor } from '@/lib/ai/data';
import { computeGrowth, TRAJECTORY_LABEL } from '@/lib/scoring/growth';
import { artistMatchForLabel } from '@/lib/scoring/match';
import { latestStat, TIER_LABEL } from '@/lib/scoring/fees';
import { formatNumber, formatPct } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { Avatar } from '@/components/shared/avatar';
import { ScorePill, SourceBadge } from '@/components/shared/badges';
import { Badge, ButtonLink, Card, CardBody, CardHeader, EmptyState } from '@/components/ui';
import { CompareChart, type CompareRow, type CompareSeries } from './compare-chart';

export const metadata = { title: 'Compară artiști' };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string | string[] }> }) {
  const { ids: raw } = await searchParams;
  const ids = [...new Set((Array.isArray(raw) ? raw.join(',') : raw ?? '').split(',').map((s) => s.trim()).filter(Boolean))].slice(0, 3);
  const back = <ButtonLink href="/label/discover" variant="ghost"><ArrowLeft className="size-4" /> Înapoi la descoperire</ButtonLink>;

  const [db, label] = await Promise.all([getDb(), getMyLabel()]);
  if (!label) return <EmptyState title="Doar casele de discuri au acces" />;
  const artists = ids.map((id) => db.artists.find((a) => a.id === id)).filter((a): a is NonNullable<typeof a> => Boolean(a));
  if (artists.length < 2) {
    return (
      <>
        <PageHeader eyebrow="Talent" title="Compară artiști" />
        <EmptyState title="Alege 2–3 artiști pentru comparație" text="Bifează artiștii din lista de descoperire și apasă „Compară”." action={back} />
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
    const row: CompareRow = { month: new Date(`${m}-15T12:00:00`).toLocaleDateString('ro-RO', { month: 'short', year: '2-digit' }) };
    for (const i of withStats) row[i.artist.id] = i.stats.find((s) => s.recorded_at.startsWith(m))?.monthly_listeners ?? null;
    return row;
  });

  return (
    <>
      <PageHeader eyebrow="Talent" title="Compară artiști" subtitle="Nivel, Growth Score, audiență și potrivire cu casa ta, unul lângă altul." action={back} />
      <div className={`grid gap-3 ${items.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        {items.map((i) => (
          <Card key={i.artist.id} className="flex flex-col p-4">
            <div className="flex items-center gap-3">
              <Avatar name={i.artist.stage_name} size={40} />
              <div className="min-w-0 flex-1">
                <Link href={`/artists/${i.artist.slug}`} className="block truncate font-semibold hover:text-accent-soft">{i.artist.stage_name}</Link>
                <div className="mt-1 flex flex-wrap items-center gap-1.5"><SourceBadge artist={i.artist} />{i.artist.city && <span className="text-xs text-muted">{i.artist.city}</span>}</div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">{i.artist.genres.map((g) => <Badge key={g}>{g}</Badge>)}</div>
            <dl className="mt-4 space-y-2.5 border-t border-line pt-3 text-sm">
              <Row label="Nivel">{TIER_LABEL[i.tier]}</Row>
              <Row label="Potrivire cu casa ta">
                {i.match ? <ScorePill score={i.match.score} /> : <span className="text-muted">sub 40</span>}
              </Row>
              {i.hasStats ? (
                <>
                  <Row label="Growth Score">
                    {i.growth ? <span className="flex items-center gap-2"><span className="font-semibold">{i.growth.score}</span><span className="text-xs text-muted">{TRAJECTORY_LABEL[i.growth.trajectory]}</span></span> : <span className="text-muted">Date insuficiente</span>}
                  </Row>
                  <Row label="Ascultători lunari">{formatNumber(i.last?.monthly_listeners)}</Row>
                  <Row label="Engagement">{i.last ? `${i.last.engagement_rate.toFixed(1).replace('.', ',')}%` : '—'}</Row>
                  {i.growth && <Row label="Creștere ultima lună"><span className={i.growth.listeners_growth_pct >= 0 ? 'text-good' : 'text-bad'}>{formatPct(i.growth.listeners_growth_pct)}</span></Row>}
                </>
              ) : (
                <p className="rounded-xl border border-line bg-surface p-3 text-center text-xs text-muted">Statistici indisponibile</p>
              )}
            </dl>
          </Card>
        ))}
      </div>
      <Card className="mt-4">
        <CardHeader title="Ascultători lunari" subtitle="Evoluție comparată (doar artiștii cu statistici)" />
        <CardBody>
          {series.length === 0 ? <p className="text-sm text-muted">Statistici indisponibile pentru artiștii selectați.</p> : <CompareChart data={data} series={series} />}
        </CardBody>
      </Card>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}
