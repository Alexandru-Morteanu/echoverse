'use client';

import { useState, useTransition } from 'react';
import { Check, Laugh, Loader2, Briefcase, Smile, Sparkles } from 'lucide-react';
import type { VoiceTone } from '@/lib/types';
import { upsertArtistVoice } from '@/lib/actions/artist';
import { Button, Card, CardBody, CardHeader, Field, Input, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';

const TONES: { tone: VoiceTone; label: string; text: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { tone: 'prietenos', label: 'Prietenos', text: 'Cald, direct, cu emoji ocazional', icon: Smile },
  { tone: 'profesionist', label: 'Profesionist', text: 'Formal, concis, la obiect', icon: Briefcase },
  { tone: 'amuzant', label: 'Amuzant', text: 'Jucăuș, cu personalitate', icon: Laugh },
];

const PREVIEW: Record<VoiceTone, string> = {
  prietenos: 'Bună! Mulțumesc mult pentru invitație, mă bucur tare că v-ați gândit la mine 😊 Pentru un recital ca ăsta aș propune un onorariu de 3.300 €. Dacă vă convine, eu sunt pregătită!',
  profesionist: 'Bună ziua. Vă mulțumim pentru invitație. Pentru acest tip de eveniment, onorariul nostru este de 3.300 €. Dacă sunteți de acord, putem confirma disponibilitatea și trimite rider-ul tehnic.',
  amuzant: 'Salutare! Ce surpriză faină 🎶 Ne-ar plăcea mult, doar că bugetul ar trebui să urce un pic, la 3.300 €. Dacă bate palma, ne pregătim de spectacol!',
};

export function VoiceForm({ artistName, initial }: { artistName: string; initial: { tone: VoiceTone; samples: string[]; signature: string } }) {
  const [tone, setTone] = useState<VoiceTone>(initial.tone);
  const [samples, setSamples] = useState(initial.samples);
  const [signature, setSignature] = useState(initial.signature);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    setSaved(false);
    setError(null);
    start(async () => {
      const r = await upsertArtistVoice({ tone, sample_messages: samples, signature: signature.trim() || null });
      if (r.ok) setSaved(true);
      else setError(r.error);
    });
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <Card>
        <CardBody className="space-y-6">
          <div>
            <div className="mb-2 text-xs font-medium text-muted">Ton</div>
            <div className="grid gap-2 sm:grid-cols-3">
              {TONES.map((t) => (
                <button
                  key={t.tone}
                  onClick={() => setTone(t.tone)}
                  className={cn('rounded-2xl border p-3 text-left transition', tone === t.tone ? 'border-accent bg-accent/10' : 'border-line hover:bg-card-hover')}
                >
                  <t.icon className={cn('size-5', tone === t.tone ? 'text-accent-soft' : 'text-muted')} />
                  <div className="mt-2 text-sm font-semibold">{t.label}</div>
                  <div className="text-xs text-muted">{t.text}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <div className="text-xs font-medium text-muted">3 mesaje scrise de tine (AI-ul îți imită stilul)</div>
            {samples.map((s, i) => (
              <Textarea
                key={i}
                rows={2}
                value={s}
                maxLength={500}
                placeholder={`Exemplu ${i + 1}: un mesaj pe care l-ai trimis unui organizator`}
                onChange={(e) => setSamples((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))}
              />
            ))}
          </div>
          <Field label="Semnătură">
            <Input value={signature} maxLength={80} onChange={(e) => setSignature(e.target.value)} />
          </Field>
          <div className="flex items-center gap-3">
            <Button onClick={save} disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : saved ? <Check className="size-4" /> : null} Salvează vocea
            </Button>
            {saved && <span className="text-sm text-good">Salvat</span>}
            {error && <span className="text-sm text-bad">{error}</span>}
          </div>
        </CardBody>
      </Card>

      <Card className="h-fit border-accent/30 lg:sticky lg:top-8">
        <CardHeader title="Previzualizare" subtitle="Așa sună un răspuns scris de AI pentru tine" />
        <CardBody>
          <div className="rounded-2xl rounded-tl-sm border border-line bg-surface p-4 text-sm leading-relaxed">
            {PREVIEW[tone]}
            <div className="mt-3 text-muted">{signature || artistName}</div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-accent-soft"><Sparkles className="size-3" /> Exemplu: contraofertă de 3.300 €</div>
        </CardBody>
      </Card>
    </div>
  );
}
