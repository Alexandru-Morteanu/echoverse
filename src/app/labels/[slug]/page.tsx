import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink, Megaphone } from 'lucide-react';
import { getLabelBySlug } from '@/lib/db/queries';
import { getDb } from '@/lib/db';
import { formatDate, formatEurRange } from '@/lib/format';
import { PublicFrame } from '@/components/shared/public-frame';
import { Avatar } from '@/components/shared/avatar';
import { DemoBadge } from '@/components/shared/badges';
import { Badge, Card, CardBody, CardHeader } from '@/components/ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getLabelBySlug(slug);
  return { title: data?.label.name ?? 'Casă de discuri' };
}

export default async function LabelPublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [data, db] = await Promise.all([getLabelBySlug(slug), getDb()]);
  if (!data) notFound();
  const { label, roster, campaigns } = data;
  return (
    <PublicFrame>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <Avatar name={label.name} size={88} square />
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap gap-2">{label.is_real ? <Badge tone="info">Profil public</Badge> : <DemoBadge />}</div>
          <h1 className="font-display text-3xl font-bold break-words">{label.name}</h1>
          <p className="mt-1 max-w-2xl text-fg/80">{label.description}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            {label.city && <span>{label.city}</span>}
            {label.genres.map((g) => <Badge key={g}>{g}</Badge>)}
            {label.website && (
              <a href={label.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-accent-soft hover:underline">
                Site oficial <ExternalLink className="size-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Artiști" subtitle={label.is_real ? 'Doar nume, din surse publice' : undefined} />
          <CardBody>
            {roster.length === 0 ? (
              <p className="text-sm text-muted">{label.is_real ? 'Lista de artiști va fi adăugată din surse publice.' : 'Niciun artist listat.'}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {roster.map((r) => {
                  const a = r.artist_id ? db.artists.find((x) => x.id === r.artist_id) : null;
                  return a ? (
                    <Link key={r.id} href={`/artists/${a.slug}`} className="rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-sm text-accent-soft hover:bg-accent/20">{r.artist_name}</Link>
                  ) : (
                    <span key={r.id} className="rounded-full border border-line px-3 py-1 text-sm">{r.artist_name}</span>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Campanii deschise" />
          <CardBody className="space-y-2">
            {campaigns.filter((c) => c.status === 'open').length === 0 && <p className="text-sm text-muted">Nicio campanie deschisă.</p>}
            {campaigns.filter((c) => c.status === 'open').map((c) => (
              <div key={c.id} className="flex gap-3 rounded-xl border border-line p-3">
                <Megaphone className="mt-0.5 size-4 shrink-0 text-accent-soft" />
                <div className="min-w-0">
                  <div className="text-sm font-medium">{c.title}</div>
                  <div className="text-xs text-muted">
                    {c.genres.join(', ')}
                    {c.budget_min_eur !== null && c.budget_max_eur !== null && ` · ${formatEurRange(c.budget_min_eur, c.budget_max_eur)}`}
                    {c.deadline && ` · termen ${formatDate(c.deadline)}`}
                  </div>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </PublicFrame>
  );
}
