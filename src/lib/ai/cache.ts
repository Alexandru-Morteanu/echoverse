import 'server-only';
import { createHash } from 'node:crypto';
import { memoryDb, now } from '@/lib/db/store';
import { supabaseAdmin, supabaseEnabled } from '@/lib/supabase/admin';

/** AI output cache (PLAN.md §11 B2-3). key = kind + sha256(JSON input). Supabase table `ai_cache` when configured, memory otherwise. */
export function cacheKey(kind: string, input: unknown): string {
  return `${kind}:${createHash('sha256').update(JSON.stringify(input)).digest('hex')}`;
}

export async function cacheGet(key: string): Promise<unknown | undefined> {
  if (supabaseEnabled()) {
    const { data } = await supabaseAdmin().from('ai_cache').select('output').eq('key', key).maybeSingle();
    return data?.output ?? undefined;
  }
  return memoryDb().ai_cache.get(key)?.output;
}

export async function cacheSet(key: string, kind: string, output: unknown, model: string): Promise<void> {
  if (supabaseEnabled()) {
    await supabaseAdmin().from('ai_cache').upsert({ key, kind, output, model, created_at: now() }, { onConflict: 'key' });
    return;
  }
  memoryDb().ai_cache.set(key, { kind, output, model, created_at: now() });
}

/** Number of cached entries (for the warm-up report). */
export async function cacheCount(): Promise<number> {
  if (supabaseEnabled()) {
    const { count } = await supabaseAdmin().from('ai_cache').select('key', { count: 'exact', head: true });
    return count ?? 0;
  }
  return memoryDb().ai_cache.size;
}
