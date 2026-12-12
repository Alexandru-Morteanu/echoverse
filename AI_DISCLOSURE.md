# AI disclosure (HACKSTAGE 2026, Art. 5.2)

Each role appends to its own section. Keep it factual.

## 1. AI tools used to build
- **Claude Code** (Anthropic): used by the team to write most of the code under human architecture (PLAN.md) and review. Roles: _to complete per teammate_.
- **Claude Code subagents / multi-agent workflows**: used for parts of the code (data-layer migration to Supabase, UI hardening, revenue estimator, calendar).

## 2. AI features in the product
| Feature | Where | Model |
|---|---|---|
| Artist career report | `src/lib/ai/report.ts` | OpenAI (`OPENAI_MODEL`) |
| Match one-line summaries | `src/lib/ai/matches.ts` | OpenAI |
| Offer request draft (organizer → artist) | `src/lib/ai/offer.ts` | OpenAI |
| Offer explanation (negotiation panel) | `src/lib/ai/offer.ts` | OpenAI |
| Reply in the artist's voice | `src/lib/ai/voice.ts` | OpenAI |
| Radar extraction of public line-ups | `scripts/radar/` | OpenAI |
| AI cache warm-up (pre-computes the demo outputs) | `src/lib/ai/warm.ts`, `POST /api/ai/warm` | OpenAI |

All AI output is labelled „Generat cu AI” in the UI. Every AI feature has a deterministic fallback; the AI never sends a message by itself. Prompts forbid inventing numbers: all figures come from the deterministic scoring in `src/lib/scoring/`.

## 3. AI-generated / AI-assisted code
Practically all code was AI-assisted, under human architecture (PLAN.md) and review.

## 4. Open-source libraries
Next.js, React, Tailwind CSS, Recharts, Leaflet, react-leaflet, OpenStreetMap tiles, zod, openai (npm), Supabase (`@supabase/supabase-js`), lucide-react, clsx, tailwind-merge, vitest, tsx.

## 5. Data policy
See PLAN.md §2.4. Demo artists, labels (except Global Records), organizers, events, campaigns and offers are **fictional** and marked „Date demonstrative”. Radar profiles contain only public professional info (stage name, genres, public appearances with source URL). No photos of real people; avatars are initials. Fees are estimates.
