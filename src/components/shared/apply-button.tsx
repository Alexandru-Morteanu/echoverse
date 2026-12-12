'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ArrowRight, Loader2, Send } from 'lucide-react';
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
    return <span className="inline-flex h-8 items-center font-mono text-[10px] uppercase tracking-[0.14em] text-good">Applied</span>;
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
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group inline-flex h-8 items-center gap-1.5 text-sm font-medium text-fg underline-offset-4 hover:text-accent-soft hover:underline"
      >
        Apply <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Apply" subtitle={title}>
        <form action={submit} className="space-y-4">
          <Field label="Message to the organizer">
            <Textarea name="message" rows={4} placeholder="A few words about you and why it's a fit…" />
          </Field>
          {kind === 'event' && (
            <Field label="Proposed fee (EUR)" hint="Optional. Start from the estimated range.">
              <Input name="fee" type="number" min={0} step={100} defaultValue={suggestedFee} />
            </Field>
          )}
          {error && <p className="text-sm text-bad">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send application
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
