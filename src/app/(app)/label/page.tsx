import Link from 'next/link';
import { ArrowRight, ClipboardList, Megaphone, Search } from 'lucide-react';
import { getMyLabel, listApplicationsReceived, listCampaigns } from '@/lib/db/queries';
import { getArtistMatchesForLabel } from '@/lib/ai/matches';
import { getDb } from '@/lib/db';
import { PageHeader, StatCard } from '@/components/shared/page-header';
import { Avatar } from '@/components/shared/avatar';
import { DemoBadge, ScorePill, SourceBadge } from '@/components/shared/badges';
import { StatusChip } from '@/components/shared/status';
import { ButtonLink, Card, CardBody, CardHeader, EmptyState } from '@/components/ui';

export const metadata = { title: 'Panou casă de discuri' };

export default async function LabelDashboard() {
  const label = await getMyLabel();
  if (!label) return <EmptyState title="Profil de casă de discuri lipsă" />;
  const [campaigns, apps, matches] = await Promise.all([listCampaigns({ labelId: label.id }), listApplicationsReceived(), getArtistMatchesForLabel()]);
  const db = await getDb();
  const top = (matches.ok ? matches.data ?? [] : []).slice(0, 3);

  return (
    <>
      <PageHeader
        eyebrow={<span className="flex flex-wrap items-center gap-2">Casă de discuri {!label.is_real && <DemoBadge />}</span>}
        title={label.name}
        subtitle={label.description}
        action={<ButtonLink href="/label/discover"><Search className="size-4" /> Descoperă artiști</ButtonLink>}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Campanii deschise" value={campaigns.filter((c) => c.status === 'open').length} icon={<Megaphone className="size-4" />} />
        <StatCard label="Aplicații primite" value={apps.length} icon={<ClipboardList className="size-4" />} hint={`${apps.filter((a) => a.status === 'pending').length} în așteptare`} />
        <StatCard label="Artiști potriviți" value={matches.ok ? matches.data?.length ?? 0 : 0} icon={<Search className="size-4" />} hint="Scor de potrivire ≥ 40" />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Top artiști sugerați" action={<Link href="/label/discover" className="text-sm text-accent-soft hover:underline">Toți</Link>} />
          <CardBody className="space-y-2">
            {top.length === 0 && <p className="text-sm text-muted">Niciun artist potrivit încă.</p>}
            {top.map((m) => {
              const a = db.artists.find((x) => x.id === m.target_id)!;
              return (
                <Link key={a.id} href={`/artists/${a.slug}`} className="flex items-center gap-3 rounded-xl border border-line p-3 transition hover:border-accent/40 hover:bg-card-hover">
                  <ScorePill score={m.score} />
                  <Avatar name={a.stage_name} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{a.stage_name}</span><SourceBadge artist={a} /></div>
                    <div className="truncate text-xs text-muted">{m.reasons[0]}</div>
                  </div>
                  <ArrowRight className="size-4 text-subtle" />
                </Link>
              );
            })}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Aplicații recente" action={<Link href="/label/applications" className="text-sm text-accent-soft hover:underline">Toate</Link>} />
          <CardBody className="space-y-2">
            {apps.length === 0 && <p className="text-sm text-muted">Nicio aplicație încă.</p>}
            {apps.slice(0, 5).map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{a.artist.stage_name}</div>
                  <div className="truncate text-xs text-muted">{a.campaign?.title}</div>
                </div>
                <StatusChip status={a.status} />
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
