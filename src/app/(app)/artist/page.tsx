import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getArtistBySlug, getMyArtist, listLabels } from '@/lib/db/queries';
import { getDb } from '@/lib/db';
import { artistContracts, contractTotals } from '@/lib/contracts';
import { generateArtistReport } from '@/lib/ai/report';
import { getLabelMatches } from '@/lib/ai/matches';
import { computeGrowth } from '@/lib/scoring/growth';
import { artistTier, TIER_LABEL } from '@/lib/scoring/fees';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEur, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PageHeader, StatLine } from '@/components/shared/page-header';
import { TrajectoryBadge } from '@/components/shared/score-gauge';
import { EarningsChart } from '@/components/shared/earnings-chart';
import { AiMarker, DemoBadge, ScorePill, SourceBadge } from '@/components/shared/badges';
import { ButtonLink, Card, CardBody, CardHeader, EmptyState, Skeleton, labelClass } from '@/components/ui';

export const metadata = { title: 'Artist dashboard' };

const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' });
const todayIso = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest' }).format(new Date());

export default async function ArtistDashboard() {
  const me = await getMyArtist();
  if (!me) return <EmptyState title="You don't have an artist profile yet" />;
  const [bundle, db] = await Promise.all([getArtistBySlug(me.slug), getDb()]);
  const { stats, songs, appearances } = bundle!;
  const growth = computeGrowth(stats, songs);
  const tier = artistTier({ stats, appearances });
  const last = stats[stats.length - 1];

  const contracts = artistContracts(db, me.id, todayIso());
  const totals = contractTotals(contracts);
  const upcoming = contracts.filter((c) => c.upcoming);
  const past = contracts.filter((c) => !c.upcoming).reverse();
  const chart = totals.byMonth.map((m) => ({ ...m, month: MONTH.format(new Date(`${m.month}-01T00:00:00Z`)) }));

  return (
    <>
      <PageHeader
        eyebrow={<span className="flex flex-wrap items-center gap-3">Dashboard <SourceBadge artist={me} /></span>}
        title={`Hi, ${me.stage_name.split(' ')[0]}`}
        subtitle={`${TIER_LABEL[tier]} · ${me.genres.join(', ') || 'add genres to your profile'}`}
        action={<ButtonLink href="/artist/events" variant="primary">Find events <ArrowRight className="size-4" /></ButtonLink>}
      />

      {/* 1. Money: only contracts the artist actually closed on the platform. */}
      <Card>
        <CardHeader title="Earnings" />
        <CardBody>
          {contracts.length === 0 ? (
            <p className="max-w-lg text-sm text-muted">
              No contracts yet. When you accept an offer in the inbox, or an organizer accepts your application, the fee shows up here.
            </p>
          ) : (
            <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="min-w-0">
                <StatLine
                  size="lg"
                  className="mb-6"
                  items={[
                    { value: formatEur(totals.earned), label: 'earned' },
                    { value: formatEur(totals.confirmed), label: 'confirmed' },
                    { value: totals.count, label: totals.count === 1 ? 'contract' : 'contracts' },
                  ]}
                />
                <EarningsChart data={chart} />
                {totals.byType.length > 1 && (
                  <p className="mt-3 text-xs text-subtle">
                    {totals.byType.map((t) => `${t.type === 'campaign' ? 'Label campaigns' : EVENT_TYPE_LABEL[t.type]} ${formatEur(t.total)}`).join(' · ')}
                  </p>
                )}
              </div>
              <div className="space-y-8">
                <ContractList title="Upcoming" items={upcoming} />
                <ContractList title="Past" items={past.slice(0, 4)} />
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* 2. Growth: the score plus the AI summary. */}
      <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-3">
        <Card>
          <CardHeader title="Growth score" />
          <CardBody>
            {growth ? (
              <>
                <div className="flex items-baseline gap-3">
                  <span className="text-5xl font-semibold tracking-tight tabular-nums">{growth.score}</span>
                  <TrajectoryBadge trajectory={growth.trajectory} />
                </div>
                {last && (
                  <StatLine
                    className="mt-4"
                    items={[
                      { value: formatNumber(last.monthly_listeners), label: 'monthly listeners' },
                      { value: formatNumber(last.instagram_followers + last.tiktok_followers + last.youtube_subscribers), label: 'social followers' },
                    ]}
                  />
                )}
              </>
            ) : (
              <p className="text-sm text-muted">No stats for this profile yet.</p>
            )}
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <Suspense
            fallback={
              <>
                <CardHeader title="Your report" />
                <CardBody className="space-y-3"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-2/3" /></CardBody>
              </>
            }
          >
            <ReportCard artistId={me.id} />
          </Suspense>
        </Card>
      </div>

      {/* 3. Labels that fit. */}
      <Suspense fallback={null}>
        <LabelMatches artistId={me.id} />
      </Suspense>
    </>
  );
}

function ContractList({ title, items }: { title: string; items: ReturnType<typeof artistContracts> }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className={cn(labelClass, 'mb-2')}>{title}</h4>
      <ul className="divide-y divide-line">
        {items.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              {c.href ? (
                <Link href={c.href} className="block truncate text-sm font-medium hover:text-accent-soft">{c.title}</Link>
              ) : (
                <span className="block truncate text-sm font-medium">{c.title}</span>
              )}
              <div className="truncate text-xs text-muted">{formatDate(c.date)}{c.city ? ` · ${c.city}` : ''}</div>
            </div>
            <span className="shrink-0 text-sm tabular-nums">{formatEur(c.fee_eur)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

async function ReportCard({ artistId }: { artistId: string }) {
  const r = await generateArtistReport(artistId);
  if (!r.ok || !r.data) {
    return (
      <>
        <CardHeader title="Your report" />
        <CardBody><p className="text-sm text-muted">The report needs at least 3 months of stats.</p></CardBody>
      </>
    );
  }
  const { report, ai } = r.data;
  return (
    <>
      <CardHeader title="Your report" action={ai ? <AiMarker /> : <span className={labelClass}>Automatic</span>} />
      <CardBody>
        <p className="max-w-2xl leading-relaxed text-fg/90">{report.summary}</p>
      </CardBody>
    </>
  );
}

async function LabelMatches({ artistId }: { artistId: string }) {
  const [matches, labels] = await Promise.all([getLabelMatches(artistId), listLabels()]);
  if (!matches.ok || !matches.data?.length) return null;
  return (
    <Card className="mt-10">
      <CardHeader title="Labels that fit you" action={<Link href="/artist/labels" className="text-sm text-muted hover:text-fg">All →</Link>} />
      <ul className="mt-2 divide-y divide-line">
        {matches.data.slice(0, 3).map((m) => {
          const label = labels.find((l) => l.id === m.target_id);
          if (!label) return null;
          return (
            <li key={m.target_id}>
              <Link href={`/labels/${label.slug}`} className="group flex items-center justify-between gap-4 py-3.5">
                <span className="min-w-0">
                  <span className="block truncate font-medium group-hover:text-accent-soft">{label.name}</span>
                  <span className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
                    {label.city}
                    {!label.is_real && <DemoBadge />}
                  </span>
                </span>
                <ScorePill score={m.score} />
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
