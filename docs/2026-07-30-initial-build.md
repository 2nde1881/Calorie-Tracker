# 2026-07-30 — Initial build

## What was built

A complete, working single-page calorie tracker:

- Search bar plus an always-visible grid of 25 common foods, each with
  calories, protein, carbs, fat, and serving size.
- One-click quick-add from the grid or a search-filtered subset of it.
- A daily log of everything added today, with a remove ("×") action per
  entry.
- A totals bar showing today's running calorie count plus protein/carbs/fat
  subtotals, updated instantly on add/remove.
- Data persists in a local SQLite database and survives both a browser
  refresh and a full dev-server restart.

Stack: Next.js 16 (App Router, Turbopack) + TypeScript + Tailwind CSS 4 +
better-sqlite3, scaffolded via `create-next-app`.

## Key decisions and why

**better-sqlite3 over Prisma or a JSON file.** The requirement was
explicitly "a local database." better-sqlite3 gives a real embedded SQL
database — a single `.db` file, no external service, no Docker — with a
synchronous API that pairs naturally with Next.js Server Actions (no
async ceremony for what's fundamentally a fast local read/write). Prisma
was considered but rejected as disproportionate ceremony (schema file,
generate step, migration CLI) for what is a single table. A JSON file was
considered too, but it isn't really "a database" (no indexing/querying)
and was a weaker match to the stated requirement.

**Static food catalog, not a DB table.** The 25-food catalog doesn't
change at runtime and needs instant client-side search filtering, so it
lives as a plain TypeScript array (`src/lib/food-catalog.ts`) rather than
round-tripping through SQL. Only the day-to-day log entries — the data
that actually needs to persist and grow — are stored in SQLite.

**Log entries snapshot their macros at log time** rather than storing a
foreign key to the catalog. If the catalog's numbers are ever edited later,
past log entries won't silently change. This also keeps the schema to one
table with no joins.

**Server Actions, not REST API routes.** There is exactly one page and no
external API consumers, so `app/api/*` route handlers would be pure
boilerplate. Server Actions (`src/app/actions.ts`) keep the database
access server-only by construction (better-sqlite3 can never accidentally
end up in client-side JS) and integrate directly with React state.

**`useOptimistic` + `useTransition` for instant feedback.** Adding or
removing a food updates the UI immediately; the actual SQLite write
happens in the background and reconciles the optimistic entry with the
real one (assigning the database-generated id). This avoids any
perceptible lag on every add/remove click.

**Local calendar date, no timezone handling.** "Today" is computed with
`getFullYear/getMonth/getDate` (explicitly not `toISOString()`, which is
UTC and would misdate entries logged near midnight). This is a
single-user, single-machine tool, so there's no multi-timezone concern to
design for — recomputing the date fresh on every server render is enough
to make the log naturally reset on a new day.

**Page marked `force-dynamic`.** During the first production build
(`npm run build`), Next.js statically prerendered `/` by default, which
would have baked in whatever the SQLite log looked like at build time and
never reflected new entries or day changes if the app were ever run with
`next start`. Since the primary requirement is `npm run dev` (always
dynamic in dev mode regardless), this wasn't strictly required — but it
was a real correctness gap for a production build, so `export const
dynamic = "force-dynamic"` was added to `src/app/page.tsx` to guarantee
the page always reads fresh data.

## Deviations / notes from implementation

- `create-next-app` refused to scaffold directly into a folder named
  "Calorie Tracker" (capital letters/spaces aren't valid npm package
  names). Worked around this by scaffolding into a temporary directory
  with a valid name and moving the generated files into the project root,
  preserving the pre-existing `.env` and `.gitignore`.
- This npm installation (npm 11.16) gates native package install scripts
  behind an approval step. `better-sqlite3`'s native binding requires its
  install script to run to build/fetch the compiled SQLite binding, so
  `npm approve-scripts better-sqlite3 sharp unrs-resolver` was run once
  after install to let it (and Next.js's own native deps) build correctly.
- Verified end-to-end in a real browser (not just type-checking/build):
  search filtering, quick-add, live total updates, remove, persistence
  across a browser refresh, and persistence across a full dev-server
  process restart (kill + relaunch) all confirmed working with no console
  errors.
