@AGENTS.md

# Nourish — calorie tracker

A single-page web app for logging what you eat today and seeing your calories
and macros against a daily goal. No accounts, no login; the log persists across
refreshes and resets when the calendar date changes.

Three ways to add food, as tabs inside the add panel:

1. **Quick add** — search or tap a food from a built-in list of 25.
2. **Describe** — type what you ate in plain English; Gemini estimates it.
3. **Photo** — upload or take a photo; Gemini identifies every food it sees.

Both AI paths end in the same confirm step, so nothing reaches the database
until you approve it (see "AI nutrition lookup").

## How to run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The core tracker needs no
environment variables; the AI routes require a real `GEMINI_API_KEY` in `.env`
(see "About `.env`"). Other scripts: `npm run build`, `npm start`, `npm run lint`.

## Tech stack

- **Next.js 16** (App Router) + **TypeScript** + **Tailwind CSS v4**
- **better-sqlite3** — embedded local SQLite, no external services. The file is
  created at `db/calorie-tracker.db` on first run and is gitignored.
- **Server Actions** handle all writes — `addLogEntry`, `addLogEntries` (batch,
  for a multi-food AI result), `removeLogEntry`, and `saveGoals`.
- React 19 `useOptimistic`/`useTransition` for instant UI feedback while the
  SQLite write happens in the background.
- **AI SDK** (`ai`) + **`@ai-sdk/google`** — direct Gemini provider wiring.

## Design system

Tokens live in `src/app/globals.css` as CSS custom properties, mapped into
Tailwind via `@theme inline` so utilities like `bg-card` and `text-ink-soft`
follow the light/dark switch automatically.

The direction borrows structure from a printed nutrition panel — graduated rule
weights, tracked-out caps for labels (`.eyebrow`), strict tabular numerals
(`.num`) — over warm paper rather than clinical white.

**One constraint drives the palette:** the calorie gauge must mean something in
green / amber / red, so the brand colour can never be any of those. Hence the
deep teal `--brand`. Macro hues (teal / violet / burnt orange) are likewise
chosen to sit off the status ramp, so a full protein bar never reads as a
warning.

**Signature element** — `DayGauge`: the day's calorie budget as one measured
strip, coloured by status but **segmented by meal**, so it answers "how much is
left?" and "what used it up?" in the same glance. The strip scales to whichever
is larger, goal or consumed, so going over slides a goal marker in from the
right edge rather than breaking the drawing.

Type: **Archivo** (display, wordmark, data) + **Instrument Sans** (body/UI).

## Data model

- **Food catalog** — a static array in `src/lib/food-catalog.ts`; it doesn't
  change at runtime, so it isn't stored in the database.
- **Log entries** — the SQLite `log_entries` table, one row per logged food.
  Each row snapshots the food's macros at log time, so editing the catalog later
  never retroactively changes past entries.
- **`meal_type`** — `breakfast` / `lunch` / `dinner` / `snack`, added by a
  migration in `db.ts` that `ALTER TABLE`s rather than recreating. Rows from
  before the column existed default to `snack`.
- **AI-sourced entries** are stored exactly like catalog ones but get a
  synthetic `foodId` of `ai-<slug>-<n>`. `foodId` is descriptive, not a key, so
  collisions are harmless.
- **Goals** live in a cookie (`ct_goals`), not the database — they're a personal
  setting, and reading them server-side in `page.tsx` means the gauge renders
  against the real target on first paint instead of animating off a placeholder.

Every logged food is 1 serving; there is no quantity control in the UI yet.
"Today" is the local calendar date (`YYYY-MM-DD`), recomputed on every page
load. No timezone handling or live midnight timer — intentionally out of scope.

## AI nutrition lookup

Two Route Handlers call Gemini (`gemini-3.5-flash-lite`), both returning the
same Zod-validated shape: a list of identified items (name, serving size,
calories, protein, carbs, fat) plus totals.

- **`POST /api/nutrition/text`** — body `{ "description": string }`
- **`POST /api/nutrition/image`** — `multipart/form-data`, `image` field
  (any `image/*`, max 10MB)

`TextLookupForm` and `PhotoLookupForm` each own their `isLoading` / `error` /
`estimate` state and call the routes via `src/lib/api-client.ts` — the single
place that does the fetch, enforces client-side image guards, and maps failures
to friendly copy. Both render `Spinner` in flight and `ErrorNotice` on failure.

Both hand the estimate to the shared `NutritionResults` confirm step: one
checkbox per food (all checked), live selected totals. **Nothing is written
until the user confirms** — an estimate is a guess, and the only correction is
remove-and-re-add. Confirming calls `addLogEntries`, which writes every selected
food in one transaction and re-sanitizes the model's output server-side
(`sanitizeNumber`/`sanitizeText`, `MAX_BATCH_SIZE = 20`): the estimate is
untrusted input even though it came from our own route.

The Zod schema and `NutritionItem` → `Food` conversion live in
`src/lib/nutrition.ts`, separate from `gemini.ts` so client components can
import them without pulling the API-keyed provider into the browser bundle.

## Folder structure

```
db/                        SQLite file (gitignored, auto-created)
docs/                      Decision log
src/
  app/
    page.tsx               Server Component — reads today's entries + goals
    actions.ts             Server Actions (writes + saveGoals)
    layout.tsx, globals.css, icon.svg
    api/nutrition/{text,image}/route.ts
  components/
    CalorieTrackerApp.tsx  Top-level client component, owns log + goal state
    AppHeader.tsx          Sticky wordmark, date, Goals button, saving state
    DayGauge.tsx           Signature meal-segmented calorie gauge
    MacroMeters.tsx        Protein / carbs / fat against targets
    GoalEditor.tsx         Native <dialog> for editing daily goals
    AddFoodPanel.tsx       Meal picker + tab shell
    MealPicker.tsx         Which meal the next add lands in
    FoodPicker.tsx         Search + capped, scrollable food grid
    FoodCard.tsx           Single food in the picker grid
    TextLookupForm.tsx     "Describe" textarea + example chips
    PhotoLookupForm.tsx    File picker + preview
    NutritionResults.tsx   Shared confirm step for both AI paths
    DailyLog.tsx           Meal-grouped log, or the whole-day empty state
    MealSection.tsx        One meal: header, total, entries or add prompt
    EntryCard.tsx          Card-style log entry with remove
    Spinner.tsx, ErrorNotice.tsx
  lib/
    types.ts               Food, LogEntry, MealType, Goals, Totals
    food-catalog.ts        Static list of 25 common foods
    db.ts                  better-sqlite3 connection, migration, queries
    date.ts                Local (non-UTC) date formatting
    meals.ts               Meal constants, grouping, totals
    goals.ts               Defaults, cookie parsing, green/amber/red status
    nutrition.ts           Client-safe Zod schema + item -> Food
    image.ts               Upload rules: size cap + media-type resolution
    gemini.ts              Server-only model + prompt (holds the API key)
    api-client.ts          Browser fetch + friendly error mapping
```

## About `.env`

`GEMINI_API_KEY` is read by `src/lib/gemini.ts`. Quick add, goals, totals, and
persistence do not depend on it. Without a valid key the two AI tabs still
render, but every lookup fails into the error notice.

**Model availability.** Google retires model IDs, and retired IDs stay visible
in the model list while being closed to new API keys — a new key on
`gemini-2.5-flash-lite` failed with "no longer available to new users", which
surfaces as a generic error. If lookups start failing, read the *server* log
(`.next/dev/logs/next-development.log`) for the real `AI_APICallError` rather
than trusting the UI copy, and list what the key can actually use:

```bash
curl "https://generativelanguage.googleapis.com/v1beta/models?key=$GEMINI_API_KEY"
```

## Next steps

- **Deploy to Vercel** — needs a hosted database first; `better-sqlite3` writes
  to local disk, which doesn't survive on serverless. Neon Postgres via the
  Vercel Marketplace is the natural swap, behind the existing `db.ts` helpers.
- **Food history charts** — calories and macros over time, once more than one
  day is queryable.
- **User preferences** — beyond goals: units, a custom meal-time schedule, and
  favourite foods pinned to the top of quick add.
- **Barcode scanning** — camera-based lookup against a food database, as a
  fourth tab beside Photo.
- Editable quantities/servings on an existing entry (currently: remove and
  re-add). This would also let the AI confirm step offer a serving count.
- A history view across multiple days, not just today.
