import 'server-only';
import type {
  Appearance, Application, Artist, ArtistSource, ArtistStat, ArtistVoice, Campaign, Event, EventType, Label, LabelRosterEntry, Message, Organizer,
  Profile, Song, Thread,
} from '@/lib/types';
import { getSessionProfileId } from '@/lib/auth/session';
import { getDb } from './index';
import type { DB } from './store';

/* Read functions (PLAN.md §7.1). Backed by the in-memory store; signatures are the contract. */

const byDateAsc = <T extends { date: string }>(a: T, b: T) => a.date.localeCompare(b.date);
const hasAny = (a: string[], b: string[]) => a.some((x) => b.map((y) => y.toLowerCase()).includes(x.toLowerCase()));

export async function getCurrentProfile(): Promise<Profile | null> {
  const db = await getDb();
  const id = await getSessionProfileId();
  return id ? (db.profiles.find((p) => p.id === id) ?? null) : null;
}

export async function getMyArtist(): Promise<Artist | null> {
  const db = await getDb();
  const p = await getCurrentProfile();
  return p ? (db.artists.find((a) => a.profile_id === p.id) ?? null) : null;
}

export async function getMyLabel(): Promise<Label | null> {
  const db = await getDb();
  const p = await getCurrentProfile();
  return p ? (db.labels.find((l) => l.profile_id === p.id) ?? null) : null;
}

export async function getMyOrganizer(): Promise<Organizer | null> {
  const db = await getDb();
  const p = await getCurrentProfile();
  return p ? (db.organizers.find((o) => o.profile_id === p.id) ?? null) : null;
}

export async function getArtistBySlug(
  slug: string,
): Promise<{ artist: Artist; songs: Song[]; stats: ArtistStat[]; appearances: Appearance[] } | null> {
  const db = await getDb();
  const artist = db.artists.find((a) => a.slug === slug);
  if (!artist) return null;
  return {
    artist,
    songs: db.songs.filter((s) => s.artist_id === artist.id).sort((a, b) => b.release_date.localeCompare(a.release_date)),
    stats: db.artist_stats.filter((s) => s.artist_id === artist.id).sort((a, b) => a.recorded_at.localeCompare(b.recorded_at)),
    appearances: db.appearances.filter((a) => a.artist_id === artist.id).sort(byDateAsc).reverse(),
  };
}

/** Helper (not in the contract): full data for an artist by id. */
export async function getArtistBundleById(id: string) {
  const db = await getDb();
  const a = db.artists.find((x) => x.id === id);
  return a ? getArtistBySlug(a.slug) : null;
}

export async function listArtists(filters?: { genres?: string[]; county?: string; source?: ArtistSource; q?: string }): Promise<Artist[]> {
  const db = await getDb();
  return db.artists.filter((a) => {
    if (filters?.genres?.length && !hasAny(a.genres, filters.genres)) return false;
    if (filters?.county && a.county !== filters.county) return false;
    if (filters?.source && a.source !== filters.source) return false;
    if (filters?.q && !a.stage_name.toLowerCase().includes(filters.q.toLowerCase())) return false;
    return true;
  });
}

export async function listAppearances(artistId: string): Promise<Appearance[]> {
  const db = await getDb();
  return db.appearances.filter((a) => a.artist_id === artistId).sort(byDateAsc);
}

/** Helper: stats for an artist. */
export async function listStats(artistId: string): Promise<ArtistStat[]> {
  const db = await getDb();
  return db.artist_stats.filter((s) => s.artist_id === artistId).sort((a, b) => a.recorded_at.localeCompare(b.recorded_at));
}

export async function listLabels(): Promise<Label[]> {
  const db = await getDb();
  return [...db.labels];
}

export async function getLabelBySlug(slug: string): Promise<{ label: Label; roster: LabelRosterEntry[]; campaigns: Campaign[] } | null> {
  const db = await getDb();
  const label = db.labels.find((l) => l.slug === slug);
  if (!label) return null;
  return {
    label,
    roster: db.label_roster.filter((r) => r.label_id === label.id),
    campaigns: db.campaigns.filter((c) => c.label_id === label.id),
  };
}

export async function listCampaigns(filters?: { genres?: string[]; labelId?: string; status?: 'open' | 'closed' }): Promise<Campaign[]> {
  const db = await getDb();
  return db.campaigns.filter((c) => {
    if (filters?.genres?.length && !hasAny(c.genres, filters.genres)) return false;
    if (filters?.labelId && c.label_id !== filters.labelId) return false;
    if (filters?.status && c.status !== filters.status) return false;
    return true;
  });
}

export async function listEvents(filters?: {
  eventType?: EventType; county?: string; genres?: string[]; status?: 'open' | 'closed'; organizerId?: string;
}): Promise<Event[]> {
  const db = await getDb();
  return db.events
    .filter((e) => {
      if (filters?.eventType && e.event_type !== filters.eventType) return false;
      if (filters?.county && e.county !== filters.county) return false;
      if (filters?.genres?.length && !hasAny(e.genres, filters.genres)) return false;
      if (filters?.status && e.status !== filters.status) return false;
      if (filters?.organizerId && e.organizer_id !== filters.organizerId) return false;
      return true;
    })
    .sort(byDateAsc);
}

export async function getEvent(id: string): Promise<{ event: Event; organizer: Organizer } | null> {
  const db = await getDb();
  const event = db.events.find((e) => e.id === id);
  if (!event) return null;
  const organizer = db.organizers.find((o) => o.id === event.organizer_id)!;
  return { event, organizer };
}

export async function listMyApplications(): Promise<(Application & { event?: Event; campaign?: Campaign })[]> {
  const db = await getDb();
  const artist = await getMyArtist();
  if (!artist) return [];
  return db.applications
    .filter((a) => a.artist_id === artist.id)
    .map((a) => ({
      ...a,
      event: db.events.find((e) => e.id === a.event_id),
      campaign: db.campaigns.find((c) => c.id === a.campaign_id),
    }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function listApplicationsReceived(): Promise<(Application & { artist: Artist; event?: Event; campaign?: Campaign })[]> {
  const db = await getDb();
  const [label, organizer] = await Promise.all([getMyLabel(), getMyOrganizer()]);
  const eventIds = organizer ? db.events.filter((e) => e.organizer_id === organizer.id).map((e) => e.id) : [];
  const campaignIds = label ? db.campaigns.filter((c) => c.label_id === label.id).map((c) => c.id) : [];
  return db.applications
    .filter((a) => (a.event_id && eventIds.includes(a.event_id)) || (a.campaign_id && campaignIds.includes(a.campaign_id)))
    .map((a) => ({
      ...a,
      artist: db.artists.find((x) => x.id === a.artist_id)!,
      event: db.events.find((e) => e.id === a.event_id),
      campaign: db.campaigns.find((c) => c.id === a.campaign_id),
    }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

function canSeeThread(db: DB, profileId: string, t: Thread): boolean {
  if (t.counterpart_profile_id === profileId) return true;
  const artist = db.artists.find((a) => a.id === t.artist_id);
  return !!artist && artist.profile_id === profileId;
}

export async function listMyThreads(): Promise<(Thread & { last_message: Message | null; counterpart_name: string; artist_name: string })[]> {
  const db = await getDb();
  const p = await getCurrentProfile();
  if (!p) return [];
  return db.threads
    .filter((t) => canSeeThread(db, p.id, t))
    .map((t) => {
      const msgs = db.messages.filter((m) => m.thread_id === t.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
      return {
        ...t,
        last_message: msgs[msgs.length - 1] ?? null,
        counterpart_name: db.profiles.find((x) => x.id === t.counterpart_profile_id)?.display_name ?? '—',
        artist_name: db.artists.find((a) => a.id === t.artist_id)?.stage_name ?? '—',
      };
    })
    .sort((a, b) => (b.last_message?.created_at ?? b.created_at).localeCompare(a.last_message?.created_at ?? a.created_at));
}

export async function getThread(
  id: string,
): Promise<{ thread: Thread; messages: Message[]; event: Event | null; campaign: Campaign | null; artist: Artist } | null> {
  const db = await getDb();
  const p = await getCurrentProfile();
  const thread = db.threads.find((t) => t.id === id);
  if (!p || !thread || !canSeeThread(db, p.id, thread)) return null;
  return {
    thread,
    messages: db.messages.filter((m) => m.thread_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at)),
    event: db.events.find((e) => e.id === thread.event_id) ?? null,
    campaign: db.campaigns.find((c) => c.id === thread.campaign_id) ?? null,
    artist: db.artists.find((a) => a.id === thread.artist_id)!,
  };
}

export async function getArtistVoice(artistId: string): Promise<ArtistVoice | null> {
  const db = await getDb();
  return db.artist_voice.find((v) => v.artist_id === artistId) ?? null;
}

/** Helper: display name of a profile. */
export async function getProfileName(profileId: string): Promise<string> {
  const db = await getDb();
  return db.profiles.find((p) => p.id === profileId)?.display_name ?? '—';
}
