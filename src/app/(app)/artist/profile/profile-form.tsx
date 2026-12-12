'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { updateArtistProfile } from '@/lib/actions/artist';
import { Button, Card, CardBody, Field, Input, Select, Textarea } from '@/components/ui';

export function ProfileForm({ artist, places }: { artist: { stage_name: string; bio: string; genres: string; city: string }; places: { city: string; county: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        router.refresh();
      } else setError(r.error);
    });
  };

  return (
    <Card className="max-w-2xl">
      <CardBody>
        <form action={submit} className="space-y-4">
          <Field label="Nume de scenă"><Input name="stage_name" defaultValue={artist.stage_name} required /></Field>
          <Field label="Despre tine"><Textarea name="bio" rows={4} defaultValue={artist.bio} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Genuri" hint="Separate prin virgulă, ex.: pop, folk, indie"><Input name="genres" defaultValue={artist.genres} /></Field>
            <Field label="Oraș">
              <Select name="city" defaultValue={artist.city}>
                <option value="">—</option>
                {places.map((p) => <option key={p.city} value={p.city}>{p.city} ({p.county})</option>)}
              </Select>
            </Field>
          </div>
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={pending}>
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
