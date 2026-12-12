# Change requests

Append-only. When you need a change in a file owned by another role (PLAN.md §10), add an entry here and tell the owner.

Format:
```
## YYYY-MM-DD HH:MM — <your role> → <owner role>
File(s): …
Change: …
Why: …
Status: open | done
```

---

## 2026-12-12 — B2 → B1 (contract notes, informational)
File(s): `src/lib/ai/report.ts`, `src/lib/ai/offer.ts`, `src/lib/ai/voice.ts`
Change: AI action results carry an extra `ai: boolean` field (true = text came from OpenAI/cache, false = deterministic fallback). Additive only; the UI uses it to show the „Generat cu AI” marker honestly.
Status: done

## 2026-12-12 — B1 (contract notes, informational)
File(s): `src/lib/actions/claim-internal.ts`, `src/lib/actions/label.ts`
Change: `claimArtistForUser` lives in `claim-internal.ts` (server-only) instead of `claim.ts`, because every export of a `'use server'` file is callable from the browser. `setApplicationStatus` lives in `label.ts` and is used by labels and organizers.
Status: done
