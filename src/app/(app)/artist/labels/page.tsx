import Link from 'next/link';
import { getMyArtist, listCampaigns, listLabels, listMyApplications } from '@/lib/db/queries';
import { getLabelMatches } from '@/lib/ai/matches';
import { formatDate, formatEurRange } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { AiMarker, DemoBadge, ScorePill } from '@/components/shared/badges';
import { ApplyButton } from '@/components/shared/apply-button';
import { Badge, EmptyState } from '@/components/ui';

export const metadata = { title: 'Labels' };

export default async function ArtistLabelsPage() {
  const me = await getMyArtist();
  if (!me) return <EmptyState title="You don't have an artist profile" />;
  const [matches, labels, campaigns, apps] = await Promise.all([getLabelMatches(me.id), listLabels(), listCampaigns({ status: 'open' }), listMyApplications()]);
  const applied = new Set(apps.map((a) => a.campaign_id));

  return (
    <>
      <PageHeader eyebrow="Matches" title="Labels that fit you" subtitle="Score based on genres, open campaigns, your level and city." />
      {!matches.ok || !matches.data?.length ? (
        <EmptyState title="No matches yet" text="Add genres to your profile for better matches." />
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {matches.data.map((m) => {
            const label = labels.find((l) => l.id === m.target_id)!;
            const open = campaigns.filter((c) => c.label_id === label.id);
            return (
              <li key={m.target_id} className="py-7">
                <div className="flex items-start justify-between gap-6">
                  <div className="min-w-0">
                    <Link href={`/labels/${label.slug}`} className="font-medium hover:text-accent-soft">{label.name}</Link>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                      {label.city}
                      {label.is_real ? <Badge tone="info">Public profile</Badge> : <DemoBadge />}
                    </div>
                  </div>
                  <ScorePill score={m.score} />
                </div>
                <p className="mt-3 max-w-2xl text-sm text-fg/90">
                  {m.ai_summary ?? label.description}
                  {m.ai_summary && <AiMarker className="ml-2 align-middle" />}
                </p>
                {m.reasons.length > 0 && <p className="mt-2 text-sm text-muted">{m.reasons.slice(0, 2).join(' · ')}</p>}
                {open.length > 0 && (
                  <ul className="mt-4 space-y-1 border-l border-line pl-4">
                    {open.map((c) => (
                      <li key={c.id} className="flex flex-col gap-1 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                        <div className="min-w-0">
                          <div className="text-sm font-medium">{c.title}</div>
                          <div className="text-xs text-muted">
                            {c.genres.join(', ')}
                            {c.budget_min_eur !== null && c.budget_max_eur !== null && ` · ${formatEurRange(c.budget_min_eur, c.budget_max_eur)}`}
                            {c.deadline && ` · deadline ${formatDate(c.deadline)}`}
                          </div>
                        </div>
                        <ApplyButton kind="campaign" id={c.id} title={c.title} applied={applied.has(c.id)} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
