'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { updateArtistProfile } from '@/lib/actions/artist';
import { autofillArtistProfile, type AutofillSuggestion } from '@/lib/ai/autofill';
import { PopularityBreakdown, PopularityRing } from '@/components/shared/popularity-ring';
import { Button, Card, CardBody, Field, Input, Select, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';

export function ProfileForm({ artist, places }: { artist: { stage_name: string; bio: string; genres: string; city: string }; places: { city: string; county: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [filling, startFill] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stageName, setStageName] = useState(artist.stage_name);
  const [bio, setBio] = useState(artist.bio);
  const [genres, setGenres] = useState(artist.genres);
  const [city, setCity] = useState(artist.city);
  const [suggestion, setSuggestion] = useState<(AutofillSuggestion & { filled: string[] }) | null>(null);

  const submit = (fd: FormData) => {
    setSaved(false);
    setError(null);
    start(async () => {
      const r = await updateArtistProfile({
        stage_name: String(fd.get('stage_name')),
        bio: String(fd.get('bio')),
        genres: String(fd.get('genres')).split(','),
        city: String(fd.get('city')) || null,
      });
      if (r.ok) {
        setSaved(true);
        setSuggestion(null);
        router.refresh();
      } else setError(r.error);
    });
  };

  const autofill = () => {
    setSaved(false);
    setError(null);
    startFill(async () => {
      const r = await autofillArtistProfile({ stageName });
      if (!r.ok || !r.data) {
        setError(r.ok ? 'The AI returned nothing' : r.error);
        return;
      }
      const s = r.data;
      const filled: string[] = [];
      if (s.bio) { setBio(s.bio); filled.push('the bio'); }
      if (s.genres.length) { setGenres(s.genres.join(', ')); filled.push('the genres'); }
      if (s.city) { setCity(s.city); filled.push('the city'); }
      setSuggestion({ ...s, filled });
    });
  };

  return (
    <Card className="max-w-2xl">
      <CardBody className="pt-6">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
          <div className="min-w-0">
            <p className="text-sm font-medium text-fg">Auto-fill profile</p>
            <p className="mt-0.5 text-sm text-muted">See what the AI knows about you. Nothing is saved until you press Save.</p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={autofill} disabled={filling || pending}>
            {filling && <Loader2 className="size-4 animate-spin" />} Fill in with AI
          </Button>
        </div>

        {suggestion && (
          <div className="mb-8 border-b border-line pb-8 text-sm">
            <p className={cn('font-mono text-[10px] uppercase tracking-[0.14em]', suggestion.grounded && suggestion.sure ? 'text-good' : 'text-warn')}>
              {suggestion.grounded ? 'AI suggestion from web sources' : 'AI suggestion, not confirmed by sources'}
              {!suggestion.sure && ' · not sure it identified you correctly'}
            </p>
            <div className="my-6 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
              <PopularityRing popularity={suggestion.popularity} genre={suggestion.genre.primary} color={suggestion.genre.color} />
              <PopularityBreakdown popularity={suggestion.popularity} color={suggestion.genre.color} />
            </div>
            <LiveAppearances items={suggestion.appearances} grounded={suggestion.grounded} />
            {suggestion.note && <p className="mt-1 text-muted">{suggestion.note}</p>}
            <p className="mt-1 text-xs text-subtle">
              {suggestion.filled.length
                ? `Filled in ${suggestion.filled.join(', ')}. Check before you save.`
                : 'Nothing changed in the form: the AI did not find enough information.'}
            </p>
            {suggestion.sources.length > 0 && (
              <ul className="mt-3 space-y-1">
                {suggestion.sources.map((s) => (
                  <li key={s.url} className="truncate text-xs">
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-muted underline-offset-2 hover:text-fg hover:underline">
                      {s.title || new URL(s.url).hostname} ↗
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form action={submit} className="space-y-5">
          <Field label="Stage name"><Input name="stage_name" value={stageName} onChange={(e) => setStageName(e.target.value)} required /></Field>
          <Field label="About you"><Textarea name="bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Genres" hint="Comma-separated, e.g. pop, folk, indie"><Input name="genres" value={genres} onChange={(e) => setGenres(e.target.value)} /></Field>
            <Field label="City">
              <Select name="city" value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="">—</option>
                {places.map((p) => <option key={p.city} value={p.city}>{p.city} ({p.county})</option>)}
              </Select>
            </Field>
          </div>
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={pending || filling}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : saved ? <Check className="size-4" /> : null} Save
            </Button>
            {saved && <span className="text-sm text-good">Profile updated</span>}
            {error && <span className="text-sm text-bad">{error}</span>}
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

const TYPE_LABEL: Record<AutofillSuggestion['appearances'][number]['event_type'], string> = {
  festival: 'Festival', zilele_orasului: 'Town days', own_concert: 'Concert', club: 'Club', corporate: 'Corporate', privat: 'Private', other: 'Event',
};
const ROLE_LABEL: Partial<Record<AutofillSuggestion['appearances'][number]['role'], string>> = {
  headliner: 'headliner', special_guest: 'special guest', opening: 'opening act', lineup: 'line-up',
};

function formatFoundDate(d: string) {
  const [y, m, day] = d.split('-').map(Number);
  if (!m) return String(y);
  const date = new Date(Date.UTC(y, m - 1, day || 1));
  return new Intl.DateTimeFormat('en-GB', day ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' } : { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
}

function LiveAppearances({ items, grounded }: { items: AutofillSuggestion['appearances']; grounded: boolean }) {
  if (!grounded) return null;
  return (
    <div className="mb-3 border-t border-line pt-5">
      <p className="font-medium text-fg">Concerts and festivals found on the web {items.length > 0 && <span className="text-muted">({items.length})</span>}</p>
      {items.length === 0 ? (
        <p className="mt-1 text-xs text-subtle">No appearances with a confirmed date and city in the search results.</p>
      ) : (
        <ul className="mt-2 max-h-72 space-y-2 overflow-y-auto pr-1">
          {items.map((a) => (
            <li key={`${a.source_url}-${a.date}-${a.city}`} className="grid grid-cols-[6.5rem_1fr] gap-3 text-xs">
              <span className="font-mono tabular-nums text-muted">{formatFoundDate(a.date)}</span>
              <span className="min-w-0">
                <span className="block truncate font-medium text-fg">{a.event_name}</span>
                <span className="text-muted">
                  {TYPE_LABEL[a.event_type]} · {a.city}{a.county && a.county !== a.city ? `, ${a.county}` : ''}
                  {ROLE_LABEL[a.role] ? ` · ${ROLE_LABEL[a.role]}` : ''}
                  {a.date >= new Date().toISOString().slice(0, a.date.length) ? ' · upcoming' : ''}
                </span>
                <a href={a.source_url} target="_blank" rel="noopener noreferrer" className="ml-1.5 text-subtle underline-offset-2 hover:text-fg hover:underline">
                  {a.source_name} ↗
                </a>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
