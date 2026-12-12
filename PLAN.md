# EchoVerse — build plan (HACKSTAGE 2026)

> **EchoVerse + Impresar.** A web platform that connects **artists**, **record labels** and **event organizers** in Romania, with an AI agent inside the artist account that analyses offers and writes replies in the artist's own voice.
>
> **This file is the single source of truth.** Every teammate pastes it into Claude Code. When something here conflicts with an idea someone has mid-build, this file wins until the team agrees to change it (and then this file is updated first).

---

## 0. How to use this file with Claude Code

1. Put this file in the repo root as `PLAN.md` (Backend 1 does this in Phase 0).
2. Each teammate starts Claude Code in the repo and sends:

   > Read `PLAN.md` fully. I am **<ROLE>** (one of: B1, B2, UI, RADAR). Work only on the tasks assigned to my role in §11, in order, respecting file ownership in §10 and the contracts in §5–§7. Before each task, tell me which files you will touch. Never edit files owned by another role; if you need a change there, write the request in `CHANGE_REQUESTS.md` and stop. After each task, run `npm run build` and `npm run lint`, then commit on my branch.

3. Contracts (§5 types, §6 database, §7 function signatures) are **frozen at the end of Phase 0**. Changing them requires telling the whole team and updating this file.

### Team
| Code | Person | Owns |
|---|---|---|
| **B1** | Backend 1 | Repo, Supabase (schema, auth, RLS, seed), data-access layer, non-AI server actions, deploy |
| **B2** | Backend 2 | All AI (OpenAI), scoring and matching algorithms, negotiation, inbox logic |
| **UI** | Frontend | Design system, layouts, every screen except the public artist profile, mobile responsiveness |
| **RADAR** | Data | Real Romanian data (artists + public appearances), geo table, import script, public artist profile page + "claim profile" flow |

---

## 1. Context

### 1.1 Hackathon facts (from hackstage.ai and the Official Rules)
- **Build window:** Sat 12 Dec 2026 10:00 → Sun 13 Dec 2026 10:00. Team has **~12 hours of real work** (flexible).
- **Submission (Art. 5.5):** a link to the prototype / repository / presentation / demo video **before Sun 13 Dec 2026, 10:00**. Late = not judged. If the repo is private, give read access to the jury and the organizer.
- **Demo (Art. 5.6):** max **4 minutes** live + max 3 minutes of jury questions.
- **Judging (Art. 6.2):** Impact 30%, Functionality 25% (*"how well the prototype works, shown in the live demo"*), Originality 20%, Applicability in industry 15%, Presentation 10%.
- **Format:** no platform is required. A **responsive web app** that works in a phone browser is the plan (judges can open it via QR).
- **AI:** the site says using AI is required. Art. 5.2: the team must list the AI tools used and which parts were AI-generated/assisted, plus the open-source libraries used → `AI_DISCLOSURE.md` (§12).
- **Data (Art. 9.5):** do not feed real people's personal data into AI tools without a legal basis; test data should be fictitious. **Art. 9.2:** no AI-generated voice/likeness of real people (Global Records artists are the only exception, and we don't need it).
- All code is written during the event. Open-source libraries are allowed.

### 1.2 Jury (why some choices below exist)
Bible Chat founders (CEO + CTO of a large AI consumer app), Global Records (label), Beach, Please! (festival), WBT, Google (AI advisor), The Motans (artist/investor), others. Mostly non-technical; a few will ask *"how is this different from ChatGPT / Chartmetric / Gigmit?"*.

### 1.3 Positioning (the differentiator to keep visible in the product)
- Competitors exist (Gigmit for booking, Viberate/Chartmetric for stats). EchoVerse is **built for the Romanian market**: *zilele orașului* (town days), corporate events, private events (weddings etc.), clubs and festivals.
- **Real Romanian data from day one:** the Radar builds artist profiles from public festival/event line-ups, so the platform is not empty. Artists **claim** their profile.
- **An agent, not just a dashboard:** for the artist, AI analyses every offer against market data and drafts the reply; the artist approves. Accepted offers become contracts that feed the artist's earnings.

---

## 2. Scope

### 2.1 MUST (the demo depends on these)
| Area | Must have |
|---|---|
| Auth | Register with role (artist / label / organizer), login, logout. **One-click demo login** buttons for the three demo accounts. Role-based routing. |
| Artist | Dashboard with demo stats + charts, **Growth Score**, **AI report**, label matches, discover events (list + map), apply to events and campaigns, **inbox with negotiation analysis and drafted replies**, **earnings from contracts**, edit profile. |
| Label | Dashboard, **artist discovery** with filters and match score, campaigns (list + create), applications received (shortlist / accept / reject), message an artist. |
| Organizer | Dashboard, events (list + create), **Booking Match** for an event (top 5 artists with score + reasons), **AI-drafted offer request** sent to the artist's inbox, applications received. |
| Radar | 30–50 **real Romanian artists** with **real public appearances** (event, city, date, source URL) imported; public artist profile page with appearances map; **"Revendică profilul"** (claim) flow. |
| Cross-cutting | Responsive on a 375 px phone. All UI text in English (decided Dec 2026); Romanian proper names keep their diacritics (ș, ț with comma). Demo data clearly marked. AI works with a cache/fallback when OpenAI is slow or down. |

### 2.2 SHOULD (only after Checkpoint 2 passes, §11)
AI career assistant chat · notifications · calendar view · trend radar · revenue estimator · comparison charts · advanced filters · email notifications.

### 2.3 OUT (vision slide only)
Real Spotify/TikTok/Instagram integrations · SICAP price data · contracts and payments · native mobile app · real-time chat.

### 2.4 Data policy (decided)
| Entity | Real or fictional | What we store |
|---|---|---|
| **Protagonist artist + other demo artists** | **Fictional** | Full profile, songs, monthly stats, voice profile. Badge "Demo data". |
| **Radar artists** | **Real Romanian artists** | Only public professional info: stage name, genres, **public appearances** with source URL. **No stats, no Growth Score, no personal contacts, no photos.** Badge "Profil nerevendicat · date publice". |
| **Global Records** | **Real label** | Read-only label profile (no login), genres, roster as **artist names only** (link to a radar profile if one exists). **No performance numbers, no negative labels.** |
| **Other labels, all organizers, all events, campaigns, offers** | **Fictional** | Full data. Badge "Demo data". |
| **Users who register during the demo** (`source='self'`) | Whatever they enter | No stats until added; tier from appearances (§8.1). |
| **Fees / prices** | **Estimates** | Tier-based ranges (§8.1), always labelled "estimate". Never shown as what a real artist was actually paid. |

Avatars: generated initials/gradients only. **Do not scrape or display photos of real people.**

---

### 2.5 Demo storyline (the build must make this flow work end-to-end)
The pitch is prepared later, but every MUST feature serves this flow:
1. **Organizer** (demo: *Primăria Orașului Valea Argintie*, town days, August, family audience) opens its event → **Booking Match** shows 5 artists (mix of radar and demo) with score, reasons, appearances on the map and an estimated fee range.
2. Organizer clicks **"Request offer"** on the protagonist → AI drafts the offer request → organizer sends it (with an offered fee).
   *Use an offer below the range for the demo, e.g. **1.200 €**: Mara is tier 2, so the `zilele_orasului` range is 1.500–5.000 €, the verdict is `sub_piata` and the suggested counter is 3.300 € (§8.1, §8.5).*
3. **Artist** (protagonist, fictional) opens the inbox → sees the **negotiation analysis** (offer vs. estimated range and similar events on the platform) → picks *counter-offer* → AI drafts the reply → artist edits/approves → sends.
4. Artist opens **Growth Score + AI report**, then **label matches**.
5. **Label** (demo: *Nord Records*, fictional) finds the protagonist in **artist discovery** with a match score; Global Records appears as a real label profile in the list of labels.
6. A **radar profile** of a real artist shows real appearances on the map and the **"Revendică profilul"** button.

---

## 3. Stack (decided — do not change)

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript**, `src/` dir | One project for UI + server. No separate Python service. |
| Styling | **Tailwind CSS + shadcn/ui** | Dark theme (charcoal background, violet accent). |
| Charts | **Recharts** | |
| Map | **Leaflet + react-leaflet + OpenStreetMap tiles** | Load the map component with `next/dynamic` and `ssr: false`. |
| DB / Auth | **Supabase** (Postgres, Auth, RLS) via **`@supabase/ssr`** | Nobody on the team has used Supabase before: follow the official Next.js + `@supabase/ssr` guide. |
| AI | **OpenAI API**, server-side only, official `openai` npm package, **structured JSON outputs validated with `zod`** | Model name from env (`OPENAI_MODEL`); pick a current fast, cheap model. |
| Validation | `zod` | Forms and AI outputs. |
| Scripts | TypeScript run with `tsx` | Seed, radar extraction/import, AI cache warm-up. |
| Tests | `vitest` | Scoring/matching functions (pure). |
| Deploy | **Vercel** (+ Supabase Cloud) | Preview deploys per branch, production from `main`. |
| Package manager | `npm` | |

### 3.1 Environment variables (`.env.local`, mirrored in Vercel; commit only `.env.example`)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # server + scripts only, never in client code
OPENAI_API_KEY=                   # server only
OPENAI_MODEL=                     # e.g. a current small/fast model
AI_CACHE_MODE=prefer_live         # prefer_live | cache_only  (cache_only for the demo if Wi-Fi is bad)
DEMO_PASSWORD=                    # shared password of the 3 demo accounts
```

### 3.2 Demo accounts (created by the seed script)
| Role | Email | Linked entity |
|---|---|---|
| artist | `artist@demo.soundbridge.ro` | protagonist artist **"Mara Ilie"** (fictional) |
| label | `label@demo.soundbridge.ro` | **"Nord Records"** (fictional) |
| organizer | `organizer@demo.soundbridge.ro` | **"Primăria Orașului Valea Argintie"** (fictional) |

All other seeded labels/organizers/artists have `profile_id = null` (no login).

---

## 4. Repository layout and conventions

```
src/
  app/
    (public)/page.tsx                 landing
    (public)/login/page.tsx
    (public)/register/page.tsx
    (app)/layout.tsx                  authenticated shell (sidebar / bottom nav on mobile)
    (app)/artist/...                  artist pages (§9)
    (app)/label/...                   label pages
    (app)/organizer/...               organizer pages
    (app)/inbox/page.tsx              shared inbox (all roles)
    (app)/inbox/[threadId]/page.tsx
    artists/[slug]/page.tsx           public artist profile (RADAR owns)
    labels/[slug]/page.tsx            public label profile
    events/[id]/page.tsx              public event page
    api/ai/...                        AI route handlers (B2), only if a client component needs fetch
  components/
    ui/                               shadcn primitives (UI)
    shared/                           cross-page components (UI)
    map/                              map components (UI; RADAR may add AppearancesMap)
  lib/
    types.ts                          shared types (B1 owns, frozen after Phase 0)
    supabase/                         clients: server.ts, browser.ts, admin.ts (B1)
    db/queries.ts                     read functions (B1)
    actions/                          server actions: auth.ts, artist.ts, label.ts, organizer.ts, inbox.ts, claim.ts
    scoring/                          fees.ts, growth.ts, match.ts, negotiation.ts (B2) + *.test.ts
    ai/                               client.ts, cache.ts, schemas.ts, prompts/, report.ts, explain.ts, offer.ts, reply.ts (B2)
    format.ts                         number/date/currency formatting in en-GB, Europe/Bucharest time (UI)
  fixtures/                           typed fixture data used by stubs in Phase 0 (B1 + B2)
  middleware.ts                       session refresh + role guard (B1)
supabase/
  migrations/0001_schema.sql          (B1)
  migrations/0002_rls.sql             (B1)
scripts/
  seed.ts                             (B1) demo accounts + fictional data
  radar/                              (RADAR) collect, extract, verify, import
  warm-ai-cache.ts                    (B2)
data/
  radar/raw/                          saved public page text (RADAR)
  radar/extracted/                    AI-extracted JSON (RADAR)
  radar/verified/artists.json         human-verified, the only file imported (RADAR)
  geo/ro-places.json                  city → county, lat, lng (RADAR)
PLAN.md  AI_DISCLOSURE.md  CHANGE_REQUESTS.md  .env.example  README.md
```

**Conventions**
- Code, identifiers and comments in **English**; all **user-facing text in English** (proper names stay Romanian).
- Server Components by default; `"use client"` only where interaction is needed.
- All writes go through **server actions** in `src/lib/actions/*` (or `src/lib/ai/*` for AI). No direct DB writes from client components.
- The **pure scoring functions** in `src/lib/scoring/*` (no DB, no AI) may be imported directly by any server component, e.g. the artist dashboard calls `computeGrowth`, and event cards call `artistTier` + `feeRange`. Only the AI actions cost API calls.
- Money is stored as integers in **EUR** (`*_eur`). Display via `formatEur()` in `src/lib/format.ts` (e.g. `12.500 €`).
- Dates: `date` columns as ISO `YYYY-MM-DD`; display via `formatDate()` (en-GB, Europe/Bucharest).
- **Git:** branches `b1/*`, `b2/*`, `ui/*`, `radar/*`. Small PRs merged into `main` often. **`main` must always build.** Run `npm run build` before every merge.

---

## 5. Shared types — `src/lib/types.ts` (B1 creates in Phase 0; frozen afterwards)

```ts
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
```

---

## 6. Database — Supabase (B1)

### 6.1 Schema (`supabase/migrations/0001_schema.sql`)
Apply via the Supabase **SQL Editor** (paste file) or the Supabase CLI. Keep the file in the repo as the source of truth.

| Table | Columns (type) | Notes |
|---|---|---|
| `profiles` | `id uuid pk references auth.users on delete cascade`, `role text check in ('artist','label','organizer')`, `display_name text`, `created_at timestamptz default now()` | One per auth user. |
| `artists` | `id uuid pk default gen_random_uuid()`, `profile_id uuid null unique references profiles`, `slug text unique not null`, `stage_name text not null`, `bio text`, `genres text[] default '{}'`, `city text`, `county text`, `country text default 'RO'`, `debut_year int`, `source text check in ('radar','demo','self')`, `claim_status text check in ('unclaimed','claimed') default 'unclaimed'`, `links jsonb default '{}'`, `created_at timestamptz default now()` | Radar rows: `source='radar'`, `profile_id null`. |
| `songs` | `id`, `artist_id uuid references artists on delete cascade`, `title text`, `release_date date`, `streams bigint default 0`, `url text` | Demo artists only. |
| `artist_stats` | `id`, `artist_id`, `recorded_at date`, `monthly_listeners int`, `total_streams bigint`, `instagram_followers int`, `tiktok_followers int`, `youtube_subscribers int`, `engagement_rate numeric(5,2)` | Demo artists only; **6 monthly snapshots** each. |
| `appearances` | `id`, `artist_id`, `event_name text`, `event_type text check in (EventType)`, `city text`, `county text`, `lat double precision`, `lng double precision`, `date date`, `source_url text not null`, `source_name text` | Radar: real; demo artists: fictional. |
| `labels` | `id`, `profile_id uuid null unique`, `slug text unique`, `name text`, `description text`, `genres text[]`, `target_tiers int[]`, `city text`, `website text`, `is_real boolean default false` | Global Records: `is_real=true`, `profile_id null`. |
| `label_roster` | `id`, `label_id`, `artist_name text not null`, `artist_id uuid null references artists` | |
| `organizers` | `id`, `profile_id uuid null unique`, `name text`, `org_type text check in (EventType)`, `city text`, `county text`, `description text` | |
| `events` | `id`, `organizer_id`, `title`, `description`, `event_type text check in (EventType)`, `date date`, `city`, `county`, `address`, `lat`, `lng`, `genres text[]`, `budget_total_eur int not null`, `artists_needed int not null default 1 check (artists_needed > 0)`, `audience text`, `requirements text`, `application_deadline date`, `status text check in ('open','closed') default 'open'` | |
| `campaigns` | `id`, `label_id`, `title`, `description`, `genres text[]`, `requirements`, `budget_min_eur int`, `budget_max_eur int`, `deadline date`, `status text default 'open'` | |
| `applications` | `id`, `artist_id`, `event_id null`, `campaign_id null`, `message text`, `proposed_fee_eur int`, `status text check in (ApplicationStatus) default 'pending'`, `created_at` + **check: exactly one of event_id / campaign_id is not null** + unique `(artist_id, event_id)` and `(artist_id, campaign_id)` | |
| `threads` | `id`, `artist_id`, `counterpart_profile_id uuid references profiles`, `event_id null`, `campaign_id null`, `subject text`, `created_at` | Always between one artist and one label/organizer profile. |
| `messages` | `id`, `thread_id`, `sender_profile_id`, `body text not null`, `offer_fee_eur int null`, `ai_assisted boolean default false`, `created_at` | |
| `artist_voice` | `artist_id uuid pk references artists`, `tone text check in ('prietenos','profesionist','amuzant')`, `sample_messages text[]`, `signature text`, `updated_at` | |
| `ai_cache` | `key text pk`, `kind text`, `output jsonb`, `model text`, `created_at` | Server-only (service role). |

Indexes: `appearances(artist_id)`, `appearances(date)`, `events(status, date)`, `messages(thread_id, created_at)`, `artist_stats(artist_id, recorded_at)`.

### 6.2 RLS (`supabase/migrations/0002_rls.sql`)
Enable RLS on every table. Policies:
- **Public read** (`anon` + `authenticated`, `select using (true)`): `artists`, `songs`, `artist_stats`, `appearances`, `labels`, `label_roster`, `organizers`, `events`, `campaigns`.
- **Owner write:** `artists`/`labels`/`organizers` update where `profile_id = auth.uid()`; `events` insert/update where the organizer row's `profile_id = auth.uid()`; `campaigns` same via label; `songs`, `artist_stats`, `artist_voice` via the artist row.
- **`applications`:** insert by the owning artist; select/update by the owning artist **or** the owner of the event/campaign.
- **`threads` / `messages`:** select/insert only for participants (the artist's profile or `counterpart_profile_id`).
- **`profiles`:** select own; insert own.
- **`ai_cache`:** no policies (service role only).
- **Claiming** a radar profile is done in a server action with the **service role** after checks (§9.6), not via RLS.

### 6.3 Seed (`scripts/seed.ts`, B1; idempotent: deletes demo rows then re-inserts)
- 3 demo auth users (§3.2) via the Supabase admin API, with `profiles` rows.
- **Protagonist constraints (so the storyline in §2.5 works):** Mara Ilie has genres `['pop','folk','indie']`, latest `monthly_listeners` between 20 000 and 99 999 (**tier 2**), listeners growing ≥ 15% in the last month (**`in_crestere`**), and at least one `zilele_orasului` appearance **in the same county as Valea Argintie**. With §8.3 she scores ≈ 88 for the demo event and must be in its **top 5** (B2 adds a test for this against the seed fixtures).
- **Demo artists (fictional, 8):** protagonist **Mara Ilie** (Cluj-Napoca, see constraints above) + 7 others covering tiers 1–4, genres (pop, trap, rock, electronic, folk, manele-pop, jazz) and trajectories (including one `in_scadere`, which is fine because it's fictional). Each has 3–6 songs, **6 monthly `artist_stats` snapshots**, 2–6 fictional appearances, and an `artist_voice` row (Mara: tone `prietenos`, 3 sample messages, signature "Mara").
- **Labels:** Nord Records (demo login), 2 more fictional labels, **Global Records** (`is_real=true`, `profile_id null`, neutral description, genres, `target_tiers [2,3,4]`, no numbers). **Its `label_roster` rows are NOT created by `seed.ts`**: RADAR's import script creates them (R6).
- **Organizers (fictional, 6):** Primăria Orașului Valea Argintie (`zilele_orasului`, demo login), one more town hall, *TechNova SRL* (`corporate`), *Nunți Elegance* (`privat`), *Club Subsol* (`club`), *Festivalul Lunca Verde* (`festival`). Real Romanian **cities** as locations are fine; organizer names are fictional.
- **Coordinates:** every seeded event and demo appearance gets `lat`/`lng` from `data/geo/ro-places.json` (RADAR delivers it in Phase 0, including the fictional demo towns such as **Valea Argintie, județul Mureș**). If a city is missing from the file, the seed script must fail loudly, not insert `0,0`.
- **Events (≈15, all `open`, dated Jun–Sep 2027):** at least 3 per event type, with realistic budgets (EUR) and genres. The **demo event**: *Zilele Orașului Valea Argintie 2027*, `zilele_orasului`, August, family audience, `budget_total_eur 30000`, `artists_needed 3`, genres `['pop','folk','rock']`.
- **Campaigns (4–6)** spread over the fictional labels, including one from Nord Records for `pop` / `indie`.
- **One pre-existing thread** for the artist (from TechNova SRL, corporate, with an offer) so the inbox is not empty.
- RADAR's verified artists are imported by `scripts/radar/import.ts`, **not** by `seed.ts` (keep them separate so either can be re-run).

---

## 7. Function contracts (frozen after Phase 0)

**Phase 0 rule:** B1 and B2 create these files with the exact signatures below, returning **typed fixture data** from `src/fixtures/`. UI builds against the stubs immediately; B1/B2 then replace the bodies with real implementations **without changing signatures**.

### 7.1 Reads — `src/lib/db/queries.ts` (B1)
```ts
getCurrentProfile(): Promise<Profile | null>
getMyArtist(): Promise<Artist | null>
getMyLabel(): Promise<Label | null>
getMyOrganizer(): Promise<Organizer | null>

getArtistBySlug(slug: string): Promise<{ artist: Artist; songs: Song[]; stats: ArtistStat[]; appearances: Appearance[] } | null>
listArtists(filters?: { genres?: string[]; county?: string; source?: ArtistSource; q?: string }): Promise<Artist[]>
listAppearances(artistId: string): Promise<Appearance[]>

listLabels(): Promise<Label[]>
getLabelBySlug(slug: string): Promise<{ label: Label; roster: LabelRosterEntry[]; campaigns: Campaign[] } | null>
listCampaigns(filters?: { genres?: string[]; labelId?: string; status?: 'open' | 'closed' }): Promise<Campaign[]>

listEvents(filters?: { eventType?: EventType; county?: string; genres?: string[]; status?: 'open' | 'closed'; organizerId?: string }): Promise<Event[]>
getEvent(id: string): Promise<{ event: Event; organizer: Organizer } | null>

listMyApplications(): Promise<(Application & { event?: Event; campaign?: Campaign })[]>          // artist
listApplicationsReceived(): Promise<(Application & { artist: Artist; event?: Event; campaign?: Campaign })[]> // label/organizer

listMyThreads(): Promise<(Thread & { last_message: Message | null; counterpart_name: string; artist_name: string })[]>
getThread(id: string): Promise<{ thread: Thread; messages: Message[]; event: Event | null; campaign: Campaign | null; artist: Artist } | null>
getArtistVoice(artistId: string): Promise<ArtistVoice | null>
```

### 7.2 Non-AI server actions — `src/lib/actions/*.ts` (B1, except claim.ts = RADAR)
All return `{ ok: true, data? } | { ok: false, error: string }` (error text in English).
```ts
// auth.ts
signUp(input: { email: string; password: string; role: Role; displayName: string; claimArtistId?: string }): Promise<Result>
// creates the profile row; then by role:
//   artist + claimArtistId → calls the claim logic from claim.ts (RADAR) instead of creating a new artist row
//   artist without claim   → creates a new artist row with source 'self', claim_status 'claimed', profile_id = user
//   label / organizer      → creates the label / organizer row (org_type required for organizers; default 'privat')
signIn(input: { email: string; password: string }): Promise<Result>
signInDemo(role: Role): Promise<Result>            // uses DEMO_PASSWORD on the server
signOut(): Promise<void>
// artist.ts
updateArtistProfile(input: Partial<Pick<Artist,'stage_name'|'bio'|'genres'|'city'|'county'|'links'>>): Promise<Result>
upsertArtistVoice(input: { tone: VoiceTone; sample_messages: string[]; signature: string | null }): Promise<Result>
applyToEvent(input: { eventId: string; message: string; proposedFeeEur: number | null }): Promise<Result>
applyToCampaign(input: { campaignId: string; message: string }): Promise<Result>
// label.ts
createCampaign(input: Omit<Campaign,'id'|'label_id'|'status'>): Promise<Result>
// organizer.ts
createEvent(input: Omit<Event,'id'|'organizer_id'|'status'|'lat'|'lng'>): Promise<Result>   // lat/lng resolved server-side from data/geo/ro-places.json by city; unknown city → { ok: false, error: 'Oraș necunoscut' }
listPlaces(): Promise<{ city: string; county: string }[]>                                     // for the city <select> in the event form (reads ro-places.json)
// shared (label + organizer)
setApplicationStatus(input: { applicationId: string; status: ApplicationStatus }): Promise<Result>
// inbox.ts
startThread(input: { artistId: string; subject: string; eventId?: string; campaignId?: string; body: string; offerFeeEur?: number; aiAssisted?: boolean }): Promise<Result<{ threadId: string }>>
sendMessage(input: { threadId: string; body: string; offerFeeEur?: number; aiAssisted?: boolean }): Promise<Result>
// claim.ts (RADAR)
claimArtistProfile(input: { artistId: string }): Promise<Result>
```
Note: `startThread` for a **radar artist** (no `profile_id`) is allowed; the thread is created but only becomes visible to an artist account after the profile is claimed. UI shows a hint: *„Artistul nu și-a revendicat încă profilul. Mesajul îi va fi livrat după revendicare.”*

### 7.3 Scoring (pure, deterministic) — `src/lib/scoring/*` (B2)
```ts
// fees.ts
artistTier(input: { stats: ArtistStat[]; appearances: Appearance[] }): Tier   // rule in §8.1
feeRange(tier: Tier, eventType: EventType): FeeRange
// growth.ts
computeGrowth(stats: ArtistStat[], songs: Song[]): GrowthResult | null   // null if < 3 snapshots (radar artists)
// match.ts
bookingMatch(event: Event, candidates: { artist: Artist; stats: ArtistStat[]; appearances: Appearance[] }[]): MatchResult[] // top 5, score ≥ 40
labelMatchForArtist(artist: Artist, tier: Tier, labels: Label[], campaigns: Campaign[]): MatchResult[]                    // top 5
artistMatchForLabel(label: Label, campaigns: Campaign[], candidates: { artist: Artist; tier: Tier }[]): MatchResult[]     // sorted, all ≥ 40
// negotiation.ts
analyzeOfferNumbers(input: { offerFeeEur: number; tier: Tier; eventType: EventType; platformEvents: Event[] }): Omit<OfferAnalysis, 'explanation'>
```

### 7.4 AI actions — `src/lib/ai/*` (B2), exposed as server actions
```ts
generateArtistReport(artistId: string): Promise<Result<{ growth: GrowthResult; report: ArtistReport }>>
getBookingMatches(eventId: string): Promise<Result<MatchResult[]>>             // scoring + optional ai_summary per match
getLabelMatches(artistId: string): Promise<Result<MatchResult[]>>
getArtistMatchesForLabel(): Promise<Result<MatchResult[]>>                    // for the logged-in label
draftOfferRequest(input: { eventId: string; artistId: string; offerFeeEur: number }): Promise<Result<{ subject: string; body: string }>> // organizer side
analyzeOffer(messageId: string): Promise<Result<OfferAnalysis>>               // artist side; message must have offer_fee_eur
draftReplyInVoice(input: { threadId: string; intent: ReplyIntent; counterFeeEur?: number }): Promise<Result<{ body: string }>>
```

---

## 8. Algorithms (B2) — exact rules, all constants in one place

> Numbers are **demo estimates**, labelled as such in the UI. Keep every constant in `src/lib/scoring/fees.ts` or at the top of the relevant file.

### 8.1 Tier and fee range (`fees.ts`)
The rule depends on available data, not on `source`:
- **Artist has ≥ 1 stats snapshot** (demo artists): tier by latest `monthly_listeners`: `< 20 000 → 1`, `< 100 000 → 2`, `< 500 000 → 3`, else `4`.
- **No stats** (radar artists, newly registered `self` artists): tier by count of **`festival` appearances**: `0 → 1`, `1–2 → 2`, `3–5 → 3`, `≥ 6 → 4`.
- **Base range (EUR):** tier 1: 500–1 500 · tier 2: 1 500–5 000 · tier 3: 5 000–15 000 · tier 4: 15 000–40 000.
- **Event-type multiplier:** `zilele_orasului 1.0`, `festival 1.0`, `corporate 1.3`, `privat 1.2`, `club 0.5`.
- `feeRange = { min: round100(base.min × mult), max: round100(base.max × mult), tier, is_estimate: true }`.

### 8.2 Growth Score (`growth.ts`) — artists with ≥ 3 stats snapshots
Use snapshots sorted by `recorded_at`; require ≥ 3, otherwise return `null` (UI: *„Statistici indisponibile pentru acest profil”*).
- `g` = % change of `monthly_listeners`, last vs. previous snapshot. `listeners = clamp((g + 50) / 150 × 100)` (−50% → 0, +100% → 100).
- `social` = same formula on `instagram_followers + tiktok_followers + youtube_subscribers`.
- `engagement = clamp(latest.engagement_rate / 10 × 100)` (10% or more → 100).
- `consistency` = share of month-over-month listener changes that are positive, × 100.
- `releases = min(songs released in the last 12 months, 6) / 6 × 100`.
- `score = round(0.35 listeners + 0.20 social + 0.15 engagement + 0.20 consistency + 0.10 releases)`.
- `trajectory`: `g ≥ 15` → `in_crestere`; `g ≤ −10` → `in_scadere`; else latest listeners ≥ 200 000 → `consacrat`; else `emergent`.
- `data_gaps`: list in English anything missing (e.g. no songs in 12 months).

### 8.3 Booking Match (`match.ts`)
For each candidate artist (radar + demo):
- `perArtist = event.budget_total_eur / event.artists_needed`; `range = feeRange(tier, event.event_type)`.
- `genre = |artist.genres ∩ event.genres| / |event.genres|` (if `event.genres` is empty → 0.5).
- `fee = perArtist ≥ range.min ? 1 : perArtist / range.min`.
- `experience` = 1 if the artist has an appearance with the same `event_type`, else 0.
- `region` = 1 if any appearance is in the same `county`; 0.3 if appearances exist elsewhere; 0 if none.
- `availability` = 0 if an appearance has the same `date` as the event, else 1.
- `score = round(100 × (0.35 genre + 0.25 fee + 0.20 experience + 0.10 region + 0.10 availability))`. Keep score ≥ 40, sort desc, **top 5**.
- **Reasons (deterministic, Romanian)**, e.g. *„Gen potrivit: pop, folk”*, *„A cântat la 4 evenimente de tip «Zilele orașului»”*, *„Bugetul pe artist (10.000 €) intră în intervalul estimat”*, *„Are concerte în județul Mureș”*, *„Liber la data evenimentului”*.

### 8.4 Label Match (`match.ts`)
- `genre` = Jaccard(artist.genres, label.genres).
- `campaign` = 1 if the label has an `open` campaign whose genres intersect the artist's genres, else 0.
- `tierFit` = 1 if `label.target_tiers` includes the artist's tier, else 0.3.
- `city` = 1 if same city, else 0.5.
- `score = round(100 × (0.50 genre + 0.20 campaign + 0.15 tierFit + 0.15 city))`.
- `labelMatchForArtist`: top 5 labels. `artistMatchForLabel`: same formula from the label's side, all candidates with score ≥ 40, sorted desc.
- **Global Records:** matching uses only its genres and campaigns (it has none, so `campaign = 0`). Reasons never mention performance numbers.

### 8.5 Offer analysis (`negotiation.ts` + `ai/offer.ts`)
- `range = feeRange(tier, eventType)`.
- `verdict`: `offer < 0.85 × range.min → 'sub_piata'`; `offer > range.max → 'peste_piata'`; else `'corect'`.
- `suggested_counter_eur`: if `sub_piata` → `round100((range.min + range.max) / 2)`; else `null`.
- `comparables`: platform events with the same `event_type` → `count` and median of `budget_total_eur / artists_needed` (`null` if none).
- `explanation`: AI, 2–3 sentences in English, using **only** the numbers above. Fallback template if AI fails: *“The offer of {offer} is {below the / within the / above the} estimated range for an artist at your level ({event type}: {min}–{max}).”*

### 8.6 Tests
`vitest` tests for every function in §7.3, with fixed fixtures. Include: tier boundaries, `computeGrowth` returning `null` with < 3 snapshots, booking top-5 ordering, verdict boundaries (exactly `0.85 × min`, exactly `max`).

---

## 9. Screens (UI owns all except §9.6 = RADAR)

**Global UI rules:** dark theme (background ~`#0B0B10`, cards ~`#15151D`, violet accent ~`#7C3AED`), rounded cards, sidebar on desktop and **bottom nav on mobile (< 768 px)**. Every page works at **375 px**. Every number uses `formatEur`/`formatNumber`. Loading states (skeletons) and empty states in Romanian. Badges: **„Date demonstrative”** (demo entities), **„Profil nerevendicat · date publice”** (radar), **„estimare”** next to every fee. AI-generated text has a small **„Generat cu AI”** marker (Art. 9.2 labelling).

### 9.1 Public
| Route | Content |
|---|---|
| `/` | Hero (*EchoVerse — industria muzicală din România, conectată*), three cards (Artiști / Case de discuri / Organizatori), the Romanian-market angle (zilele orașului, corporate, privat, cluburi, festivaluri), CTA to register and **three demo-login buttons**. |
| `/login` | Email + password, plus **„Intră ca artist / casă de discuri / organizator (demo)”** buttons calling `signInDemo(role)`. |
| `/register` | Role picker → form (display name, email, password; organizers also pick `org_type`) → `signUp` → redirect to role dashboard. **If the URL has `?claim=<slug>`:** role is fixed to artist, the page shows *„Revendici profilul «{stage_name}»”*, and `signUp` is called with `claimArtistId` → redirect to `/artist/profile`. |

### 9.2 Artist (`/artist/*`)
| Route | Content |
|---|---|
| `/artist` | Five-item menu (Dashboard, Events, Calendar, Inbox, Profile). Dashboard: **Earnings from contracts** (`lib/contracts.ts`: accepted applications with an agreed fee, i.e. offers the artist accepted in the inbox or applications an organizer/label accepted; earned vs confirmed, per-month bar chart, upcoming/past list; nothing estimated), **Growth Score + AI report** (summary + top 3 recommendations), top 3 label matches. `/artist/report` and `/artist/earnings` redirect here. |
| `/artist/labels` | `getLabelMatches` → label cards with score, reasons, open campaigns, „Apply” for campaigns (linked from the dashboard, not in the menu). |
| `/artist/events` | Tabs **Open events** (list ↔ map toggle, filters; card shows the estimated fee range for this artist and „Apply”) and **My applications** (`?tab=applications`; `/artist/applications` redirects here). |
| `/artist/profile` | Edit profile; link to the public profile. |

### 9.3 Label (`/label/*`)
| Route | Content |
|---|---|
| `/label` | Summary: open campaigns, applications received, top 3 suggested artists. |
| `/label/discover` | `getArtistMatchesForLabel` + filters (genre, county, source radar/demo/self, search). Artist cards: match score, reasons, genres, source badge; link to `/artists/[slug]`; „Trimite mesaj” (starts a thread). |
| `/label/campaigns` | List + „Campanie nouă” form. |
| `/label/applications` | Applications to my campaigns; actions Shortlist / Acceptă / Respinge. |

### 9.4 Organizer (`/organizer/*`)
| Route | Content |
|---|---|
| `/organizer` | My events, applications count, CTA „Eveniment nou”. |
| `/organizer/events` | List + „Eveniment nou” form (type, date, **city chosen from a select fed by `listPlaces()`**, budget, artists needed, genres, audience, requirements). |
| `/organizer/events/[id]` | Event details + **Booking Match panel** (top 5: score, reasons, fee range “estimate”, mini-map of the artist's appearances) + **“Request offer”**: opens a dialog → fee input → `draftOfferRequest` → editable draft → “Send” → `startThread(..., aiAssisted: true)`. |
| `/organizer/applications` | Applications to my events; Shortlist / Acceptă / Respinge. |

### 9.5 Shared
| Route | Content |
|---|---|
| `/inbox` | Threads for the current user (all roles). |
| `/inbox/[threadId]` | Messages. **If the viewer is the artist and the latest counterpart message has `offer_fee_eur`:** a **Negotiation panel** (`analyzeOffer`: verdict chip, range bar with the offer marker, comparables, explanation) and **reply buttons** Acceptă / Contraofertă (prefilled with `suggested_counter_eur`) / Refuză → `draftReplyInVoice` → editable draft → „Trimite” (`sendMessage(..., aiAssisted: true)`). **The AI never sends anything by itself.** |
| `/labels/[slug]` | Public label profile (Global Records: description, genres, roster names linking to radar profiles; badge „Profil public”). |
| `/events/[id]` | Public event page with map pin. |

### 9.6 Public artist profile + claim (RADAR owns)
| Route | Content |
|---|---|
| `/artists/[slug]` | Header (initials avatar, name, genres, city, source badge), **appearances map** (`AppearancesMap`, react-leaflet, pins with event name/date/type + source link), appearance timeline, songs and stats (demo artists only). For radar profiles: note *„Profil construit automat din surse publice”* + list of sources, and a **„Revendică profilul”** button. |
| Claim flow | Shown only on radar profiles with `claim_status='unclaimed'`. **Logged out:** the button links to `/register?claim=<slug>` (the main path; `signUp` calls the claim logic). **Logged in as an artist who already has an artist row:** button hidden, hint *„Ai deja un profil de artist.”* **Logged in as label/organizer:** button hidden. `claim.ts` exports both the server action `claimArtistProfile({ artistId })` and an internal helper `claimArtistForUser(userId, artistId)` used by `signUp`. Checks: user role is artist, user has no artist row, target `claim_status='unclaimed'` → **service role** sets `profile_id`, `claim_status='claimed'` → redirect to `/artist/profile`. Show a note: *„În versiunea finală, revendicarea se verifică (ex. email oficial sau link din profilul de social media).”* |

---

## 10. File ownership (to avoid merge conflicts)

| Owner | Files |
|---|---|
| **B1** | `supabase/**`, `src/lib/types.ts`, `src/lib/supabase/**`, `src/lib/db/**`, `src/lib/actions/{auth,artist,label,organizer,inbox}.ts`, `src/middleware.ts`, `scripts/seed.ts`, `src/fixtures/db.ts`, `.env.example`, `package.json` (others request deps via `CHANGE_REQUESTS.md` or ask B1) |
| **B2** | `src/lib/scoring/**`, `src/lib/ai/**`, `src/app/api/ai/**`, `scripts/warm-ai-cache.ts`, `src/fixtures/ai.ts` |
| **UI** | `src/app/(public)/**`, `src/app/(app)/**`, `src/app/labels/**`, `src/app/events/**`, `src/components/**` (except `components/map/AppearancesMap.tsx`), `src/lib/format.ts`, `tailwind.config.*`, global CSS |
| **RADAR** | `scripts/radar/**`, `data/radar/**`, `data/geo/**`, `src/app/artists/**`, `src/components/map/AppearancesMap.tsx`, `src/lib/actions/claim.ts` |
| **Everyone** | `AI_DISCLOSURE.md` (append-only, own section), `CHANGE_REQUESTS.md` (append-only) |

---

## 11. Timeline and tasks

`T0` = the moment the team starts coding. Total ≈ 12 h. Adjust clock times, keep the order.
**Hard limits:** code freeze **Sun 09:00**; submission link sent **before Sun 10:00** (Art. 5.5).

### Phase 0 — Foundations (T0 → T+1h) — contracts first
| Who | Task | Done when |
|---|---|---|
| B1 | Create Next.js (TS, App Router, Tailwind, ESLint, `src/`), install deps (§3), shadcn init, GitHub repo, Vercel project, Supabase project, `.env.example`, `PLAN.md`, `AI_DISCLOSURE.md`, `CHANGE_REQUESTS.md`. | `main` deploys to Vercel; teammates cloned. |
| B1 | Write `src/lib/types.ts` (§5) and `queries.ts` + `actions/*` **stubs** returning fixtures (§7.1–7.2), **including a stub `actions/claim.ts`** (`claimArtistProfile` + `claimArtistForUser`). From Phase 1 on, `claim.ts` belongs to RADAR. | Stubs compile; UI can import them. |
| B2 | Write `src/lib/scoring/*` and `src/lib/ai/*` **stubs** with exact signatures (§7.3–7.4) returning fixtures from `src/fixtures/ai.ts`. | Stubs compile. |
| UI | Design tokens, dark theme, app shell (sidebar + mobile bottom nav), role-aware nav, placeholder pages for every route in §9.1–§9.5 (not `/artists/[slug]`, which RADAR owns). | All those routes render on desktop and 375 px. |
| RADAR | Build the **source list** (§11.R1) and `data/geo/ro-places.json` (§11.R2). | Lists committed. |

### Phase 1 — Core (T+1h → T+5h)
| Who | Tasks (in order) |
|---|---|
| **B1** | 1) `0001_schema.sql` + `0002_rls.sql` applied. 2) Supabase clients (`server`, `browser`, `admin`) + `middleware.ts` (session refresh; `/artist/*` only for artists, `/label/*` for labels, `/organizer/*` for organizers; logged-out → `/login`). 3) Auth actions incl. `signInDemo` + register flow creating `profiles` + role row. 4) `scripts/seed.ts` (§6.3) run against Supabase. 5) Replace `queries.ts` stubs with real queries. 6) Non-AI actions: apply, campaigns, events (`createEvent` resolves lat/lng from `data/geo/ro-places.json`), application status. |
| **B2** | 1) Implement `fees.ts`, `growth.ts`, `match.ts`, `negotiation.ts` exactly as §8, with `vitest` tests passing. 2) `ai/client.ts` (OpenAI wrapper: JSON output, `zod` validation, 20 s timeout, 1 retry). 3) `ai/cache.ts`: key = `kind + sha256(JSON input)`; read/write `ai_cache` via the service role; `AI_CACHE_MODE=cache_only` → never calls OpenAI. 4) `generateArtistReport` (§12.1 prompt rules). |
| **UI** | 1) Landing, login (with demo buttons), register. 2) Artist dashboard with Recharts + Growth Score gauge (on stubs/fixtures first). 3) Organizer events list/create, label campaigns list/create. 4) Reusable `EventMap` (react-leaflet, dynamic import, OSM tiles, pins + popups) and the `/artist/events` list ↔ map. |
| **RADAR** | 1) Collect raw text of public line-up/event pages into `data/radar/raw/` (R3). 2) Extraction script → `data/radar/extracted/` (R4). 3) Human verification → `data/radar/verified/artists.json` (R5). 4) `scripts/radar/import.ts` (R6). Target by T+5: **≥ 20 artists** imported. |

**✅ Checkpoint 1 (T+5h)** — on the **deployed** URL: demo login works for all 3 roles; each dashboard shows real DB data; events show on the map; ≥ 20 radar artists exist; scoring tests pass. If something fails, fix it before starting Phase 2.

### Phase 2 — The differentiators (T+5h → T+9h)
| Who | Tasks (in order) |
|---|---|
| **B1** | 1) Inbox actions `startThread` / `sendMessage` + `listMyThreads` / `getThread` (RLS-checked). 2) Verify the seeded TechNova thread (§6.3) shows in Mara's inbox with its offer. 3) Help UI/B2 integrate; fix RLS issues. 4) Ensure Vercel env vars are complete. |
| **B2** | 1) `getBookingMatches`, `getLabelMatches`, `getArtistMatchesForLabel` (deterministic; optional one-line `ai_summary` per match, cached). 2) `draftOfferRequest`. 3) `analyzeOffer` (numbers + AI explanation with fallback). 4) `draftReplyInVoice` (§12.3). 5) `scripts/warm-ai-cache.ts` that pre-computes every AI output used in the §2.5 storyline. |
| **UI** | 1) `/organizer/events/[id]` with Booking Match panel + „Cere ofertă” dialog. 2) `/inbox` and `/inbox/[threadId]` with the Negotiation panel and reply flow. 3) `/artist/report`, `/artist/labels`, `/artist/voice`. 4) `/label/discover`, applications pages for label and organizer. 5) `/labels/[slug]`, `/events/[id]`. |
| **RADAR** | 1) Reach **30–50 artists** total. 2) `/artists/[slug]` page + `AppearancesMap`. 3) `claimArtistProfile` + claim button flow. 4) Supply `global_records_roster.json` (names only, from Global Records' own public site) and link names to radar artists where they exist. 5) Then help UI (empty states, mobile checks). |

**✅ Checkpoint 2 (T+9h) — FEATURE FREEZE.** The full §2.5 storyline works on the deployed URL, on a phone, with `AI_CACHE_MODE=prefer_live` **and** with `AI_CACHE_MODE=cache_only`. After this point: **no new features**, only fixes and polish. SHOULD items (§2.2) only if this checkpoint passed early.

### Phase 3 — Hardening (T+9h → T+12h)
| Who | Tasks |
|---|---|
| **Everyone** | Run the §13 checklist on desktop and phone; fix bugs in owned files. |
| **B1** | Re-run seed on production; verify RLS (a logged-in artist cannot read other artists' threads); final env check. |
| **B2** | Run `warm-ai-cache.ts` on production data; verify fallbacks by setting a wrong API key temporarily on a preview deploy. |
| **UI** | Diacritics pass, empty/loading/error states, 375 px pass, AI-generated markers, demo badges. |
| **RADAR** | Spot-check 10 radar profiles against their source URLs; remove anything unverifiable. |
| **All** | Complete `AI_DISCLOSURE.md`. Prepare the submission link (deployed URL + repo; give read access if private). |

### RADAR detailed tasks
- **R1 Sources:** official line-up or event pages for Romanian festivals and events from 2025–2026 (e.g. major festivals and town-day events with published programmes). Save `data/radar/sources.json`: `{ url, source_name, event_name, event_type, city, county, date_or_range }`. Only public pages; respect robots.txt/site terms; no logged-in content; no social-media scraping.
- **R2 Geo:** `data/geo/ro-places.json` = `[{ city, county, lat, lng, fictional? }]` for all county seats + every city used by events/appearances. **Also add the fictional demo towns** used by the seed: `Valea Argintie` (county `Mureș`, coordinates of a plausible spot in Mureș) and the second town hall's town (pick a name and a real county), each with `"fictional": true`. Tell B1 the exact names. Verify coordinates (spot-check on the map).
- **R3 Raw:** save the page **text** (not HTML assets) per source into `data/radar/raw/<slug>.txt`, by hand or with a simple fetch script.
- **R4 Extract:** a script sends each raw text to OpenAI with a strict JSON schema → `[{ stage_name, genres_guess[], event_name, event_type, city, county, date, source_url, source_name }]`. Only stage names and public appearance facts — **no personal data**. Output to `data/radar/extracted/`.
- **R5 Verify:** merge duplicates (same artist with different spellings), fix diacritics, check every row against the source page, assign genres (max 3), create `slug`. Result: `data/radar/verified/artists.json` = `[{ slug, stage_name, genres, city?, county?, appearances: [...] }]`. **Only verified rows are imported.**
- **R6 Import:** `scripts/radar/import.ts` upserts by `slug` into `artists` (`source='radar'`, `claim_status='unclaimed'`; **never overwrites a row that is already `claimed`**) and replaces their `appearances`, resolving lat/lng via `ro-places.json`. It also reads `data/radar/verified/global_records_roster.json` (if present) and replaces the Global Records `label_roster` rows (names only; `artist_id` set when a radar artist with the same name exists). Idempotent; requires `seed.ts` to have created the Global Records label first.

---

## 12. AI rules (B2)

**Global:** server-only; `zod`-validated JSON; English output (Romanian proper names kept with correct diacritics); low temperature (≈0.3) if the chosen model supports it; **never invent numbers** (all numbers come from the input; the prompt says so explicitly); always use the cache (§11 Phase 1, B2-3); every AI function has a **deterministic fallback** so the UI never shows an error during the demo. All AI text is shown with the „Generat cu AI” marker.

### 12.1 `generateArtistReport`
Input: artist (name, genres, city), `GrowthResult`, last 6 stats snapshots, songs. Output: `ArtistReport`. Tone: constructive. If `computeGrowth` returns `null`, do not call AI; return a report explaining that stats are unavailable.

### 12.2 `draftOfferRequest` (organizer → artist)
Input: event (type, date, city, audience, requirements), organizer name, artist stage name, offered fee. Output: `{ subject, body }`, a polite Romanian offer request (max ~120 words) stating date, place, event type, audience, offered fee and asking for availability and technical requirements.

### 12.3 `draftReplyInVoice` (artist → counterpart)
Input: thread messages (last 5), `ArtistVoice` (tone + sample messages + signature), intent (`accept` / `counter` / `decline`), `counterFeeEur` if counter, and the `OfferAnalysis` numbers. Output: `{ body }` (max ~100 words) in the artist's tone, mirroring the style of the sample messages, ending with the signature. Must mention the counter fee exactly when intent is `counter`. If the artist has no voice profile, use tone `profesionist`.

### 12.4 Match summaries (optional)
One sentence per match built **only** from the deterministic reasons. If AI fails → join the first two reasons.

### 12.5 `AI_DISCLOSURE.md`
Sections: (1) AI tools used to build (Claude Code, by role); (2) AI features in the product (report, match summaries, offer request, offer explanation, voice reply, radar extraction) and the model used; (3) which parts of the code were AI-generated/assisted (practically all, under human architecture and review); (4) open-source libraries used (§3); (5) data policy (§2.4).

---

## 13. Definition of done (verify on the deployed URL, desktop **and** phone)

- [ ] Register works for each role; demo buttons log into the three demo accounts; role guards redirect correctly.
- [ ] Artist dashboard shows charts and a Growth Score for Mara Ilie; radar profiles show “No stats for this profile” instead of a score; earnings come from Mara's contracts.
- [ ] The AI report card on the artist dashboard renders with the “AI-generated” marker.
- [ ] Events list ↔ map works; filters work; applying to an event and to a campaign works and shows up for the receiver.
- [ ] Booking Match for the demo event returns 5 artists with scores, reasons and fee ranges labelled “estimate”.
- [ ] „Request offer” → AI draft → edit → send → the thread appears in Mara's inbox with the offer.
- [ ] Negotiation panel shows verdict, range bar, comparables and explanation; the counter-offer is prefilled; the reply draft states the exact counter fee; nothing is sent without clicking „Send”; accepting an offer adds a contract to the dashboard.
- [ ] Label discover lists Mara with a match score; Global Records' profile shows only neutral info and roster names.
- [ ] A radar profile shows real appearances with working source links on the map; the claim flow works for a new artist account.
- [ ] Everything works with `AI_CACHE_MODE=cache_only` (simulated no-internet AI).
- [ ] No page breaks at 375 px; UI in English, Romanian proper names with correct diacritics (ș, ț); every fee is marked “estimate”; demo entities carry “Demo data”.
- [ ] `npm run build`, `npm run lint` and `vitest` pass on `main`.
- [ ] `AI_DISCLOSURE.md` complete; submission link ready before Sun 10:00.

---

## 14. Risks and fallbacks

| Risk | Fallback |
|---|---|
| OpenAI slow/down at demo time | `AI_CACHE_MODE=cache_only` + pre-warmed cache; deterministic fallbacks. |
| Supabase RLS blocks a needed read | B1 fixes the policy; never disable RLS globally. Temporary workaround: do that specific read in a server action with the admin client **after** checking the session. |
| Radar collection is slower than planned | Ship with the verified artists you have (min 20). Never import unverified rows. |
| A site blocks fetching | Copy the page text by hand into `data/radar/raw/`; don't bypass blocks. |
| Map tiles slow on venue Wi-Fi | List view stays fully usable; the map is an enhancement. |
| Merge conflicts | Respect §10 ownership; merge small and often; `main` must always build. |
| Scope creep | Anything not in §2.1 waits until Checkpoint 2 has passed. |

---

## 15. Later (not part of this build plan)
Demo script and pitch are prepared **after** Checkpoint 2, once the app works.
