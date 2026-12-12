import Link from 'next/link';
import { ArrowRight, Disc3, Headphones, Heart, MessageSquare, Music2, Users } from 'lucide-react';
import { getArtistBySlug, getMyArtist, listMyThreads } from '@/lib/db/queries';
import { computeGrowth } from '@/lib/scoring/growth';
import { artistTier, TIER_LABEL } from '@/lib/scoring/fees';
import { formatDateTime, formatMonth, formatNumber } from '@/lib/format';
import { PageHeader, StatCard } from '@/components/shared/page-header';
import { ScoreGauge, TrajectoryBadge } from '@/components/shared/score-gauge';
import { ListenersChart } from '@/components/shared/listeners-chart';
import { SourceBadge } from '@/components/shared/badges';
import { ButtonLink, Card, CardBody, CardHeader, EmptyState, Progress } from '@/components/ui';

export const metadata = { title: 'Panou artist' };

export default async function ArtistDashboard() {
  const me = await getMyArtist();
  if (!me) return <EmptyState title="Nu ai încă un profil de artist" />;
  const bundle = (await getArtistBySlug(me.slug))!;
  const { stats, songs, appearances } = bundle;
  const growth = computeGrowth(stats, songs);
  const tier = artistTier({ stats, appearances });
  const last = stats[stats.length - 1];
  const prev = stats[stats.length - 2];
  const pct = (a?: number, b?: number) => (a !== undefined && b ? ((a - b) / b) * 100 : null);
  const social = (s?: (typeof stats)[number]) => (s ? s.instagram_followers + s.tiktok_followers + s.youtube_subscribers : undefined);
  const threads = (await listMyThreads()).slice(0, 3);

  return (
    <>
      <PageHeader
        eyebrow={<span className="flex flex-wrap items-center gap-2">Panou artist <SourceBadge artist={me} /></span>}
        title={`Salut, ${me.stage_name.split(' ')[0]} 👋`}
        subtitle={`${TIER_LABEL[tier]} · ${me.genres.join(', ') || 'adaugă genuri în profil'}`}
        action={<ButtonLink href="/artist/report" variant="primary">Vezi raportul AI <ArrowRight className="size-4" /></ButtonLink>}
      />

      {last ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Ascultători lunari" value={formatNumber(last.monthly_listeners)} delta={pct(last.monthly_listeners, prev?.monthly_listeners)} icon={<Headphones className="size-4" />} />
          <StatCard label="Urmăritori social" value={formatNumber(social(last))} delta={pct(social(last), social(prev))} icon={<Users className="size-4" />} />
          <StatCard label="Engagement" value={`${String(last.engagement_rate).replace('.', ',')}%`} icon={<Heart className="size-4" />} hint="Media interacțiunilor pe postare" />
          <StatCard label="Stream-uri totale" value={formatNumber(last.total_streams)} icon={<Music2 className="size-4" />} />
        </div>
      ) : (
        <EmptyState title="Statistici indisponibile pentru acest profil" text="Când conectezi conturile de streaming, aici apar ascultătorii, urmăritorii și Growth Score." />
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title="Growth Score" subtitle="Calculat din ultimele 6 luni" />
          <CardBody className="flex flex-col items-center">
            {growth ? (
              <>
                <ScoreGauge score={growth.score} />
                <div className="mt-3"><TrajectoryBadge trajectory={growth.trajectory} /></div>
                <div className="mt-5 w-full space-y-2.5">
                  {(
                    [
                      ['Ascultători', growth.components.listeners],
                      ['Social', growth.components.social],
                      ['Engagement', growth.components.engagement],
                      ['Consecvență', growth.components.consistency],
                      ['Lansări', growth.components.releases],
                    ] as const
                  ).map(([l, v]) => (
                    <div key={l}>
                      <div className="mb-1 flex justify-between text-xs"><span className="text-muted">{l}</span><span className="font-medium">{v}</span></div>
                      <Progress value={v} />
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="py-10 text-center text-sm text-muted">Statistici indisponibile pentru acest profil</p>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Evoluție" subtitle="Ascultători lunari și urmăritori pe social media" />
          <CardBody>
            {stats.length ? (
              <ListenersChart data={stats.map((s) => ({ month: formatMonth(s.recorded_at), listeners: s.monthly_listeners, social: social(s)! }))} />
            ) : (
              <p className="py-10 text-center text-sm text-muted">Nicio dată încă.</p>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Top piese" />
          <CardBody className="space-y-1">
            {songs.length === 0 && <p className="text-sm text-muted">Nicio piesă adăugată.</p>}
            {[...songs].sort((a, b) => b.streams - a.streams).slice(0, 5).map((s, i) => (
              <div key={s.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-card-hover">
                <span className="w-5 text-center text-sm text-subtle">{i + 1}</span>
                <div className="flex size-9 items-center justify-center rounded-lg bg-accent/15 text-accent-soft"><Music2 className="size-4" /></div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{s.title}</div>
                  <div className="text-xs text-muted">{new Date(s.release_date).getFullYear()}</div>
                </div>
                <div className="text-sm tabular-nums text-muted">{formatNumber(s.streams)}</div>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Inbox" action={<Link href="/inbox" className="text-sm text-accent-soft hover:underline">Toate</Link>} />
          <CardBody className="space-y-2">
            {threads.length === 0 && <p className="text-sm text-muted">Niciun mesaj încă.</p>}
            {threads.map((t) => (
              <Link key={t.id} href={`/inbox/${t.id}`} className="flex items-start gap-3 rounded-xl border border-line p-3 transition hover:border-accent/40 hover:bg-card-hover">
                <MessageSquare className="mt-0.5 size-4 shrink-0 text-accent-soft" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">{t.counterpart_name}</span>
                    <span className="shrink-0 text-[11px] text-subtle">{t.last_message ? formatDateTime(t.last_message.created_at) : ''}</span>
                  </div>
                  <div className="truncate text-xs text-muted">{t.subject}</div>
                </div>
              </Link>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <ButtonLink href="/artist/events" variant="secondary" size="sm">Evenimente deschise</ButtonLink>
              <ButtonLink href="/artist/labels" variant="secondary" size="sm"><Disc3 className="size-3.5" /> Case de discuri</ButtonLink>
            </div>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
