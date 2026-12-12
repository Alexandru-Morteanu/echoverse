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
      <Button onClick={() => setOpen(true)}><Plus className="size-4" /> New campaign</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="New campaign" className="sm:max-w-xl">
        <form action={submit} className="space-y-4">
          <Field label="Title"><Input name="title" required placeholder="e.g. Autumn releases 2027" /></Field>
          <Field label="Description"><Textarea name="description" rows={3} /></Field>
          <Field label="Genres"><GenrePicker value={genres} onChange={setGenres} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Minimum budget (€)"><Input name="min" type="number" min={0} step={100} /></Field>
            <Field label="Maximum budget (€)"><Input name="max" type="number" min={0} step={100} /></Field>
            <Field label="Deadline"><Input name="deadline" type="date" /></Field>
          </div>
          <Field label="Requirements"><Textarea name="requirements" rows={2} /></Field>
          {error && <p className="text-sm text-bad">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" />} Create</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
