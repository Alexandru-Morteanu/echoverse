'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Loader2, Send } from 'lucide-react';
import { sendMessage } from '@/lib/actions/inbox';
import { Button, Input, Textarea } from '@/components/ui';

export function Composer({ threadId, canOffer }: { threadId: string; canOffer: boolean }) {
  const router = useRouter();
  const [body, setBody] = useState('');
  const [fee, setFee] = useState('');
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const send = () => {
    setError(null);
    start(async () => {
      const r = await sendMessage({ threadId, body, offerFeeEur: fee ? Number(fee) : undefined });
      if (r.ok) {
        setBody('');
        setFee('');
        router.refresh();
      } else setError(r.error);
    });
  };

  return (
    <div className="space-y-2">
      <Textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Scrie un mesaj…" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        {canOffer ? (
          <div className="flex items-center gap-2">
            <Input type="number" min={0} step={100} value={fee} onChange={(e) => setFee(e.target.value)} placeholder="Ofertă nouă (€)" className="h-9 w-40 max-w-full" />
          </div>
        ) : <span />}
        <div className="flex items-center gap-2">
          {error && <span className="text-sm text-bad">{error}</span>}
          <Button onClick={send} disabled={pending || !body.trim()}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Trimite
          </Button>
        </div>
      </div>
    </div>
  );
}
