'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { GitCompare, Loader2, MessageSquare, Search, Send } from 'lucide-react';
import type { Artist, ArtistSource, MatchResult } from '@/lib/types';
import { startThread } from '@/lib/actions/inbox';
import { Badge, Button, ButtonLink, Card, EmptyState, Field, Input, Select, Textarea } from '@/components/ui';
import { Dialog } from '@/components/ui/dialog';
import { Avatar } from '@/components/shared/avatar';
import { ScorePill, SourceBadge } from '@/components/shared/badges';

export interface DiscoverRow {
  match: MatchResult;
  artist: Pick<Artist, 'id' | 'slug' | 'stage_name' | 'genres' | 'city' | 'county' | 'source' | 'claim_status' | 'profile_id'>;
  existingThread: string | null;
}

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
      <div className="mb-4 grid gap-2 sm:grid-cols-4">
        <div className="relative sm:col-span-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search artist…" className="pl-9" />
        </div>
        <Select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Genre"><option value="">All genres</option>{genres.map((g) => <option key={g} value={g}>{g}</option>)}</Select>
        <Select value={county} onChange={(e) => setCounty(e.target.value)} aria-label="County"><option value="">All counties</option>{counties.map((c) => <option key={c} value={c}>{c}</option>)}</Select>
        <Select value={source} onChange={(e) => setSource(e.target.value as ArtistSource | '')} aria-label="Source">
          <option value="">All sources</option>
          <option value="radar">Radar (public data)</option>
          <option value="demo">Demo</option>
          <option value="self">Registered</option>
        </Select>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm">
        <span className="text-muted">{picked.length === 0 ? 'Tick 2–3 artists to compare them.' : `${picked.length}/3 artists selected`}</span>
        <div className="flex gap-2">
          {picked.length > 0 && <Button variant="ghost" size="sm" onClick={() => setPicked([])}>Clear</Button>}
          {picked.length >= 2 ? (
            <ButtonLink href={`/label/compare?ids=${picked.map(encodeURIComponent).join(',')}`} size="sm"><GitCompare className="size-3.5" /> Compare</ButtonLink>
          ) : (
            <Button size="sm" disabled><GitCompare className="size-3.5" /> Compare</Button>
          )}
        </div>
      </div>
      {shown.length === 0 ? (
        <EmptyState title="No artists match these filters" />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {shown.map((r) => (
            <Card key={r.artist.id} className="flex flex-col p-4">
              <div className="flex gap-3">
                <ScorePill score={r.match.score} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Avatar name={r.artist.stage_name} size={28} />
                    <Link href={`/artists/${r.artist.slug}`} className="truncate font-semibold hover:text-accent-soft">{r.artist.stage_name}</Link>
                    <label className="ml-auto flex shrink-0 cursor-pointer items-center gap-1.5 text-xs text-muted">
                      <input
                        type="checkbox"
                        className="size-4 accent-accent"
                        checked={picked.includes(r.artist.id)}
                        disabled={!picked.includes(r.artist.id) && picked.length >= 3}
                        onChange={() => togglePick(r.artist.id)}
                      />
                      Compare
                    </label>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <SourceBadge artist={r.artist} />
                    {r.artist.city && <span className="text-xs text-muted">{r.artist.city}</span>}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">{r.artist.genres.map((g) => <Badge key={g}>{g}</Badge>)}</div>
              <ul className="mt-3 flex-1 space-y-1 text-sm text-fg/80">
                {r.match.reasons.map((x) => <li key={x} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-soft" />{x}</li>)}
              </ul>
              <div className="mt-4 flex gap-2 border-t border-line pt-3">
                <Link href={`/artists/${r.artist.slug}`} className="flex-1 rounded-xl border border-line py-2 text-center text-sm hover:bg-card-hover">Profile</Link>
                {r.existingThread ? (
                  <Link href={`/inbox/${r.existingThread}`} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-card-hover py-2 text-sm"><MessageSquare className="size-3.5" /> Conversation</Link>
                ) : (
                  <MessageButton artist={r.artist} />
                )}
              </div>
            </Card>
          ))}
        </div>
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
      <Button className="flex-1" size="md" onClick={() => setOpen(true)}><Send className="size-3.5" /> Send message</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Message to ${artist.stage_name}`}>
        <form action={submit} className="space-y-4">
          {!artist.profile_id && <p className="rounded-xl border border-info/25 bg-info/5 p-3 text-xs text-info">This artist hasn’t claimed their profile yet. They will get the message once they do.</p>}
          <Field label="Subject"><Input name="subject" required defaultValue="Working with our label" /></Field>
          <Field label="Message"><Textarea name="body" rows={6} required placeholder="Hi! We listened to your songs and…" /></Field>
          {error && <p className="text-sm text-bad">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
