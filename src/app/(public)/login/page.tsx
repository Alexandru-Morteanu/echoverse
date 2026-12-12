import Link from 'next/link';
import type { Metadata } from 'next';
import { Card } from '@/components/ui';
import { DemoLoginButtons } from '@/components/shared/demo-login';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Autentificare' };

export default function LoginPage() {
  return (
    <div className="glow px-4 py-12 sm:py-20">
      <div className="mx-auto max-w-md">
        <h1 className="text-center font-display text-3xl font-bold">Bine ai revenit</h1>
        <p className="mt-2 text-center text-sm text-muted">Intră în contul tău SoundBridge</p>
        <Card className="mt-8 p-6">
          <LoginForm />
          <div className="my-6 flex items-center gap-3 text-xs text-subtle">
            <div className="h-px flex-1 bg-line" /> sau intră direct în demo <div className="h-px flex-1 bg-line" />
          </div>
          <DemoLoginButtons />
        </Card>
        <p className="mt-6 text-center text-sm text-muted">
          Nu ai cont? <Link href="/register" className="font-medium text-accent-soft hover:underline">Creează unul</Link>
        </p>
      </div>
    </div>
  );
}
