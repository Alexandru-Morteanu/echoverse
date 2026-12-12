import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { CalendarDays, ExternalLink, Globe, MapPin, Music2 } from 'lucide-react';
import { getArtistBySlug, getCurrentProfile, getMyArtist } from '@/lib/db/queries';
import { computeGrowth } from '@/lib/scoring/growth';
import { artistTier, TIER_LABEL } from '@/lib/scoring/fees';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate, formatNumber } from '@/lib/format';
import { PublicFrame } from '@/components/shared/public-frame';
import { Avatar } from '@/components/shared/avatar';
import { SourceBadge } from '@/components/shared/badges';
import { ScoreGauge, TrajectoryBadge } from '@/components/shared/score-gauge';
import { AppearancesMap } from '@/components/map/AppearancesMap';
import { EVENT_TYPE_COLOR } from '@/lib/event-colors';
import { Badge, ButtonLink, Card, CardBody, CardHeader } from '@/components/ui';
import { ClaimButton } from './claim-button';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  const d = await getArtistBySlug(slug);
  return { title: d?.artist.stage_name ?? 'Artist' };
}

export default async function ArtistPublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const data = await getArtistBySlug(slug);
  if (!data) notFound();
  const { artist, songs, stats, appearances } = data;
  const [profile, myArtist] = await Promise.all([getCurrentProfile(), getMyArtist()]);
  const growth = computeGrowth(stats, songs);
  const tier = artistTier({ stats, appearances });
  const isRadar = artist.source === 'radar';
  const last = stats[stats.length - 1];
  const sources = [...new Map(appearances.filter((a) => a.source_name !== 'Date demonstrative').map((a) => [a.source_url, a])).values()];

  // Claim flow visibility (PLAN.md §9.6)
  let claim: 'link' | 'action' | 'has-artist' | null = null;
  if (isRadar && artist.claim_status === 'unclaimed') {
    if (!profile) claim = 'link';
    else if (profile.role === 'artist') claim = myArtist ? 'has-artist' : 'action';
  }

  return (
    <PublicFrame>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <Avatar name={artist.stage_name} size={96} className="shadow-2xl shadow-accent/20" />
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <SourceBadge artist={artist} />
            <Badge tone="accent">{TIER_LABEL[tier]}</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{artist.stage_name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            {artist.city && <span className="flex items-center gap-1"><MapPin className="size-4" />{artist.city}{artist.county ? `, ${artist.county}` : ''}</span>}
            {artist.genres.length > 0 && <span className="flex items-center gap-1"><Music2 className="size-4" />{artist.genres.join(', ')}</span>}
            {artist.debut_year && <span>Active since {artist.debut_year}</span>}
          </div>
          {artist.bio && <p className="mt-3 max-w-2xl text-fg/85">{artist.bio}</p>}
        </div>
        <div className="flex shrink-0 flex-col gap-2">
          {claim === 'link' && <ButtonLink href={`/register?claim=${artist.slug}`} size="lg">Claim profile</ButtonLink>}
          {claim === 'action' && <ClaimButton artistId={artist.id} />}
          {claim === 'has-artist' && <p className="max-w-56 text-sm text-muted">You already have an artist profile.</p>}
        </div>
      </div>

      {isRadar && (
        <div className="mt-6 rounded-2xl border border-info/25 bg-info/5 p-4 text-sm">
          <div className="flex items-center gap-2 font-medium text-info"><Globe className="size-4" /> Profile built automatically from public sources</div>
          <p className="mt-1 text-fg/80">It only holds public professional information: stage name, genres and event appearances, each with its source.</p>
          {claim && <p className="mt-2 text-xs text-muted">In the final version, claims are verified (e.g. an official email or a link from a social media profile).</p>}
        </div>
      )}

      <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Appearances map" subtitle={`${appearances.length} events`} />
            <CardBody>
              {appearances.length ? <AppearancesMap appearances={appearances} height={360} /> : <p className="text-sm text-muted">No known appearances.</p>}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Timeline" />
            <CardBody>
              <ol className="relative space-y-4 border-l border-line pl-5">
                {appearances.map((a) => (
                  <li key={a.id} className="relative">
                    <span className="absolute top-1.5 -left-[25px] size-2.5 rounded-full ring-4 ring-card" style={{ background: EVENT_TYPE_COLOR[a.event_type] }} />
                    <div className="text-sm font-medium">{a.event_name}</div>
                    <div className="flex flex-wrap gap-x-3 text-xs text-muted">
                      <span className="flex items-center gap-1"><CalendarDays className="size-3" />{formatDate(a.date)}</span>
                      <span>{EVENT_TYPE_LABEL[a.event_type]}</span>
                      <span>{a.city}, {a.county}</span>
                      {a.source_name !== 'Date demonstrative' && (
                        <a href={a.source_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-accent-soft hover:underline">
                          {a.source_name} <ExternalLink className="size-3" />
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Stats" />
            <CardBody>
              {growth && last ? (
                <div className="flex flex-col items-center">
                  <ScoreGauge score={growth.score} size={160} />
                  <div className="mt-2"><TrajectoryBadge trajectory={growth.trajectory} /></div>
                  <div className="mt-4 grid w-full grid-cols-2 gap-2 text-center">
                    <div className="rounded-xl bg-surface p-2"><div className="font-semibold">{formatNumber(last.monthly_listeners)}</div><div className="text-[11px] text-muted">monthly listeners</div></div>
                    <div className="rounded-xl bg-surface p-2"><div className="font-semibold">{formatNumber(last.instagram_followers + last.tiktok_followers)}</div><div className="text-[11px] text-muted">followers</div></div>
                  </div>
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-muted">No stats for this profile</p>
              )}
            </CardBody>
          </Card>
          {songs.length > 0 && (
            <Card>
              <CardHeader title="Songs" />
              <CardBody className="space-y-2">
                {songs.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate">{s.title}</span>
                    <span className="shrink-0 text-xs text-muted">{formatNumber(s.streams)}</span>
                  </div>
                ))}
              </CardBody>
            </Card>
          )}
          {sources.length > 0 && (
            <Card>
              <CardHeader title="Sources" />
              <CardBody className="space-y-2">
                {sources.map((s) => (
                  <a key={s.source_url} href={s.source_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-accent-soft hover:underline">
                    <ExternalLink className="size-3.5 shrink-0" /> <span className="truncate">{s.source_name}</span>
                  </a>
                ))}
              </CardBody>
            </Card>
          )}
          <Link href="/" className="block text-center text-xs text-subtle hover:text-muted">← EchoVerse</Link>
        </div>
      </div>
    </PublicFrame>
  );
}
