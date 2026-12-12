import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import type {
  Appearance, Application, Artist, ArtistStat, ArtistVoice, Campaign, Event, Label, LabelRosterEntry, Message, Organizer, Profile, Song, Thread,
} from '@/lib/types';
import { buildSeedData } from './seed-data';
import { loadRadar } from './radar-loader';

/**
 * In-memory database, used when Supabase is not configured (no env keys).
 * Same tables/columns as supabase/migrations/0001_schema.sql. Resets on server restart.
 */
export interface User { email: string; password_hash: string; profile_id: string }
export interface DB {
  users: User[]; // memory mode only (Supabase Auth replaces it)
  profiles: Profile[];
  artists: Artist[];
  songs: Song[];
  artist_stats: ArtistStat[];
  appearances: Appearance[];
  labels: Label[];
  label_roster: LabelRosterEntry[];
  organizers: Organizer[];
  events: Event[];
  campaigns: Campaign[];
  applications: Application[];
  threads: Thread[];
  messages: Message[];
  artist_voice: ArtistVoice[];
  ai_cache: Map<string, { kind: string; output: unknown; model: string; created_at: string }>; // memory mode only
}
export type TableName = Exclude<keyof DB, 'users' | 'ai_cache'>;
export const TABLES: TableName[] = [
  'profiles', 'artists', 'songs', 'artist_stats', 'appearances', 'labels', 'label_roster', 'organizers', 'events',
  'campaigns', 'applications', 'threads', 'messages', 'artist_voice',
];

export const demoPassword = () => process.env.DEMO_PASSWORD || 'soundbridge-demo';
export const hashPassword = (pw: string) => createHash('sha256').update(`soundbridge:${pw}`).digest('hex');
export const newId = () => randomUUID();
export const now = () => new Date().toISOString();

function createMemoryDb(): DB {
  const s = buildSeedData();
  const db: DB = {
    users: s.users.map((u) => ({ ...u, password_hash: hashPassword(demoPassword()) })),
    profiles: s.profiles,
    artists: s.artists,
    songs: s.songs,
    artist_stats: s.stats,
    appearances: s.appearances,
    labels: s.labels,
    label_roster: [],
    organizers: s.organizers,
    events: s.events,
    campaigns: s.campaigns,
    applications: s.applications,
    threads: s.threads,
    messages: s.messages,
    artist_voice: s.voices,
    ai_cache: new Map(),
  };
  loadRadar(db);
  return db;
}

const g = globalThis as unknown as { __soundbridgeDb?: DB };
export function memoryDb(): DB {
  return (g.__soundbridgeDb ??= createMemoryDb());
}
