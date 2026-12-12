'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import { signIn } from '@/lib/actions/auth';
import { Button, Field, Input } from '@/components/ui';

export function LoginForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const submit = (fd: FormData) => {
    setError(null);
    start(async () => {
      const r = await signIn({ email: String(fd.get('email')), password: String(fd.get('password')) });
      if (r.ok && r.data) {
        const next = new URLSearchParams(window.location.search).get('next');
        router.push(next && next.startsWith('/') && !next.startsWith('//') ? next : r.data.redirectTo);
        router.refresh();
      } else setError(r.ok ? 'Eroare' : r.error);
    });
  };

  return (
    <form action={submit} className="space-y-4">
      <Field label="Email">
        <Input name="email" type="email" required autoComplete="email" placeholder="nume@exemplu.ro" />
      </Field>
      <Field label="Parolă">
        <Input name="password" type="password" required autoComplete="current-password" />
      </Field>
      {error && <p className="text-sm text-bad">{error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />} Intră în cont
      </Button>
    </form>
  );
}
