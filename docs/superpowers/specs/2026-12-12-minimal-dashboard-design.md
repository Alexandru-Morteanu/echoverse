# Minimal dashboard: design

Short design, approved on 2026-12-12.

## Intent

The dashboard pages (artist, label, organizer, inbox) feel busy next to the home page: boxes inside boxes, many coloured pills, decorative icons, a lot of secondary text. The goal is a much more minimal, clean UI in the home page's visual language. Both the look and the amount of content on each page are in scope.

## Goals

- The look changes everywhere through the shared components: no card boxes (no border, no fill), sections separated by space and a hairline. Red is used only for the primary button and the active menu item. Green and orange only for statuses. Pills become grey text. Page titles are big; small labels are uppercase monospace, as in "HACKSTAGE 2026" on the home page. No decorative icons.
- The sidebar is text only, with a small red bar on the active page.
- The busiest pages lose secondary content. For example, an event becomes one line plus one meta line, calendar stat boxes become one text line, the AI report keeps only the summary, and Booking Match drops the five bars per artist.

## Non-goals

- No change to features, routes, data or the demo flow (PLAN.md §4).
- The home page stays exactly as it is.

## Anti-goals

- Hiding the labels the jury must see. "Demo data" and "estimate" stay (PLAN.md §2), only quieter. On a page where every item is demo data, one line at the top replaces the per-item badges.

## Constraints

- Tailwind 4 and the existing tokens. Global tokens do not change, because the home page uses some of them (for example `bg-card` in the demo login buttons). Only component classes change.
- Public pages (artist, event and label profiles, login, register) share the components, so they get the cleaner look too.
- Vlad is changing the same files. Pull right before, then push both stages quickly.

## Approaches

1. **Shared components first, then decluttering page by page (chosen).** One change restyles every page, and per-page cuts stay small and reviewable.
2. A full redesign with new layouts per page. Rejected: much longer, conflicts with ongoing teammate work, and risks the demo flow.
3. Restyle only. Rejected: the user wants less content per page too.

## Stages

1. Shared components: `components/ui/index.tsx` (Button, Card, Badge, form fields, EmptyState, Progress), `shared/page-header.tsx` (PageHeader, StatCard), `shared/badges.tsx`, `shared/app-shell.tsx`. Screenshots go to the user before stage 2.
2. Page by page: events explorer, calendars, artist, label and organizer dashboards, Booking Match card, discover list, campaigns, applications, inbox.

## Left to the builder

Exact spacing and type sizes, and which secondary lines go on pages not listed above, following the same rules.
