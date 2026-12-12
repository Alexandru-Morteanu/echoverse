'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, ExternalLink, Loader2, Sparkles } from 'lucide-react';
import { updateArtistProfile } from '@/lib/actions/artist';
import { autofillArtistProfile, type AutofillSuggestion } from '@/lib/ai/autofill';
import { PopularityBreakdown, PopularityRing } from '@/components/shared/popularity-ring';
import { Button, Card, CardBody, Field, Input, Select, Textarea } from '@/components/ui';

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
        setError(r.ok ? 'AI-ul nu a întors nimic' : r.error);
        return;
      }
      const s = r.data;
      const filled: string[] = [];
      if (s.bio) { setBio(s.bio); filled.push('descrierea'); }
      if (s.genres.length) { setGenres(s.genres.join(', ')); filled.push('genurile'); }
      if (s.city) { setCity(s.city); filled.push('orașul'); }
      setSuggestion({ ...s, filled });
    });
  };

  return (
    <Card className="max-w-2xl">
      <CardBody>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-fg">Auto-fill profile</p>
            <p className="text-xs text-muted">Vezi ce știe AI-ul despre tine. Nimic nu se salvează până nu apeși Salvează.</p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={autofill} disabled={filling || pending}>
            {filling ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Completează cu AI
          </Button>
        </div>

        {suggestion && (
          <div className={`mb-5 rounded-xl border px-4 py-3 text-sm ${suggestion.grounded && suggestion.sure ? 'border-good/30 bg-good/5' : 'border-warn/30 bg-warn/5'}`}>
            <p className="font-medium text-fg">
              {suggestion.grounded ? 'Propunere AI din surse web' : 'Propunere AI, neconfirmată de surse'}
              {!suggestion.sure && ' · AI-ul nu e sigur că te-a identificat corect'}
            </p>
            <div className="my-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
              <PopularityRing popularity={suggestion.popularity} genre={suggestion.genre.primary} color={suggestion.genre.color} />
              <PopularityBreakdown popularity={suggestion.popularity} color={suggestion.genre.color} />
            </div>
            {suggestion.note && <p className="mt-1 text-muted">{suggestion.note}</p>}
            <p className="mt-1 text-xs text-subtle">
              {suggestion.filled.length
                ? `Am completat ${suggestion.filled.join(', ')}. Verifică înainte să salvezi.`
                : 'Nu am schimbat nimic în formular: AI-ul nu a găsit destule informații.'}
            </p>
            {suggestion.sources.length > 0 && (
              <ul className="mt-2 space-y-1">
                {suggestion.sources.map((s) => (
                  <li key={s.url} className="truncate text-xs">
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-info hover:underline">
                      <ExternalLink className="size-3 shrink-0" /> {s.title || new URL(s.url).hostname}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form action={submit} className="space-y-4">
          <Field label="Nume de scenă"><Input name="stage_name" value={stageName} onChange={(e) => setStageName(e.target.value)} required /></Field>
          <Field label="Despre tine"><Textarea name="bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Genuri" hint="Separate prin virgulă, ex.: pop, folk, indie"><Input name="genres" value={genres} onChange={(e) => setGenres(e.target.value)} /></Field>
            <Field label="Oraș">
              <Select name="city" value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="">—</option>
                {places.map((p) => <option key={p.city} value={p.city}>{p.city} ({p.county})</option>)}
              </Select>
            </Field>
          </div>
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={pending || filling}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : saved ? <Check className="size-4" /> : null} Salvează
            </Button>
            {saved && <span className="text-sm text-good">Profil actualizat</span>}
            {error && <span className="text-sm text-bad">{error}</span>}
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
