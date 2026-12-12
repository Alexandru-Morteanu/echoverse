import { Megaphone } from 'lucide-react';
import { getMyLabel, listCampaigns } from '@/lib/db/queries';
import { getDb } from '@/lib/db';
import { formatDate, formatEurRange } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { Badge, Card, EmptyState } from '@/components/ui';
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
        <EmptyState icon={<Megaphone className="size-8" />} title="No campaigns" text="Create your first scouting campaign." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {campaigns.map((c) => {
            const n = db.applications.filter((a) => a.campaign_id === c.id).length;
            return (
              <Card key={c.id} className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="min-w-0 font-semibold break-words">{c.title}</h3>
                  <Badge tone={c.status === 'open' ? 'good' : 'neutral'}>{c.status === 'open' ? 'Open' : 'Closed'}</Badge>
                </div>
                <p className="mt-1 text-sm break-words text-muted">{c.description}</p>
                <div className="mt-3 flex flex-wrap gap-1">{c.genres.map((g) => <Badge key={g} tone="accent">{g}</Badge>)}</div>
                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3 text-xs">
                  <div><div className="text-subtle">Budget</div><div className="font-medium">{c.budget_min_eur !== null && c.budget_max_eur !== null ? formatEurRange(c.budget_min_eur, c.budget_max_eur) : '—'}</div></div>
                  <div><div className="text-subtle">Deadline</div><div className="font-medium">{formatDate(c.deadline)}</div></div>
                  <div><div className="text-subtle">Applications</div><div className="font-medium">{n}</div></div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
