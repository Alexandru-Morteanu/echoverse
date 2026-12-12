import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarCheck, Lightbulb } from 'lucide-react';
import { getArtistBySlug, getMyArtist, listLabels } from '@/lib/db/queries';
import { getDb } from '@/lib/db';
import { artistContracts, contractTotals } from '@/lib/contracts';
import { generateArtistReport } from '@/lib/ai/report';
import { getLabelMatches } from '@/lib/ai/matches';
import { computeGrowth } from '@/lib/scoring/growth';
import { artistTier, TIER_LABEL } from '@/lib/scoring/fees';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatEur, formatNumber } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { ScoreGauge, TrajectoryBadge } from '@/components/shared/score-gauge';
import { EarningsChart } from '@/components/shared/earnings-chart';
import { Avatar } from '@/components/shared/avatar';
import { AiMarker, DemoBadge, ScorePill, SourceBadge } from '@/components/shared/badges';
import { ButtonLink, Card, CardBody, CardHeader, EmptyState, Skeleton } from '@/components/ui';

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
        eyebrow={<span className="flex flex-wrap items-center gap-2">Dashboard <SourceBadge artist={me} /></span>}
        title={`Hi, ${me.stage_name.split(' ')[0]}`}
        subtitle={`${TIER_LABEL[tier]} · ${me.genres.join(', ') || 'add genres to your profile'}`}
        action={<ButtonLink href="/artist/events" variant="primary">Find events <ArrowRight className="size-4" /></ButtonLink>}
      />

      {/* 1. Money: only contracts the artist actually closed on the platform. */}
      <Card>
        <CardHeader title="Earnings" subtitle="From your contracts on EchoVerse: offers you accepted and applications that were accepted." />
        <CardBody>
          {contracts.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="size-8" />}
              title="No contracts yet"
              text="When you accept an offer in the inbox, or an organizer accepts your application, the fee shows up here."
              action={<ButtonLink href="/artist/events">Browse events</ButtonLink>}
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
              <div className="min-w-0">
                <dl className="mb-5 grid grid-cols-3 gap-3">
                  <div><dt className="text-xs text-muted">Earned</dt><dd className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">{formatEur(totals.earned)}</dd></div>
                  <div><dt className="text-xs text-muted">Confirmed</dt><dd className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">{formatEur(totals.confirmed)}</dd></div>
                  <div><dt className="text-xs text-muted">Contracts</dt><dd className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">{totals.count}</dd></div>
                </dl>
                <EarningsChart data={chart} />
                {totals.byType.length > 1 && (
                  <p className="mt-3 text-xs text-muted">
                    {totals.byType.map((t) => `${t.type === 'campaign' ? 'Label campaigns' : EVENT_TYPE_LABEL[t.type]} ${formatEur(t.total)}`).join(' · ')}
                  </p>
                )}
              </div>
              <div className="space-y-4">
                <ContractList title="Upcoming" items={upcoming} />
                <ContractList title="Past" items={past.slice(0, 4)} />
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* 2. Growth: the score plus the AI report, in one place. */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Growth Score" subtitle="Last 6 months of listeners, followers and releases" />
          <CardBody className="flex flex-col items-center">
            {growth ? (
              <>
                <ScoreGauge score={growth.score} size={150} />
                <div className="mt-3"><TrajectoryBadge trajectory={growth.trajectory} /></div>
                {last && (
                  <dl className="mt-5 grid w-full grid-cols-2 gap-3 text-center">
                    <div><dt className="text-xs text-muted">Monthly listeners</dt><dd className="font-semibold tabular-nums">{formatNumber(last.monthly_listeners)}</dd></div>
                    <div><dt className="text-xs text-muted">Social followers</dt><dd className="font-semibold tabular-nums">{formatNumber(last.instagram_followers + last.tiktok_followers + last.youtube_subscribers)}</dd></div>
                  </dl>
                )}
              </>
            ) : (
              <p className="py-10 text-center text-sm text-muted">No stats for this profile yet.</p>
            )}
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <Suspense fallback={<CardBody className="space-y-3"><Skeleton className="h-5 w-40" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-2/3" /></CardBody>}>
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
      <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-subtle">{title}</h4>
      <ul className="divide-y divide-line">
        {items.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              {c.href ? (
                <Link href={c.href} className="block truncate text-sm font-medium hover:text-accent-soft">{c.title}</Link>
              ) : (
                <span className="block truncate text-sm font-medium">{c.title}</span>
              )}
              <div className="truncate text-xs text-muted">{formatDate(c.date)}{c.city ? ` · ${c.city}` : ''}</div>
            </div>
            <span className="shrink-0 text-sm font-semibold tabular-nums">{formatEur(c.fee_eur)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

async function ReportCard({ artistId }: { artistId: string }) {
  const r = await generateArtistReport(artistId);
  if (!r.ok || !r.data) return <CardBody><p className="text-sm text-muted">The report needs at least 3 months of stats.</p></CardBody>;
  const { report, ai } = r.data;
  return (
    <>
      <CardHeader title="Your report" action={ai ? <AiMarker /> : <span className="text-[11px] text-subtle">Automatic report</span>} />
      <CardBody>
        <p className="leading-relaxed text-fg/90">{report.summary}</p>
        {report.recommendations.length > 0 && (
          <>
            <h4 className="mt-5 mb-2 flex items-center gap-2 text-sm font-semibold"><Lightbulb className="size-4 text-accent-soft" /> What to do next</h4>
            <ul className="space-y-2 text-sm text-fg/85">
              {report.recommendations.slice(0, 3).map((it, i) => (
                <li key={i} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-soft" />{it}</li>
              ))}
            </ul>
          </>
        )}
      </CardBody>
    </>
  );
}

async function LabelMatches({ artistId }: { artistId: string }) {
  const [matches, labels] = await Promise.all([getLabelMatches(artistId), listLabels()]);
  if (!matches.ok || !matches.data?.length) return null;
  return (
    <Card className="mt-4">
      <CardHeader title="Labels that fit you" subtitle="By genre, open campaigns, your level and city" action={<Link href="/artist/labels" className="text-sm text-accent-soft hover:underline">All</Link>} />
      <CardBody className="grid gap-2 sm:grid-cols-3">
        {matches.data.slice(0, 3).map((m) => {
          const label = labels.find((l) => l.id === m.target_id);
          if (!label) return null;
          return (
            <Link key={m.target_id} href={`/labels/${label.slug}`} className="flex items-center gap-3 rounded-xl border border-line p-3 transition hover:border-accent/40 hover:bg-card-hover">
              <Avatar name={label.name} size={32} square />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{label.name}</div>
                <div className="truncate text-xs text-muted">{label.city}</div>
                {!label.is_real && <DemoBadge className="mt-1" />}
              </div>
              <ScorePill score={m.score} />
            </Link>
          );
        })}
      </CardBody>
    </Card>
  );
}
