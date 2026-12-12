# SoundBridge — HACKSTAGE 2026

A web platform that connects **artists**, **record labels** and **event organizers** in Romania, with an AI agent inside the artist account that analyses offers and writes replies in the artist's own voice.

**The full build plan is in [`PLAN.md`](PLAN.md) — it is the single source of truth.**

## Stack
Next.js (App Router, TypeScript) · Tailwind + shadcn/ui · Supabase · OpenAI · Recharts · Leaflet · Vercel

## Workflow: issue → PR → main
1. Pick an issue assigned to your role (`B1`, `B2`, `UI`, `RADAR`).
2. Create a branch with your role prefix: `b1/…`, `b2/…`, `ui/…`, `radar/…` (e.g. `ui/12-landing-page`).
3. Respect file ownership (PLAN.md §10). Need a change in someone else's files → `CHANGE_REQUESTS.md`.
4. Before opening the PR: `npm run build` and `npm run lint` must pass.
5. Open a PR into `main` with `Closes #<issue>` in the description. Small PRs, merged often.
6. **`main` must always build.**
