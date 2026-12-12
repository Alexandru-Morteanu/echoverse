export type Role = 'artist' | 'label' | 'organizer';

export type EventType = 'zilele_orasului' | 'corporate' | 'privat' | 'club' | 'festival';
export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  zilele_orasului: 'Zilele orașului',
  corporate: 'Eveniment corporate',
  privat: 'Eveniment privat',
  club: 'Club',
  festival: 'Festival',
};

export type ArtistSource = 'radar' | 'demo' | 'self'; // radar = built from public data; demo = seeded fictional; self = registered user
export type ClaimStatus = 'unclaimed' | 'claimed';
export type Tier = 1 | 2 | 3 | 4;
export type Trajectory = 'emergent' | 'in_crestere' | 'consacrat' | 'in_scadere';
export type ApplicationStatus = 'pending' | 'shortlisted' | 'negotiation' | 'accepted' | 'rejected';
export type OfferVerdict = 'sub_piata' | 'corect' | 'peste_piata';
export type ReplyIntent = 'accept' | 'counter' | 'decline';
export type VoiceTone = 'prietenos' | 'profesionist' | 'amuzant';

export interface Profile { id: string; role: Role; display_name: string; created_at: string; }

export interface Artist {
  id: string; profile_id: string | null; slug: string; stage_name: string; bio: string | null;
  genres: string[]; city: string | null; county: string | null; country: string; debut_year: number | null;
  source: ArtistSource; claim_status: ClaimStatus; links: Record<string, string>; created_at: string;
}
export interface Song { id: string; artist_id: string; title: string; release_date: string; streams: number; url: string | null; }
export interface ArtistStat {
  id: string; artist_id: string; recorded_at: string; monthly_listeners: number; total_streams: number;
  instagram_followers: number; tiktok_followers: number; youtube_subscribers: number; engagement_rate: number; // percent, e.g. 4.2
}
export interface Appearance {
  id: string; artist_id: string; event_name: string; event_type: EventType; city: string; county: string;
  lat: number; lng: number; date: string; source_url: string; source_name: string;
}
export interface Label {
  id: string; profile_id: string | null; slug: string; name: string; description: string | null;
  genres: string[]; target_tiers: Tier[]; city: string | null; website: string | null; is_real: boolean;
}
export interface LabelRosterEntry { id: string; label_id: string; artist_name: string; artist_id: string | null; }
export interface Organizer {
  id: string; profile_id: string | null; name: string; org_type: EventType; city: string; county: string; description: string | null;
}
export interface Event {
  id: string; organizer_id: string; title: string; description: string | null; event_type: EventType;
  date: string; city: string; county: string; address: string | null; lat: number; lng: number;
  genres: string[]; budget_total_eur: number; artists_needed: number; audience: string | null;
  requirements: string | null; application_deadline: string | null; status: 'open' | 'closed';
}
export interface Campaign {
  id: string; label_id: string; title: string; description: string | null; genres: string[];
  requirements: string | null; budget_min_eur: number | null; budget_max_eur: number | null;
  deadline: string | null; status: 'open' | 'closed';
}
export interface Application {
  id: string; artist_id: string; event_id: string | null; campaign_id: string | null;
  message: string | null; proposed_fee_eur: number | null; status: ApplicationStatus; created_at: string;
}
export interface Thread {
  id: string; artist_id: string; counterpart_profile_id: string; event_id: string | null; campaign_id: string | null;
  subject: string; created_at: string;
}
export interface Message {
  id: string; thread_id: string; sender_profile_id: string; body: string; offer_fee_eur: number | null;
  ai_assisted: boolean; created_at: string;
}
export interface ArtistVoice { artist_id: string; tone: VoiceTone; sample_messages: string[]; signature: string | null; updated_at: string; }

/* ---- Computed (not stored as rows; produced by src/lib/scoring) ---- */
export interface FeeRange { min_eur: number; max_eur: number; tier: Tier; is_estimate: true; }
export interface GrowthResult {
  score: number;                       // 0–100
  trajectory: Trajectory;
  components: { listeners: number; social: number; engagement: number; consistency: number; releases: number }; // each 0–100
  listeners_growth_pct: number;        // last snapshot vs previous
  data_gaps: string[];                 // Romanian, e.g. 'Lipsesc statistici pentru ultimele 3 luni'
}
export interface MatchResult {
  target_id: string;                   // artist id (booking/label discovery) or label id (label match)
  score: number;                       // 0–100
  components: Record<string, number>;  // each 0–1
  reasons: string[];                   // deterministic Romanian reasons (§8)
  ai_summary?: string;                 // optional one-line AI explanation
}
export interface OfferAnalysis {
  offer_fee_eur: number; range: FeeRange; verdict: OfferVerdict;
  suggested_counter_eur: number | null;
  comparables: { count: number; median_per_artist_eur: number | null };
  explanation: string;                 // AI (or fallback template), Romanian
}
export interface ArtistReport {
  summary: string; strengths: string[]; weaknesses: string[]; opportunities: string[];
  recommendations: string[]; data_gaps: string[];
}

/* ---- Server action result ---- */
export type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };
