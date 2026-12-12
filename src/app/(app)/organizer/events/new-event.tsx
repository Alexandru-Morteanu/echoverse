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
      } else setError(r.ok ? 'Error' : r.error);
    });
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus className="size-4" /> New event</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="New event" subtitle="Once saved, you see the recommended artists right away." className="sm:max-w-2xl">
        <form action={submit} className="space-y-4">
          <Field label="Title"><Input name="title" required placeholder="e.g. Town Days 2027" /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Type">
              <Select name="event_type" defaultValue={defaultType}>
                {(Object.keys(EVENT_TYPE_LABEL) as EventType[]).map((t) => <option key={t} value={t}>{EVENT_TYPE_LABEL[t]}</option>)}
              </Select>
            </Field>
            <Field label="Date"><Input name="date" type="date" required min="2027-01-01" defaultValue="2027-08-01" /></Field>
            <Field label="City">
              <Select name="city" required defaultValue="">
                <option value="" disabled>— choose —</option>
                {places.map((p) => <option key={p.city} value={p.city}>{p.city} ({p.county})</option>)}
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Total budget (EUR)"><Input name="budget" type="number" min={100} step={100} required defaultValue={10000} /></Field>
            <Field label="Artists needed"><Input name="artists" type="number" min={1} max={20} required defaultValue={2} /></Field>
          </div>
          <Field label="Genres"><GenrePicker value={genres} onChange={setGenres} /></Field>
          <Field label="Audience"><Input name="audience" placeholder="e.g. families, all ages (~3,000 people)" /></Field>
          <Field label="Description"><Textarea name="description" rows={2} /></Field>
          <Field label="Requirements"><Textarea name="requirements" rows={2} placeholder="Set length, sound, etc." /></Field>
          {error && <p className="text-sm text-bad">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" />} Create event</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
