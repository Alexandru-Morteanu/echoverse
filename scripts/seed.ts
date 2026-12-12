/**
 * Idempotent Supabase seed (PLAN.md §6.3 / §11 B1-4).
 *
 *   npm run seed                 # create missing auth users, upsert all seed rows (refreshes seed rows to canonical values)
 *   npm run seed -- --missing-only   # only insert seed rows that do not exist yet (never updates existing rows)
 *   npm run seed -- --reset-demo     # full seed, then delete threads/messages/applications/events/campaigns
 *                                    # that demo runs added to seed accounts (clean slate before a presentation)
 *
 * - Every seed row has a deterministic UUID (sid() in src/lib/db/ids.ts), so re-running upserts the same rows.
 * - Rows created by users (random UUIDs) are never touched or deleted.
 * - Artists that a user has claimed are never overwritten (same rule as RADAR's import, §11 R6).
 * - Requires NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (read from .env.local if present).
 */
import { randomBytes } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { buildSeedData, DEMO_EMAILS } from '../src/lib/db/seed-data';
import { loadRadar } from '../src/lib/db/radar-loader';
import type { DB, TableName } from '../src/lib/db/store';

const BATCH = 500;
const MISSING_ONLY = process.argv.includes('--missing-only');
const RESET_DEMO = process.argv.includes('--reset-demo');
if (MISSING_ONLY && RESET_DEMO) {
  console.error('[seed] ERROR: --missing-only and --reset-demo cannot be combined.');
  process.exit(1);
}

function loadEnv() {
  for (const file of ['.env.local', '.env']) {
    try {
      process.loadEnvFile?.(file);
    } catch {
      // file missing or loadEnvFile unavailable (Node < 20.12): rely on the real environment
    }
  }
}

function fail(msg: string): never {
  console.error(`\n[seed] ERROR: ${msg}`);
  process.exit(1);
}

const demoPassword = () => process.env.DEMO_PASSWORD || 'soundbridge-demo';

type Row = Record<string, unknown> & { id?: string };

function chunks<T>(arr: T[], size = BATCH): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function fetchExisting(sb: SupabaseClient, table: string, column: string, values: string[], select: string): Promise<Row[]> {
  const rows: Row[] = [];
  for (const part of chunks(values, 200)) {
    const { data, error } = await sb.from(table).select(select).in(column, part);
    if (error) fail(`reading ${table}: ${error.message}`);
    rows.push(...((data ?? []) as unknown as Row[]));
  }
  return rows;
}

async function upsert(sb: SupabaseClient, table: TableName, rows: Row[], onConflict = 'id') {
  for (const part of chunks(rows)) {
    const { error } = await sb.from(table).upsert(part, { onConflict, ignoreDuplicates: MISSING_ONLY });
    if (error) fail(`upserting ${table}: ${error.message}${error.details ? ` (${error.details})` : ''}`);
  }
  console.log(`[seed] ${table.padEnd(14)} ${String(rows.length).padStart(5)} rows`);
}

async function ensureAuthUsers(sb: SupabaseClient, profiles: { id: string; display_name: string }[], users: { email: string; profile_id: string }[]) {
  let created = 0;
  for (const p of profiles) {
    const { data, error } = await sb.auth.admin.getUserById(p.id);
    if (data?.user) continue;
    // getUserById answers "User not found" (404) for a missing id; anything else is a real error.
    if (error && error.status !== 404 && !/not found/i.test(error.message)) fail(`reading auth user ${p.id}: ${error.message}`);

    const demo = users.find((u) => u.profile_id === p.id);
    const email = demo?.email ?? `profile-${p.id.slice(0, 8)}@no-login.soundbridge.invalid`;
    const password = demo ? demoPassword() : randomBytes(24).toString('base64url');
    const res = await sb.auth.admin.createUser({ id: p.id, email, password, email_confirm: true, user_metadata: { display_name: p.display_name } });
    if (res.error) fail(`creating auth user ${email} (${p.id}): ${res.error.message}. If this email already exists with another id, delete that user in Supabase Auth and re-run.`);
    created++;
  }
  console.log(`[seed] auth users     ${String(created).padStart(5)} created, ${profiles.length - created} already existed`);
}

/**
 * --reset-demo: delete rows that demo runs added on top of the seed, so the demo starts clean again.
 * Deleted: non-seed rows tied to a seed entity (a seed artist, seed organizer, seed label or seed profile), including
 * conversations a registered user started with a seed artist. Rows of registered users that never touch seed data are
 * left alone. Seed rows themselves are restored by the upserts above.
 */
async function resetDemo(sb: SupabaseClient, data: DB) {
  const seedIds = (rows: { id: string }[]) => new Set(rows.map((r) => r.id));
  const artistIds = data.artists.map((a) => a.id);
  const seedProfiles = data.profiles.map((p) => p.id);
  const keep = { threads: seedIds(data.threads), messages: seedIds(data.messages), applications: seedIds(data.applications), events: seedIds(data.events), campaigns: seedIds(data.campaigns) };

  const ids = async (table: string, column: string, values: string[]) =>
    (await fetchExisting(sb, table, column, values, 'id')).map((r) => r.id as string);
  const extra = (found: string[], seed: Set<string>) => [...new Set(found)].filter((id) => !seed.has(id));

  const events = extra(await ids('events', 'organizer_id', data.organizers.map((o) => o.id)), keep.events);
  const campaigns = extra(await ids('campaigns', 'label_id', data.labels.map((l) => l.id)), keep.campaigns);
  const threads = extra([...(await ids('threads', 'artist_id', artistIds)), ...(await ids('threads', 'counterpart_profile_id', seedProfiles))], keep.threads);
  const allThreads = [...threads, ...keep.threads];
  const messages = extra(await ids('messages', 'thread_id', allThreads), keep.messages);
  const applications = extra([
    ...(await ids('applications', 'artist_id', artistIds)),
    ...(events.length ? await ids('applications', 'event_id', events) : []),
    ...(campaigns.length ? await ids('applications', 'campaign_id', campaigns) : []),
  ], keep.applications);
  // threads pointing at demo-created events/campaigns must go before those rows
  const linkedThreads = extra([
    ...(events.length ? await ids('threads', 'event_id', events) : []),
    ...(campaigns.length ? await ids('threads', 'campaign_id', campaigns) : []),
  ], keep.threads).filter((id) => !threads.includes(id));
  const linkedMessages = linkedThreads.length ? await ids('messages', 'thread_id', linkedThreads) : [];

  const del = async (table: string, rows: string[]) => {
    for (const part of chunks(rows, 200)) {
      const { error } = await sb.from(table).delete().in('id', part);
      if (error) fail(`resetting ${table}: ${error.message}`);
    }
    console.log(`[seed] reset ${table.padEnd(13)} ${String(rows.length).padStart(4)} demo-created rows deleted`);
  };
  await del('messages', [...messages, ...linkedMessages]);
  await del('threads', [...threads, ...linkedThreads]);
  await del('applications', applications);
  await del('events', events);
  await del('campaigns', campaigns);
}

async function main() {
  loadEnv();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const missing = [!url && 'NEXT_PUBLIC_SUPABASE_URL', !key && 'SUPABASE_SERVICE_ROLE_KEY'].filter(Boolean);
  if (missing.length) fail(`missing ${missing.join(' and ')}. Set them in .env.local (see .env.example) and re-run.`);

  const sb = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
  const s = buildSeedData();

  // Same shape loadRadar() expects; only the arrays it touches matter.
  const data = {
    profiles: s.profiles, artists: s.artists, songs: s.songs, artist_stats: s.stats, appearances: s.appearances,
    labels: s.labels, label_roster: [], organizers: s.organizers, events: s.events, campaigns: s.campaigns,
    applications: s.applications, threads: s.threads, messages: s.messages, artist_voice: s.voices,
  } as unknown as DB;
  loadRadar(data);

  console.log(`[seed] target ${url}${MISSING_ONLY ? ' (missing-only)' : ''}`);
  if (!s.users.every((u) => Object.values(DEMO_EMAILS).includes(u.email as never))) fail('seed users do not match DEMO_EMAILS');

  await ensureAuthUsers(sb, s.profiles, s.users);
  await upsert(sb, 'profiles', s.profiles as unknown as Row[]);

  // Artists: skip rows whose slug belongs to another (user-created) artist, and never overwrite claimed artists.
  const existing = [
    ...(await fetchExisting(sb, 'artists', 'id', data.artists.map((a) => a.id), 'id, slug, claim_status, profile_id')),
    ...(await fetchExisting(sb, 'artists', 'slug', data.artists.map((a) => a.slug), 'id, slug, claim_status, profile_id')),
  ];
  // absent: slug already used by another artist row -> this seed artist will not exist, drop rows pointing at it.
  // frozen: claimed by a user -> the row exists but neither it nor its profile data (songs, stats, ...) is rewritten.
  const absent = new Set<string>();
  const frozen = new Set<string>();
  for (const a of data.artists) {
    const self = existing.find((e) => e.id === a.id);
    if (existing.some((e) => e.slug === a.slug && e.id !== a.id)) absent.add(a.id);
    else if (self?.claim_status === 'claimed' && self.profile_id !== a.profile_id) frozen.add(a.id);
  }
  const skipped = data.artists.filter((a) => absent.has(a.id) || frozen.has(a.id));
  if (skipped.length) console.warn(`[seed] not touching ${skipped.length} artist(s): ${skipped.map((a) => `${a.slug} (${absent.has(a.id) ? 'slug taken' : 'claimed'})`).join(', ')}`);
  await upsert(sb, 'artists', data.artists.filter((a) => !absent.has(a.id) && !frozen.has(a.id)) as unknown as Row[]);

  const ok = (artistId: string | null) => !artistId || !absent.has(artistId);
  const writable = (artistId: string) => ok(artistId) && !frozen.has(artistId);

  await upsert(sb, 'songs', data.songs.filter((r) => writable(r.artist_id)) as unknown as Row[]);
  await upsert(sb, 'artist_stats', data.artist_stats.filter((r) => writable(r.artist_id)) as unknown as Row[]);
  await upsert(sb, 'appearances', data.appearances.filter((r) => writable(r.artist_id)) as unknown as Row[]);
  await upsert(sb, 'labels', data.labels as unknown as Row[]);
  await upsert(sb, 'label_roster', data.label_roster.map((r) => (ok(r.artist_id) ? r : { ...r, artist_id: null })) as unknown as Row[]);
  // Stale RADAR roster rows (roster file shrank) are removed; label_roster is never user-written.
  const rosterLabels = [...new Set(data.label_roster.map((r) => r.label_id))];
  if (rosterLabels.length && !MISSING_ONLY) {
    const keep = data.label_roster.map((r) => r.id);
    const { error } = await sb.from('label_roster').delete().in('label_id', rosterLabels).not('id', 'in', `(${keep.join(',')})`);
    if (error) fail(`cleaning label_roster: ${error.message}`);
  }
  await upsert(sb, 'organizers', data.organizers as unknown as Row[]);
  await upsert(sb, 'events', data.events as unknown as Row[]);
  await upsert(sb, 'campaigns', data.campaigns as unknown as Row[]);
  await upsert(sb, 'applications', data.applications.filter((r) => ok(r.artist_id)) as unknown as Row[]);
  await upsert(sb, 'threads', data.threads.filter((r) => ok(r.artist_id)) as unknown as Row[]);
  const threadIds = new Set(data.threads.filter((r) => ok(r.artist_id)).map((t) => t.id));
  await upsert(sb, 'messages', data.messages.filter((m) => threadIds.has(m.thread_id)) as unknown as Row[]);
  await upsert(sb, 'artist_voice', data.artist_voice.filter((r) => writable(r.artist_id)) as unknown as Row[], 'artist_id');

  if (RESET_DEMO) await resetDemo(sb, data);

  console.log(`[seed] done. Demo logins: ${Object.values(DEMO_EMAILS).join(', ')} (password from DEMO_PASSWORD, default 'soundbridge-demo').`);
}

main().catch((e: unknown) => fail(e instanceof Error ? e.stack ?? e.message : String(e)));
