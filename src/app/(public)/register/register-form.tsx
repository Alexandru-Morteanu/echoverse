'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Building2, Disc3, Loader2, Mic2 } from 'lucide-react';
import type { EventType, Role } from '@/lib/types';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { signUp } from '@/lib/actions/auth';
import { Button, Field, Input, Select } from '@/components/ui';
import { cn } from '@/lib/utils';

const ROLES: { role: Role; label: string; text: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { role: 'artist', label: 'Artist', text: 'Solist, trupă, DJ', icon: Mic2 },
  { role: 'label', label: 'Casă de discuri', text: 'Label, management', icon: Disc3 },
  { role: 'organizer', label: 'Organizator', text: 'Primărie, firmă, club', icon: Building2 },
];

export function RegisterForm({ places, claim }: { places: { city: string; county: string }[]; claim: { id: string; name: string } | null }) {
  const router = useRouter();
  const [role, setRole] = useState<Role>('artist');
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const effectiveRole: Role = claim ? 'artist' : role;

  const submit = (fd: FormData) => {
    setError(null);
    start(async () => {
      const r = await signUp({
        email: String(fd.get('email')),
        password: String(fd.get('password')),
        displayName: claim ? claim.name : String(fd.get('displayName')),
        role: effectiveRole,
        claimArtistId: claim?.id,
        orgType: (fd.get('orgType') as EventType) || undefined,
        city: String(fd.get('city') || '') || undefined,
      });
      if (r.ok && r.data) {
        router.push(r.data.redirectTo);
        router.refresh();
      } else setError(r.ok ? 'Eroare' : r.error);
    });
  };

  return (
    <form action={submit} className="space-y-5">
      {!claim && (
        <div className="grid grid-cols-3 gap-2">
          {ROLES.map((r) => (
            <button
              type="button"
              key={r.role}
              onClick={() => setRole(r.role)}
              className={cn(
                'flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition',
                role === r.role ? 'border-accent bg-accent/10' : 'border-line hover:bg-card-hover',
              )}
            >
              <r.icon className={cn('size-5', role === r.role ? 'text-accent-soft' : 'text-muted')} />
              <span className="text-xs font-semibold sm:text-sm">{r.label}</span>
              <span className="hidden text-[11px] text-muted sm:block">{r.text}</span>
            </button>
          ))}
        </div>
      )}

      {!claim && (
        <Field label={effectiveRole === 'artist' ? 'Nume de scenă' : effectiveRole === 'label' ? 'Numele casei de discuri' : 'Numele organizației'}>
          <Input name="displayName" required minLength={2} />
        </Field>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email">
          <Input name="email" type="email" required autoComplete="email" />
        </Field>
        <Field label="Parolă" hint="Minim 6 caractere">
          <Input name="password" type="password" required minLength={6} autoComplete="new-password" />
        </Field>
      </div>
      {!claim && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Oraș">
            <Select name="city" defaultValue="">
              <option value="">— alege —</option>
              {places.map((p) => (
                <option key={p.city} value={p.city}>{p.city} ({p.county})</option>
              ))}
            </Select>
          </Field>
          {effectiveRole === 'organizer' && (
            <Field label="Tip de evenimente">
              <Select name="orgType" defaultValue="privat">
                {(Object.keys(EVENT_TYPE_LABEL) as EventType[]).map((t) => (
                  <option key={t} value={t}>{EVENT_TYPE_LABEL[t]}</option>
                ))}
              </Select>
            </Field>
          )}
        </div>
      )}
      {error && <p className="text-sm text-bad">{error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />} {claim ? 'Revendică profilul' : 'Creează contul'}
      </Button>
    </form>
  );
}
