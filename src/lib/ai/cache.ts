import 'server-only';
import { createHash } from 'node:crypto';
import { db, now } from '@/lib/db/store';

/** AI output cache (PLAN.md §11 B2-3). key = kind + sha256(JSON input). In-memory until Supabase `ai_cache` is wired. */
export function cacheKey(kind: string, input: unknown): string {
  return `${kind}:${createHash('sha256').update(JSON.stringify(input)).digest('hex')}`;
}

export async function cacheGet(key: string): Promise<unknown | undefined> {
  return db.ai_cache.get(key)?.output;
}

export async function cacheSet(key: string, kind: string, output: unknown, model: string): Promise<void> {
  db.ai_cache.set(key, { kind, output, model, created_at: now() });
}
