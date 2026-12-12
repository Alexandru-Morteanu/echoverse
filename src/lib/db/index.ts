import 'server-only';
import { cache } from 'react';
import { revalidateTag, unstable_cache, updateTag } from 'next/cache';
import { supabaseAdmin, supabaseEnabled } from '@/lib/supabase/admin';
import { memoryDb, TABLES, type DB, type TableName } from './store';

/**
 * Data access entry point.
 * - Supabase configured (NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY): loads all tables from Postgres
 *   into the Next data cache (tag 'db', shared by every server instance), so most requests skip Supabase.
 *   Every write through the helpers below expires the tag, so the next read sees it. Writes that bypass the app
 *   (npm run seed, Table Editor) show up within REVALIDATE_SECONDS. The dataset is small (hundreds of rows).
 * - Otherwise: the in-memory store.
 * Writes go through insertRow / updateRows / upsertRow so both modes stay in sync.
 *
 * Usage: `const db = await getDb();` then read arrays (db.artists, db.events…); write with the helpers below,
 * never with db.x.push() (that would only change the local copy in Supabase mode).
 */
const DB_TAG = 'db';
const REVALIDATE_SECONDS = 60;

type Tables = Record<TableName, unknown[]>;

async function loadTables(): Promise<Tables> {
  const sb = supabaseAdmin();
  const results = await Promise.all(TABLES.map((t) => sb.from(t).select('*').limit(5000)));
  const tables = {} as Tables;
  results.forEach((r, i) => {
    if (r.error) throw new Error(`Supabase: cannot read "${TABLES[i]}": ${r.error.message}`);
    tables[TABLES[i]!] = (r.data ?? []).map(normalize);
  });
  return tables;
}

const cachedTables = unstable_cache(loadTables, ['soundbridge-db'], { tags: [DB_TAG], revalidate: REVALIDATE_SECONDS });

export const getDb = cache(async (): Promise<DB> => {
  if (!supabaseEnabled()) return memoryDb();
  // Own copy per request: the write helpers mutate it, and that must never touch the shared cached value.
  return { ...structuredClone(await cachedTables()), users: [], ai_cache: new Map() } as unknown as DB;
});

/** Expire the shared data cache after a write. updateTag (read-your-own-writes) only works in Server Actions. */
function invalidate() {
  try {
    updateTag(DB_TAG);
  } catch {
    revalidateTag(DB_TAG, { expire: 0 });
  }
}

/** Postgres numeric can arrive as string; keep the TS types honest. */
function normalize(row: Record<string, unknown>) {
  if (typeof row.engagement_rate === 'string') row.engagement_rate = Number(row.engagement_rate);
  return row;
}

type Row<T extends TableName> = DB[T][number];
const matches = <T extends object>(row: T, where: Partial<T>) => Object.entries(where).every(([k, v]) => (row as Record<string, unknown>)[k] === v);

export async function insertRow<T extends TableName>(table: T, row: Row<T>): Promise<void> {
  if (supabaseEnabled()) {
    const { error } = await supabaseAdmin().from(table).insert(row as never);
    if (error) throw new Error(`Supabase insert ${table}: ${error.message}`);
    invalidate();
  }
  ((await getDb())[table] as Row<T>[]).push(row);
}

export async function updateRows<T extends TableName>(table: T, where: Partial<Row<T>>, patch: Partial<Row<T>>): Promise<void> {
  if (supabaseEnabled()) {
    let q = supabaseAdmin().from(table).update(patch as never);
    for (const [k, v] of Object.entries(where)) q = q.eq(k, v as string);
    const { error } = await q;
    if (error) throw new Error(`Supabase update ${table}: ${error.message}`);
    invalidate();
  }
  for (const r of (await getDb())[table] as Row<T>[]) if (matches(r, where)) Object.assign(r, patch);
}

export async function upsertRow<T extends TableName>(table: T, row: Row<T>, key: keyof Row<T> & string): Promise<void> {
  if (supabaseEnabled()) {
    const { error } = await supabaseAdmin().from(table).upsert(row as never, { onConflict: key });
    if (error) throw new Error(`Supabase upsert ${table}: ${error.message}`);
    invalidate();
  }
  const rows = (await getDb())[table] as Row<T>[];
  const i = rows.findIndex((r) => r[key] === row[key]);
  if (i >= 0) rows[i] = row;
  else rows.push(row);
}
