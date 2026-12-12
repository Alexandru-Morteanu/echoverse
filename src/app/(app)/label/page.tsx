import Link from 'next/link';
import { getMyLabel, listApplicationsReceived, listCampaigns } from '@/lib/db/queries';
import { getArtistMatchesForLabel } from '@/lib/ai/matches';
import { getDb } from '@/lib/db';
import { PageHeader, StatLine } from '@/components/shared/page-header';
import { DemoBadge, ScorePill, SourceBadge } from '@/components/shared/badges';
import { StatusChip } from '@/components/shared/status';
import { ButtonLink, Card, CardHeader, EmptyState } from '@/components/ui';

export const metadata = { title: 'Label dashboard' };

const allLink = 'text-sm text-muted hover:text-fg';

export default async function LabelDashboard() {
  const label = await getMyLabel();
  if (!label) return <EmptyState title="No label profile" />;
  const [campaigns, apps, matches] = await Promise.all([listCampaigns({ labelId: label.id }), listApplicationsReceived(), getArtistMatchesForLabel()]);
  const db = await getDb();
  const top = (matches.ok ? matches.data ?? [] : []).slice(0, 3);
  const openCampaigns = campaigns.filter((c) => c.status === 'open').length;
  const pending = apps.filter((a) => a.status === 'pending').length;

  return (
    <>
      <PageHeader
        eyebrow={<span className="flex flex-wrap items-center gap-3">Label {!label.is_real && <DemoBadge />}</span>}
        title={label.name}
        subtitle={label.description}
        action={<ButtonLink href="/label/discover">Discover artists</ButtonLink>}
      />
      <StatLine
        size="lg"
        className="mb-12"
        items={[
          { value: openCampaigns, label: openCampaigns === 1 ? 'open campaign' : 'open campaigns' },
          { value: apps.length, label: `${apps.length === 1 ? 'application' : 'applications'} · ${pending} pending` },
          { value: matches.ok ? matches.data?.length ?? 0 : 0, label: 'matching artists' },
        ]}
      />
      <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-2">
        <Card>
          <CardHeader title="Top suggested artists" action={<Link href="/label/discover" className={allLink}>All →</Link>} />
          {top.length === 0 ? (
            <p className="py-5 text-sm text-muted">No matching artists yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {top.map((m) => {
                const a = db.artists.find((x) => x.id === m.target_id)!;
                return (
                  <li key={a.id}>
                    <Link href={`/artists/${a.slug}`} className="group flex items-center justify-between gap-4 py-3.5">
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-medium group-hover:text-accent-soft">{a.stage_name}</span>
                          <SourceBadge artist={a} />
                        </span>
                        <span className="block truncate text-sm text-muted">{m.reasons[0]}</span>
                      </span>
                      <ScorePill score={m.score} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Recent applications" action={<Link href="/label/applications" className={allLink}>All →</Link>} />
          {apps.length === 0 ? (
            <p className="py-5 text-sm text-muted">No applications yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {apps.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{a.artist.stage_name}</div>
                    <div className="truncate text-sm text-muted">{a.campaign?.title}</div>
                  </div>
                  <StatusChip status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
