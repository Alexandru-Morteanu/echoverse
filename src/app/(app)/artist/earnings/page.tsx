import { getDb } from '@/lib/db';
import { getMyArtist } from '@/lib/db/queries';
import { candidateFor } from '@/lib/ai/data';
import { latestStat, TIER_LABEL } from '@/lib/scoring/fees';
import { countsFromAppearances } from '@/lib/scoring/revenue';
import { PageHeader } from '@/components/shared/page-header';
import { EstimateTag } from '@/components/shared/badges';
import { EmptyState } from '@/components/ui';
import { EarningsEstimator } from './earnings-estimator';

export const metadata = { title: 'Estimator venituri' };

export default async function ArtistEarningsPage() {
  const me = await getMyArtist();
  if (!me) return <EmptyState title="Nu ai un profil de artist" />;
  const db = await getDb();
  const { tier, stats, appearances } = candidateFor(db, me);
  const defaults = countsFromAppearances(appearances, new Date());
  const listeners = latestStat(stats)?.monthly_listeners ?? null;

  return (
    <>
      <PageHeader
        eyebrow={<span className="flex items-center gap-1">Planificare <EstimateTag /></span>}
        title="Estimator venituri"
        subtitle={`Cât ai putea câștiga într-un an, după numărul de evenimente. ${TIER_LABEL[tier]}.`}
      />
      <EarningsEstimator tier={tier} defaults={defaults} listeners={listeners} />
    </>
  );
}
