# AI disclosure (HACKSTAGE 2026, Art. 5.2)

EchoVerse (renamed from SoundBridge; technical ids such as the demo emails `@demo.soundbridge.ro` keep the old name). This file lists every place where AI was used to build the product and every AI feature inside it, checked against the code.

## 1. AI tools used to build
- **Claude Code** (Anthropic): used by the team to write most of the code, under human architecture (PLAN.md) and human review.
- **Claude Code subagents / multi-agent workflows**: used for parts of the code (data-layer migration to Supabase, UI hardening, the English translation, the artist account redesign, calendar).
- Roles per teammate (who used which tool for what): **TODO (team): fill in per teammate (B1, B2, UI, RADAR / Alexandru).**

## 2. AI features in the product

### 2.1 How every AI call works
- **Service:** OpenAI Chat Completions, through the `openai` npm package (`src/lib/ai/client.ts`, `aiJson`). Model = `OPENAI_MODEL`, default `gpt-4.1-mini`. JSON output only, validated with zod; 20 s timeout, 1 retry. Calls run server-side only.
- **System prompt** (same for all features): write only in English, never invent numbers, use only the numbers given in the input.
- **Cache** (`src/lib/ai/cache.ts`): key = feature name + SHA-256 of the exact input JSON. Stored in the Supabase table `ai_cache` when Supabase is configured, in memory otherwise. The cache is always checked first.
- **`AI_CACHE_MODE=cache_only`:** a cache hit is returned; a miss returns no AI output (OpenAI is not called) and the feature uses its fallback. Without `OPENAI_API_KEY` the result is the same.
- **Invalid output, timeout or error:** treated like "no AI", so the fallback is used.
- **Fallbacks are labelled differently from AI output**, so a template is never presented as AI-generated. AI output carries the `AiMarker` badge (`src/components/shared/badges.tsx`): a sparkle icon and the text **"AI-generated"** (tooltip "From cache" is supported but not used by any caller).

### 2.2 Feature table

| Feature (where in the UI) | Code | Service called | Data sent | Without AI / `cache_only` miss | UI marking |
|---|---|---|---|---|---|
| **Artist report**: card "Your report" on the artist dashboard (summary + "What to do next"). `/artist/report` only redirects to `/artist`. | `src/lib/ai/report.ts` (`generateArtistReport`), `src/app/(app)/artist/page.tsx`, prompt `REPORT_INSTRUCTIONS` | OpenAI | Stage name, genres, city; the Growth Score result (computed by `src/lib/scoring/growth.ts`); last 6 monthly stats (listeners, Instagram/TikTok/YouTube followers, engagement rate); songs (title, release date, streams). | Rule-based report built from the same numbers (`fallbackReport`). | "AI-generated" or **"Automatic report"** |
| **Match summaries**: one sentence per match in Booking Match (organizer event page) and on `/artist/labels`. | `src/lib/ai/matches.ts`, prompt `SUMMARY_INSTRUCTIONS` | OpenAI | Only the match id and the deterministic match reasons (from `src/lib/scoring/match.ts`). | No summary is shown; scores and reasons are deterministic and shown anyway. The dashboard "Labels that fit you" card and the label-side artist matches show no AI text. | "AI-generated" next to the sentence |
| **Offer request draft** (organizer → artist, match card on the event page) | `src/lib/ai/offer.ts` (`draftOfferRequest`), `src/lib/ai/core.ts` (`offerRequestDraft`), prompt `OFFER_REQUEST_INSTRUCTIONS` | OpenAI | Organizer name, artist stage name, event title, type, date, city, county, audience, requirements, offered fee. | Fixed template with the same fields. | "AI-generated" or **"Template"** badge; once sent, the message shows "AI-generated" in the inbox if the AI draft was used (`ai_assisted`). |
| **Offer explanation** (negotiation panel in the inbox, artist side) | `src/lib/ai/offer.ts` (`analyzeOffer`), `src/lib/ai/core.ts` (`offerExplanation`), prompt `EXPLANATION_INSTRUCTIONS` | OpenAI | Numbers only: offer fee, estimated range, verdict, suggested counter-offer, comparables (count, median), event type. All computed by `src/lib/scoring/negotiation.ts`. | Fixed sentence built from the same numbers. | "AI-generated" or **"Calculated from platform data"** |
| **Reply draft** (negotiation panel: accept / counter / decline). Plain draft, no tone imitation. | `src/lib/ai/reply.ts` (`draftReply`), prompt `REPLY_INSTRUCTIONS` | OpenAI | Artist stage name, counterpart display name, the last 5 messages of the thread (sender role, text, fee), intent, counter fee, the offer analysis numbers. | Fixed template (`TEMPLATE`). Also used when a counter reply does not contain the exact counter fee. Not pre-warmed (depends on the live thread). | "AI-generated" or **"Template"**, under "Draft (you can edit it)"; panel text: the message only goes out when the artist presses "Send". |
| **"Fill in with AI"** on the artist profile (bio, genres, city; debut year feeds the score) | `src/lib/ai/autofill.ts`, `src/app/(app)/artist/profile/profile-form.tsx` | OpenAI; Serper web search if `SERPER_API_KEY` is set | To Serper: two Google queries containing the stage name. To OpenAI: the stage name and up to 12 search results (title, snippet, URL, date), or, without search, the stage name only. | Not available: without `OPENAI_API_KEY` (and not in `cache_only`) it returns "AI is not set up on this server"; on no AI answer, "The AI did not answer". Nothing is pre-filled. In `cache_only` the web searches still run, and a hit needs exactly the same results as when cached, so in practice it usually fails. Not pre-warmed. | **"AI suggestion from web sources"** (with search) or **"AI suggestion, not confirmed by sources"** (without); "The AI is not sure it identified you correctly" when unsure; source links listed. Nothing is saved until the artist presses "Save". |
| **Concerts and festivals found on the web** (inside the auto-fill result; also feed the popularity score) | `src/lib/ai/live-appearances.ts`, `src/lib/ai/web-search.ts` | Serper (6 queries), then OpenAI | To Serper: queries with the stage name ("festival", "concert", current and last year, "zilele orașului", "cap de afiș"). To OpenAI: stage name, today's date, up to 18 snippets (title, snippet, date, site). Pages are not opened; social, streaming and ticket-aggregator sites are dropped. | Empty list. Every AI result is checked in code: the quote must be copied from the snippet and name the artist, the city and year must appear in the same result, cancelled/postponed and homonyms are dropped. | Heading **"Concerts and festivals found on the web"**, each with its source link; shown only when web search ran, inside the "AI suggestion from web sources" box. |
| **Popularity score** (ring + breakdown in the auto-fill result). **Not AI.** | `src/lib/scoring/popularity.ts`, `src/lib/ai/artist-stats.ts`, `src/components/shared/popularity-ring.tsx` | Wikidata API (no key); YouTube Data API (`YOUTUBE_API_KEY`); Spotify Web API (`SPOTIFY_CLIENT_ID`/`SECRET`). All optional. | To Wikidata: the stage name. To YouTube / Spotify: only the channel id / Spotify artist id found on Wikidata. | Deterministic formula (0.35 Streaming + 0.30 Live + 0.15 Social + 0.10 Press + 0.10 Longevity) on real numbers: API numbers, the app's stats and appearances, press domains counted in the search results, and the appearances above. A component without data is left out and the UI says so ("No data for …; their weight went to the rest"). | Labelled "popularity", with level and per-component bars; it sits in the AI suggestion box but no number in it is produced by the AI. |
| **AI cache warm-up**: pre-computes the demo storyline (booking match summaries, offer request, two offer explanations, artist report, label match summaries). | `src/lib/ai/warm.ts`, `POST /api/ai/warm` (needs `x-warm-token: $WARM_TOKEN` in production) | OpenAI (through the features above) | Same as the features it calls, for the seeded demo data. | Returns which steps got AI output. | Not visible in the UI. |
| **Radar extraction of public line-ups** (owned by the RADAR teammate) | Planned in PLAN.md as `scripts/radar/` (collect → AI extract → human verify → import). | Not verifiable here | Not verifiable here | `scripts/radar/` is **not in this repository**. The app only loads human-verified files `data/radar/verified/*.json` (`src/lib/db/radar-loader.ts`), which are currently empty arrays. | Radar profiles carry the badge "Unclaimed profile · public data". |

### 2.3 What is not AI
- **Earnings** on the artist dashboard come from contracts recorded on the platform (`src/lib/contracts.ts`): accepted applications and offers the artist accepted in the inbox. Pure arithmetic, no AI, no estimate.
- **Fees, fee ranges, offer verdicts, match scores, Growth Score, popularity score** come from deterministic code in `src/lib/scoring/`. Prompts forbid inventing numbers, and the reply draft is checked in code for the exact counter fee.
- The AI never sends a message or saves a profile by itself: drafts are sent only when the user presses "Send", and auto-fill only pre-fills the form.
- The earlier **"My voice"** feature (replies imitating the artist's tone) was **removed**.

## 3. AI-generated / AI-assisted code
Practically all code was AI-assisted (Claude Code), under human architecture (PLAN.md) and review.

## 4. Open-source libraries
From `package.json`: Next.js, React, React DOM, TypeScript, Tailwind CSS (with `@tailwindcss/turbopack`), Recharts, Leaflet, react-leaflet, zod, openai (npm), Supabase (`@supabase/supabase-js`), lucide-react, clsx, tailwind-merge, Lenis (smooth scroll), server-only, ESLint (with `eslint-config-next`), Vitest, tsx.
Map tiles: OpenStreetMap (attributed on the map).
Fonts: Inter, Montserrat and Space Grotesk from Google Fonts (via `next/font`).

## 5. Data policy
See PLAN.md §2.4. Demo artists, labels (except Global Records), organizers, events, campaigns and offers are **fictional** and marked "Demo data". Radar profiles contain only public professional info (stage name, genres, public appearances with source URL). No photos of real people; avatars are initials. Fee ranges are estimates; earnings on the artist dashboard come only from contracts recorded on the platform (demo contracts are fictional).

External services called at runtime, all server-side and all optional (without Supabase the app uses an in-memory demo store; without the other keys the features above fall back):
- **OpenAI**: receives the data listed in the table. This includes platform content such as stage names, organizer names, event details and, for the reply draft, the counterpart's display name and the last 5 messages of the thread. No emails, passwords or contact details are sent.
- **Serper** (Google search): only queries built from the artist's stage name.
- **Wikidata**: the stage name. **YouTube Data API / Spotify Web API**: only the channel / artist id found on Wikidata.

## 6. Media
- Home page vinyl animation: frames in `public/media/vinyl/` (360×640) were extracted from the source video `assets/hero.mp4` with a temporary script; `public/media/vinyl-hd/` (720×1280) was produced from the same video with an ffmpeg upscale (command in `src/components/home/vinyl-story.tsx`). No AI upscaling is involved. Origin of the source video (filmed by the team / AI-generated / stock, and its licence): **TODO (team): fill in.**
- No other images or videos of real people are used.
