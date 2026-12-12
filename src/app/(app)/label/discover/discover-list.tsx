'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import type { Artist, ArtistSource, MatchResult } from '@/lib/types';
import { startThread } from '@/lib/actions/inbox';
import { Button, ButtonLink, EmptyState, Field, Input, Select, Textarea } from '@/components/ui';
import { Dialog } from '@/components/ui/dialog';
import { ScorePill, SourceBadge } from '@/components/shared/badges';

export interface DiscoverRow {
  match: MatchResult;
  artist: Pick<Artist, 'id' | 'slug' | 'stage_name' | 'genres' | 'city' | 'county' | 'source' | 'claim_status' | 'profile_id'>;
  existingThread: string | null;
}

const actionLink = 'group inline-flex items-center gap-1.5 text-sm font-medium text-fg hover:text-accent-soft';

export function DiscoverList({ rows }: { rows: DiscoverRow[] }) {
  const [q, setQ] = useState('');
  const [genre, setGenre] = useState('');
  const [county, setCounty] = useState('');
  const [source, setSource] = useState<ArtistSource | ''>('');
  const [picked, setPicked] = useState<string[]>([]);
  const togglePick = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? p : [...p, id]));
  const genres = useMemo(() => [...new Set(rows.flatMap((r) => r.artist.genres))].sort(), [rows]);
  const counties = useMemo(() => [...new Set(rows.map((r) => r.artist.county).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'ro')), [rows]);
  const shown = rows.filter(
    (r) =>
      (!q || r.artist.stage_name.toLowerCase().includes(q.toLowerCase())) &&
      (!genre || r.artist.genres.includes(genre)) &&
      (!county || r.artist.county === county) &&
      (!source || r.artist.source === source),
  );

  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-4">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search artist…" aria-label="Search artist" />
        <Select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Genre"><option value="">All genres</option>{genres.map((g) => <option key={g} value={g}>{g}</option>)}</Select>
        <Select value={county} onChange={(e) => setCounty(e.target.value)} aria-label="County"><option value="">All counties</option>{counties.map((c) => <option key={c} value={c}>{c}</option>)}</Select>
        <Select value={source} onChange={(e) => setSource(e.target.value as ArtistSource | '')} aria-label="Source">
          <option value="">All sources</option>
          <option value="radar">Radar (public data)</option>
          <option value="demo">Demo</option>
          <option value="self">Registered</option>
        </Select>
      </div>

      <div className="mt-4 mb-2 flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-muted">{picked.length === 0 ? 'Tick 2–3 artists to compare them.' : `${picked.length} of 3 selected`}</span>
        <div className="flex items-center gap-4">
          {picked.length > 0 && <button type="button" onClick={() => setPicked([])} className="text-subtle hover:text-fg">Clear</button>}
          {picked.length >= 2 ? (
            <ButtonLink href={`/label/compare?ids=${picked.map(encodeURIComponent).join(',')}`} size="sm">Compare</ButtonLink>
          ) : (
            <Button size="sm" variant="secondary" disabled>Compare</Button>
          )}
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState title="No artists match these filters" />
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {shown.map((r) => (
            <li key={r.artist.id} className="flex gap-4 py-6">
              <input
                type="checkbox"
                className="mt-1.5 size-3.5 shrink-0 cursor-pointer accent-[var(--color-fg)]"
                aria-label={`Compare ${r.artist.stage_name}`}
                checked={picked.includes(r.artist.id)}
                disabled={!picked.includes(r.artist.id) && picked.length >= 3}
                onChange={() => togglePick(r.artist.id)}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-6">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <Link href={`/artists/${r.artist.slug}`} className="font-medium hover:text-accent-soft">{r.artist.stage_name}</Link>
                      <SourceBadge artist={r.artist} />
                    </div>
                    <div className="mt-1 text-sm text-muted">{[r.artist.city, r.artist.genres.join(', ')].filter(Boolean).join(' · ')}</div>
                  </div>
                  <ScorePill score={r.match.score} />
                </div>
                {r.match.reasons.length > 0 && <p className="mt-3 text-sm text-fg/80">{r.match.reasons.slice(0, 2).join(' · ')}</p>}
                <div className="mt-3 flex items-center gap-6">
                  <Link href={`/artists/${r.artist.slug}`} className="text-sm text-muted hover:text-fg">Profile</Link>
                  {r.existingThread ? (
                    <Link href={`/inbox/${r.existingThread}`} className={actionLink}>Conversation <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></Link>
                  ) : (
                    <MessageButton artist={r.artist} />
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MessageButton({ artist }: { artist: DiscoverRow['artist'] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const submit = (fd: FormData) => {
    setError(null);
    start(async () => {
      const r = await startThread({ artistId: artist.id, subject: String(fd.get('subject')), body: String(fd.get('body')) });
      if (r.ok && r.data) router.push(`/inbox/${r.data.threadId}`);
      else setError(r.ok ? 'Error' : r.error);
    });
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={actionLink}>
        Send message <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Message to ${artist.stage_name}`}>
        <form action={submit} className="space-y-5">
          {!artist.profile_id && <p className="text-sm text-muted">This artist hasn’t claimed their profile yet. They will get the message once they do.</p>}
          <Field label="Subject"><Input name="subject" required defaultValue="Working with our label" /></Field>
          <Field label="Message"><Textarea name="body" rows={6} required placeholder="Hi! We listened to your songs and…" /></Field>
          {error && <p className="text-sm text-bad">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" />} Send</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
