import { Suspense } from 'react';
import { AlertTriangle, CheckCircle2, Lightbulb, Rocket, TrendingDown } from 'lucide-react';
import { getMyArtist } from '@/lib/db/queries';
import { generateArtistReport } from '@/lib/ai/report';
import { PageHeader } from '@/components/shared/page-header';
import { ScoreGauge, TrajectoryBadge } from '@/components/shared/score-gauge';
import { AiMarker } from '@/components/shared/badges';
import { Card, CardBody, CardHeader, EmptyState, Progress, Skeleton } from '@/components/ui';

export const metadata = { title: 'AI report' };

const COMPONENTS = [
  ['listeners', 'Listeners', '35%', 'Monthly listener growth vs last month'],
  ['social', 'Social media', '20%', 'Follower growth on Instagram, TikTok, YouTube'],
  ['engagement', 'Engagement', '15%', 'Interaction rate (10% or more = max)'],
  ['consistency', 'Consistency', '20%', 'How many of the last 6 months grew'],
  ['releases', 'Releases', '10%', 'Songs released in the last 12 months (6 = max)'],
] as const;

async function Report({ artistId }: { artistId: string }) {
  const r = await generateArtistReport(artistId);
  if (!r.ok || !r.data) return <EmptyState title={r.ok ? 'Report unavailable' : r.error} text="The report needs at least 3 months of stats." />;
  const { growth, report, ai } = r.data;
  const sections = [
    { title: 'Strengths', items: report.strengths, icon: CheckCircle2, tone: 'text-good' },
    { title: 'To improve', items: report.weaknesses, icon: TrendingDown, tone: 'text-warn' },
    { title: 'Opportunities', items: report.opportunities, icon: Rocket, tone: 'text-info' },
    { title: 'Recommendations', items: report.recommendations, icon: Lightbulb, tone: 'text-accent-soft' },
  ].filter((s) => s.items.length > 0);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader title="Score" subtitle="How the Growth Score is calculated" />
        <CardBody>
          <div className="flex flex-col items-center">
            <ScoreGauge score={growth.score} />
            <div className="mt-3"><TrajectoryBadge trajectory={growth.trajectory} /></div>
          </div>
          <div className="mt-6 space-y-4">
            {COMPONENTS.map(([k, label, weight, hint]) => (
              <div key={k}>
                <div className="mb-1 flex items-baseline justify-between text-sm">
                  <span className="font-medium">{label} <span className="text-xs text-subtle">· weight {weight}</span></span>
                  <span className="font-semibold tabular-nums">{growth.components[k]}</span>
                </div>
                <Progress value={growth.components[k]} />
                <p className="mt-1 text-xs text-subtle">{hint}</p>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <div className="space-y-4 lg:col-span-2">
        <Card className="border-accent/30 bg-gradient-to-br from-accent/10 to-card">
          <CardBody>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-semibold">Summary</h3>
              {ai ? <AiMarker /> : <span className="text-[11px] text-subtle">Automatic report (AI unavailable)</span>}
            </div>
            <p className="leading-relaxed text-fg/90">{report.summary}</p>
          </CardBody>
        </Card>
        <div className="grid gap-4 sm:grid-cols-2">
          {sections.map((s) => (
            <Card key={s.title}>
              <CardBody>
                <h3 className="mb-3 flex items-center gap-2 font-semibold"><s.icon className={`size-4 ${s.tone}`} /> {s.title}</h3>
                <ul className="space-y-2 text-sm text-fg/85">
                  {s.items.map((it, i) => (
                    <li key={i} className="flex gap-2"><span className={`mt-2 size-1.5 shrink-0 rounded-full bg-current ${s.tone}`} />{it}</li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ))}
        </div>
        {report.data_gaps.length > 0 && (
          <Card className="border-warn/25">
            <CardBody>
              <h3 className="mb-2 flex items-center gap-2 font-semibold"><AlertTriangle className="size-4 text-warn" /> Missing data</h3>
              <ul className="list-inside list-disc space-y-1 text-sm text-muted">
                {report.data_gaps.map((g) => <li key={g}>{g}</li>)}
              </ul>
            </CardBody>
          </Card>
        )}
        <p className="text-xs text-subtle">The report only uses the numbers in your profile. Stats for demo artists are fictional.</p>
      </div>
    </div>
  );
}

export default async function ReportPage() {
  const me = await getMyArtist();
  if (!me) return <EmptyState title="You don't have an artist profile" />;
  return (
    <>
      <PageHeader eyebrow="Your AI agent" title="Career report" subtitle="How you are doing and what to do next" />
      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Skeleton className="h-[520px]" />
            <div className="space-y-4 lg:col-span-2"><Skeleton className="h-32" /><div className="grid gap-4 sm:grid-cols-2"><Skeleton className="h-44" /><Skeleton className="h-44" /><Skeleton className="h-44" /><Skeleton className="h-44" /></div></div>
          </div>
        }
      >
        <Report artistId={me.id} />
      </Suspense>
    </>
  );
}
