'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, Loader2, Send } from 'lucide-react';
import { applyToEvent, applyToCampaign } from '@/lib/actions/artist';
import { Button, Field, Input, Textarea } from '@/components/ui';
import { Dialog } from '@/components/ui/dialog';

export function ApplyEventButton({ eventId, title, applied, suggestedFee }: { eventId: string; title: string; applied: boolean; suggestedFee: number }) {
  return <ApplyButton kind="event" id={eventId} title={title} applied={applied} suggestedFee={suggestedFee} />;
}

export function ApplyButton({ kind, id, title, applied, suggestedFee }: { kind: 'event' | 'campaign'; id: string; title: string; applied: boolean; suggestedFee?: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(applied);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (done) {
    return (
      <span className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-good/30 bg-good/10 px-3 text-xs font-medium text-good">
        <Check className="size-3.5" /> Ai aplicat
      </span>
    );
  }

  const submit = (fd: FormData) => {
    setError(null);
    start(async () => {
      const message = String(fd.get('message') ?? '');
      const fee = String(fd.get('fee') ?? '');
      const r = kind === 'event'
        ? await applyToEvent({ eventId: id, message, proposedFeeEur: fee ? Number(fee) : null })
        : await applyToCampaign({ campaignId: id, message });
      if (r.ok) {
        setDone(true);
        setOpen(false);
        router.refresh();
      } else setError(r.error);
    });
  };

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>Aplică</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Aplică" subtitle={title}>
        <form action={submit} className="space-y-4">
          <Field label="Mesaj pentru organizator">
            <Textarea name="message" rows={4} placeholder="Câteva cuvinte despre tine și de ce ți se potrivește…" />
          </Field>
          {kind === 'event' && (
            <Field label="Onorariu propus (EUR)" hint="Opțional. Pornește de la intervalul estimat.">
              <Input name="fee" type="number" min={0} step={100} defaultValue={suggestedFee} />
            </Field>
          )}
          {error && <p className="text-sm text-bad">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Renunță</Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Trimite aplicația
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
