# EchoVerse — HACKSTAGE 2026

A web platform that connects **artists**, **record labels** and **event organizers** in Romania, with an AI agent inside the artist account that analyses offers and drafts replies the artist can edit before sending.

Live: https://hackstage-flax.vercel.app

**The full build plan is in [`PLAN.md`](PLAN.md) — it is the single source of truth.**

## Run locally
```bash
npm install
cp .env.example .env.local   # optional: add OPENAI_API_KEY for live AI
npm run dev                  # http://localhost:3000
```
On the landing or login page, use the **demo buttons** (Sign in as artist / label / organizer). Demo password: `DEMO_PASSWORD` (default `soundbridge-demo`).

| Command | What it does |
|---|---|
| `npm run dev` | dev server |
| `npm run preview` | production build + server: use it to judge speed (`dev` compiles each route on first visit) |
| `npm run build` | production build (must pass before merging) |
| `npm run lint` | ESLint |
| `npm test` | vitest (scoring + matching on seed data) |

## Current state
- **Data:** Supabase when `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set; otherwise an in-memory store with the demo data (resets on restart). All code goes through `src/lib/db` (`getDb()` to read, `insertRow`/`updateRows`/`upsertRow` to write), so both modes behave the same.
- **Radar:** real artists go in `data/radar/verified/artists.json` (and `global_records_roster.json`); they are loaded automatically at startup.
- **AI:** works without a key (deterministic fallbacks). With `OPENAI_API_KEY`, the report, match summaries, offer request, offer explanation and reply drafts come from OpenAI and are cached.

## Supabase setup
1. Create a Supabase project. In **SQL Editor**, run `supabase/migrations/0001_schema.sql`, then `0002_rls.sql`.
   If it fails with `column "date" does not exist` (or similar), a table with the same name already existed: run `supabase/reset.sql` first (deletes the EchoVerse tables), then the two files again.
2. In **Project Settings → API**, copy the URL, the `anon` key and the `service_role` key into `.env.local`:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
3. Run `npm run seed`. It creates the 3 demo accounts in Supabase Auth (password = `DEMO_PASSWORD`, default `soundbridge-demo`) and loads all demo data. Safe to run again.
   Before a presentation, `npm run seed -- --reset-demo` also deletes the threads, messages, applications, events and campaigns that rehearsals added to the demo accounts.
4. On Vercel, add the same 3 variables plus a long random `SESSION_SECRET` (**Settings → Environment Variables**), enabled for **Production**, and redeploy.
   Team-level (**Shared**) variables only reach the app once they are linked to this project. `NEXT_PUBLIC_*` values are baked in at build time, so only a deploy built after saving them picks them up.
5. Open `/api/health` on the deployed site: it should say `"database":"supabase"` and `"database_ok":true`. It shows only which settings are present, never their values.

The server uses the service role only after checking the session cookie (PLAN.md §14 fallback). The `service_role` key must never reach client code.

## Stack
Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · Recharts · Leaflet + OpenStreetMap · zod · OpenAI · vitest · (Supabase, Vercel)

## Workflow: issue → PR → main
1. Pick an issue assigned to your role (`B1`, `B2`, `UI`, `RADAR`).
2. Create a branch with your role prefix: `b1/…`, `b2/…`, `ui/…`, `radar/…` (e.g. `ui/12-landing-page`).
3. Respect file ownership (PLAN.md §10). Need a change in someone else's files → `CHANGE_REQUESTS.md`.
4. Before opening the PR: `npm run build`, `npm run lint` and `npm test` must pass.
5. Open a PR into `main` with `Closes #<issue>` in the description. Small PRs, merged often.
6. **`main` must always build.**
