'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Loader2, Plus } from 'lucide-react';
import type { EventType } from '@/lib/types';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { createEvent } from '@/lib/actions/organizer';
import { Button, Field, Input, Select, Textarea } from '@/components/ui';
import { Dialog } from '@/components/ui/dialog';
import { GenrePicker } from '@/components/shared/genre-picker';

export function NewEventButton({ places, defaultType, defaultOpen }: { places: { city: string; county: string }[]; defaultType: EventType; defaultOpen?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(!!defaultOpen);
  const [genres, setGenres] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const submit = (fd: FormData) => {
    setError(null);
    const city = String(fd.get('city'));
    start(async () => {
      const r = await createEvent({
        title: String(fd.get('title')),
        description: String(fd.get('description')) || null,
        event_type: fd.get('event_type') as EventType,
        date: String(fd.get('date')),
        city,
        county: places.find((p) => p.city === city)?.county ?? '',
        address: null,
        genres,
        budget_total_eur: Number(fd.get('budget')),
        artists_needed: Number(fd.get('artists')),
        audience: String(fd.get('audience')) || null,
        requirements: String(fd.get('requirements')) || null,
        application_deadline: null,
      });
      if (r.ok && r.data) {
        setOpen(false);
        router.push(`/organizer/events/${r.data.id}`);
      } else setError(r.ok ? 'Eroare' : r.error);
    });
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus className="size-4" /> Eveniment nou</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Eveniment nou" subtitle="După salvare vezi imediat artiștii recomandați." className="sm:max-w-2xl">
        <form action={submit} className="space-y-4">
          <Field label="Titlu"><Input name="title" required placeholder="Ex.: Zilele Orașului 2027" /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Tip">
              <Select name="event_type" defaultValue={defaultType}>
                {(Object.keys(EVENT_TYPE_LABEL) as EventType[]).map((t) => <option key={t} value={t}>{EVENT_TYPE_LABEL[t]}</option>)}
              </Select>
            </Field>
            <Field label="Data"><Input name="date" type="date" required min="2027-01-01" defaultValue="2027-08-01" /></Field>
            <Field label="Oraș">
              <Select name="city" required defaultValue="">
                <option value="" disabled>— alege —</option>
                {places.map((p) => <option key={p.city} value={p.city}>{p.city} ({p.county})</option>)}
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Buget total (EUR)"><Input name="budget" type="number" min={100} step={100} required defaultValue={10000} /></Field>
            <Field label="Artiști necesari"><Input name="artists" type="number" min={1} max={20} required defaultValue={2} /></Field>
          </div>
          <Field label="Genuri"><GenrePicker value={genres} onChange={setGenres} /></Field>
          <Field label="Public"><Input name="audience" placeholder="Ex.: familii, toate vârstele (~3.000 de persoane)" /></Field>
          <Field label="Descriere"><Textarea name="description" rows={2} /></Field>
          <Field label="Cerințe"><Textarea name="requirements" rows={2} placeholder="Durată recital, sonorizare, etc." /></Field>
          {error && <p className="text-sm text-bad">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Renunță</Button>
            <Button type="submit" disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" />} Creează evenimentul</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
