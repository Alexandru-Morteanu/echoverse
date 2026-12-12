'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { createCampaign } from '@/lib/actions/label';
import { Button, Field, Input, Textarea } from '@/components/ui';
import { Dialog } from '@/components/ui/dialog';
import { GenrePicker } from '@/components/shared/genre-picker';

export function NewCampaignButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [genres, setGenres] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const num = (v: FormDataEntryValue | null) => (v && String(v).trim() ? Number(v) : null);

  const submit = (fd: FormData) => {
    setError(null);
    start(async () => {
      const r = await createCampaign({
        title: String(fd.get('title')),
        description: String(fd.get('description')) || null,
        genres,
        requirements: String(fd.get('requirements')) || null,
        budget_min_eur: num(fd.get('min')),
        budget_max_eur: num(fd.get('max')),
        deadline: String(fd.get('deadline')) || null,
      });
      if (r.ok) {
        setOpen(false);
        setGenres([]);
        router.refresh();
      } else setError(r.error);
    });
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus className="size-4" /> Campanie nouă</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Campanie nouă" className="sm:max-w-xl">
        <form action={submit} className="space-y-4">
          <Field label="Titlu"><Input name="title" required placeholder="Ex.: Lansări de toamnă 2027" /></Field>
          <Field label="Descriere"><Textarea name="description" rows={3} /></Field>
          <Field label="Genuri"><GenrePicker value={genres} onChange={setGenres} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Buget minim (€)"><Input name="min" type="number" min={0} step={100} /></Field>
            <Field label="Buget maxim (€)"><Input name="max" type="number" min={0} step={100} /></Field>
            <Field label="Termen"><Input name="deadline" type="date" /></Field>
          </div>
          <Field label="Cerințe"><Textarea name="requirements" rows={2} /></Field>
          {error && <p className="text-sm text-bad">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Renunță</Button>
            <Button type="submit" disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" />} Creează</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
