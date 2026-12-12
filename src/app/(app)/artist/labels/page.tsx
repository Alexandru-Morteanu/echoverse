import Link from 'next/link';
import { Megaphone } from 'lucide-react';
import { getMyArtist, listCampaigns, listLabels, listMyApplications } from '@/lib/db/queries';
import { getLabelMatches } from '@/lib/ai/matches';
import { formatDate, formatEurRange } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { Avatar } from '@/components/shared/avatar';
import { AiMarker, DemoBadge, ScorePill } from '@/components/shared/badges';
import { ApplyButton } from '@/components/shared/apply-button';
import { Badge, Card, EmptyState } from '@/components/ui';

export const metadata = { title: 'Case de discuri' };

export default async function ArtistLabelsPage() {
  const me = await getMyArtist();
  if (!me) return <EmptyState title="Nu ai un profil de artist" />;
  const [matches, labels, campaigns, apps] = await Promise.all([getLabelMatches(me.id), listLabels(), listCampaigns({ status: 'open' }), listMyApplications()]);
  const applied = new Set(apps.map((a) => a.campaign_id));

  return (
    <>
      <PageHeader eyebrow="Potriviri" title="Case de discuri potrivite pentru tine" subtitle="Scor calculat din genuri, campanii deschise, nivelul tău și oraș." />
      {!matches.ok || !matches.data?.length ? (
        <EmptyState title="Nicio potrivire încă" text="Adaugă genuri în profil pentru potriviri mai bune." />
      ) : (
        <div className="space-y-3">
          {matches.data.map((m) => {
            const label = labels.find((l) => l.id === m.target_id)!;
            const open = campaigns.filter((c) => c.label_id === label.id);
            return (
              <Card key={m.target_id} className="p-4 sm:p-5">
                <div className="flex gap-4">
                  <ScorePill score={m.score} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Avatar name={label.name} size={28} square />
                      <Link href={`/labels/${label.slug}`} className="font-semibold hover:text-accent-soft">{label.name}</Link>
                      {label.is_real ? <Badge tone="info">Profil public</Badge> : <DemoBadge />}
                      <span className="text-xs text-muted">{label.city}</span>
                    </div>
                    <p className="mt-1 text-sm text-muted">{label.description}</p>
                    {m.ai_summary && (
                      <p className="mt-2 text-sm text-fg/90">{m.ai_summary} <AiMarker className="ml-1 align-middle" /></p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.reasons.map((r) => <Badge key={r} tone="accent" className="whitespace-normal rounded-lg">{r}</Badge>)}
                    </div>
                    {open.length > 0 && (
                      <div className="mt-4 space-y-2">
                        {open.map((c) => (
                          <div key={c.id} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-3 sm:flex-row sm:items-center">
                            <Megaphone className="hidden size-4 shrink-0 text-accent-soft sm:block" />
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-medium">{c.title}</div>
                              <div className="text-xs text-muted">
                                {c.genres.join(', ')}
                                {c.budget_min_eur !== null && c.budget_max_eur !== null && ` · ${formatEurRange(c.budget_min_eur, c.budget_max_eur)}`}
                                {c.deadline && ` · termen ${formatDate(c.deadline)}`}
                              </div>
                            </div>
                            <ApplyButton kind="campaign" id={c.id} title={c.title} applied={applied.has(c.id)} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
