# Nourish

A daily calorie and macro tracker. Log what you eat, see it against your goal.
Local-first, single user, no accounts.

Three ways to add food: tap one of 25 built-in foods, describe a meal in plain
English, or photograph your plate — the last two use Gemini to estimate the
nutrition, and neither writes anything until you confirm it.

## Getting started

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

The core tracker — quick add, goals, totals, meal grouping, persistence — runs
with no configuration at all. The two AI tabs need a Gemini API key:

```bash
echo "GEMINI_API_KEY=your-key-here" > .env
```

Without one, those tabs still render but every lookup fails into an error
notice. Get a key from [Google AI Studio](https://aistudio.google.com/apikey).

## Features

- **Daily calorie goal** with a progress gauge that runs green → amber (from
  85%) → red (past 100%). The gauge is segmented by meal, so it shows both how
  much is left and what used it up.
- **Macro targets** for protein, carbs, and fat, each with its own meter.
- **Meals** — breakfast, lunch, dinner, snacks — with grouped entries and
  per-meal totals. The next add is preselected from the time of day.
- **AI nutrition lookup** from text or a photo, with a confirm step you control
  per item.
- Light and dark themes, keyboard accessible, built mobile-first.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · SQLite via
better-sqlite3 · AI SDK with the Gemini provider

Writes go through Server Actions with React 19 `useOptimistic`, so the UI
updates on tap while the database write finishes behind it. The database file
is created at `db/calorie-tracker.db` on first run and is gitignored.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |

## Notes on deploying

This does **not** deploy to a serverless host as-is. `better-sqlite3` writes to
local disk, which doesn't persist on Vercel or similar. Moving to a hosted
database (Neon Postgres, for example) behind the existing helpers in
`src/lib/db.ts` is the first step — see "Next steps" in `CLAUDE.md`.

## Project docs

- `CLAUDE.md` — architecture, data model, and design system
- `PLAN.md` — what was built, what was improved, and the roadmap
- `docs/` — dated decision log
