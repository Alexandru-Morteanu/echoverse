# SoundBridge — HACKSTAGE 2026

A web platform that connects **artists**, **record labels** and **event organizers** in Romania, with an AI agent inside the artist account that analyses offers and writes replies in the artist's own voice.

**The full build plan is in [`PLAN.md`](PLAN.md) — it is the single source of truth.**

## Run locally
```bash
npm install
cp .env.example .env.local   # optional: add OPENAI_API_KEY for live AI
npm run dev                  # http://localhost:3000
```
On the landing or login page, use the **demo buttons** (artist / casă de discuri / organizator). Demo password: `DEMO_PASSWORD` (default `soundbridge-demo`).

| Command | What it does |
|---|---|
| `npm run dev` | dev server |
| `npm run build` | production build (must pass before merging) |
| `npm run lint` | ESLint |
| `npm test` | vitest (scoring + matching on seed data) |

## Current state
- **Data:** an in-memory store (`src/lib/db/store.ts`) seeded with the fictional demo data from PLAN.md §6.3 (`src/lib/db/seed-data.ts`). It resets on every server restart. `queries.ts` and `actions/*` already have the §7 signatures, so moving to Supabase only changes their bodies. The SQL is ready in `supabase/migrations/`.
- **Radar:** real artists go in `data/radar/verified/artists.json` (and `global_records_roster.json`); they are loaded automatically at startup.
- **AI:** works without a key (deterministic fallbacks). With `OPENAI_API_KEY`, the report, match summaries, offer request, offer explanation and voice reply come from OpenAI and are cached.

## Stack
Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · Recharts · Leaflet + OpenStreetMap · zod · OpenAI · vitest · (Supabase, Vercel)

## Workflow: issue → PR → main
1. Pick an issue assigned to your role (`B1`, `B2`, `UI`, `RADAR`).
2. Create a branch with your role prefix: `b1/…`, `b2/…`, `ui/…`, `radar/…` (e.g. `ui/12-landing-page`).
3. Respect file ownership (PLAN.md §10). Need a change in someone else's files → `CHANGE_REQUESTS.md`.
4. Before opening the PR: `npm run build`, `npm run lint` and `npm test` must pass.
5. Open a PR into `main` with `Closes #<issue>` in the description. Small PRs, merged often.
6. **`main` must always build.**
