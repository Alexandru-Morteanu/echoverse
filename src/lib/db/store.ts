import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import type {
  Appearance, Application, Artist, ArtistStat, ArtistVoice, Campaign, Event, Label, LabelRosterEntry, Message, Organizer, Profile, Song, Thread,
} from '@/lib/types';
import { buildSeedData } from './seed-data';
import { loadRadar } from './radar-loader';

/**
 * In-memory database used until Supabase is connected (PLAN.md §6).
 * Same tables/columns as the SQL schema, so queries.ts / actions can be swapped to Supabase
 * without changing their signatures. Data resets when the server restarts.
 */
export interface User { email: string; password_hash: string; profile_id: string }
export interface DB {
  users: User[];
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
  ai_cache: Map<string, { kind: string; output: unknown; model: string; created_at: string }>;
}

export const demoPassword = () => process.env.DEMO_PASSWORD || 'soundbridge-demo';
export const hashPassword = (pw: string) => createHash('sha256').update(`soundbridge:${pw}`).digest('hex');
export const newId = () => randomUUID();
export const now = () => new Date().toISOString();

function createDb(): DB {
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
    applications: [
      { id: 'app-seed-1', artist_id: 'artist-sonic-delta', event_id: 'event-valea-argintie-2027', campaign_id: null, message: 'Bună ziua! Am fi încântați să cântăm la Zilele Orașului. Avem recital de 60 de minute, rock pentru toate vârstele.', proposed_fee_eur: 7_000, status: 'pending', created_at: '2026-12-05T10:00:00.000Z' },
      { id: 'app-seed-2', artist_id: 'artist-frații-doina', event_id: 'event-valea-argintie-2027', campaign_id: null, message: 'Ne-ar plăcea să aducem folclor moldovenesc la Valea Argintie!', proposed_fee_eur: 1_200, status: 'shortlisted', created_at: '2026-12-06T10:00:00.000Z' },
      { id: 'app-seed-3', artist_id: 'artist-luna-vescan', event_id: null, campaign_id: 'camp-nord-vara', message: 'Am două piese pop-electronic gata de lansare.', proposed_fee_eur: null, status: 'pending', created_at: '2026-12-07T10:00:00.000Z' },
    ],
    threads: s.threads,
    messages: s.messages,
    artist_voice: s.voices,
    ai_cache: new Map(),
  };
  loadRadar(db);
  return db;
}

const g = globalThis as unknown as { __soundbridgeDb?: DB };
export const db: DB = (g.__soundbridgeDb ??= createDb());
