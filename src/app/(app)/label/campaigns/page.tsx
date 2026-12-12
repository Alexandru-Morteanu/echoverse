import { getMyLabel, listCampaigns } from '@/lib/db/queries';
import { getDb } from '@/lib/db';
import { formatDate, formatEurRange } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { Badge, EmptyState } from '@/components/ui';
import { NewCampaignButton } from './new-campaign';

export const metadata = { title: 'Campaigns' };

export default async function CampaignsPage() {
  const label = await getMyLabel();
  if (!label) return <EmptyState title="No label profile" />;
  const [campaigns, db] = await Promise.all([listCampaigns({ labelId: label.id }), getDb()]);
  return (
    <>
      <PageHeader title="Campaigns" subtitle="Say what artists you are looking for; the right ones apply directly." action={<NewCampaignButton />} />
      {campaigns.length === 0 ? (
        <EmptyState title="No campaigns" text="Create your first scouting campaign." />
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {campaigns.map((c) => {
            const n = db.applications.filter((a) => a.campaign_id === c.id).length;
            const meta = [
              c.genres.join(', '),
              c.budget_min_eur !== null && c.budget_max_eur !== null ? formatEurRange(c.budget_min_eur, c.budget_max_eur) : null,
              c.deadline ? `deadline ${formatDate(c.deadline)}` : null,
              `${n} ${n === 1 ? 'application' : 'applications'}`,
            ].filter(Boolean);
            return (
              <li key={c.id} className="py-6">
                <div className="flex items-start justify-between gap-6">
                  <h3 className="min-w-0 font-medium break-words">{c.title}</h3>
                  <Badge tone={c.status === 'open' ? 'good' : 'neutral'} className="mt-1">{c.status === 'open' ? 'Open' : 'Closed'}</Badge>
                </div>
                {c.description && <p className="mt-1 max-w-2xl text-sm break-words text-muted">{c.description}</p>}
                <p className="mt-2 text-sm text-fg/80">{meta.join(' · ')}</p>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
