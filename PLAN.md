# Nourish — plan

A daily calorie and macro tracker. Local-first, single user, no accounts.

## What We Built

**The core tracker.** Log what you eat today; see calories and macros against a
daily goal. State persists in a local SQLite file and resets naturally when the
calendar date changes. Writes go through Server Actions with React 19
`useOptimistic`, so the gauge and log update the moment you tap, while the
database write finishes behind them.

**Three ways to add food.**

| Path | How it works |
|---|---|
| Quick add | Search or tap one of 25 built-in foods |
| Describe | Type a meal in plain English; Gemini estimates it |
| Photo | Upload or shoot a plate; Gemini names every food it sees |

Both AI paths converge on one confirm step — per-item checkboxes, live selected
totals, nothing written until you approve. Estimates are guesses, so they get a
gate. The server re-sanitizes every field on the way in, because a value that
round-tripped through the browser is untrusted even though it came from our own
route.

**The day, structured.**

- A calorie goal with a green / amber / red gauge (amber from 85%, red past
  100%).
- Macro targets for protein, carbs, and fat, each with its own meter.
- Meals — breakfast, lunch, dinner, snacks — with grouped entries and per-meal
  totals. The next add is preselected from the clock.
- A sticky header with the wordmark, today's date, and a live saving indicator.
- Card-style entries with macros inline and a remove control.

**The design system.** Tokens in `globals.css`, mapped into Tailwind v4 via
`@theme inline` so every surface follows light/dark automatically. Archivo for
display and data, Instrument Sans for prose. The look borrows the structure of
a printed nutrition panel — graduated rules, tracked-out caps, tabular figures
— without wearing it as a costume.

## What We Improved

Run as a Ralph Loop over three iterations, each verified with the
`frontend-design` skill against real screenshots. Full detail in
`docs/2026-07-30-design-pass-ralph-loop.md`.

**From prototype to product.** The app worked but had no point of view: default
Tailwind `zinc`, default Geist, a flat ungrouped log, and a calorie total with
nothing to mean anything against. A number is trivia until it has a
denominator.

**The constraint that shaped everything.** The gauge has to mean something in
green, amber, and red — so the brand colour can't be any of them. That one rule
pushed the palette to deep teal and away from the three looks AI design
defaults to. Macro hues were then chosen off the status ramp too, so a full
protein bar never reads as a warning.

**The signature.** `DayGauge` draws the day's budget as one measured strip,
coloured by status but segmented by meal — "how much is left?" and "what used
it up?" in a single glance. It scales to `max(goal, consumed)`, so going over
slides a goal marker in from the right edge instead of clipping.

**Two bugs the type checker could not see.** The gauge fill rendered invisible
because its container was absolutely positioned with no width, collapsing every
percentage to zero; and meal shading was keyed to meal type rather than
position, so an all-snacks day drew a ghost bar at 44% opacity. Both passed
`build` and `lint` clean. Screenshots caught them.

**Polish.** Promoted "Today's log" to a real heading so two stacked caps labels
stopped competing. Replaced four dashed empty-meal boxes with quiet `+` lines.
Flipped `FoodCard` hierarchy so the food name leads. Gave disabled buttons a
flat neutral instead of a washed-out brand tint that read as broken. Capped the
food grid so it stopped burying the log. Made meal pills a four-up grid so
"Snacks" stopped orphaning on phones. Swapped the default Next.js favicon for a
branded one.

**Verified:** desktop and mobile, dark mode, all three gauge bands, over-goal,
empty state, goal round-trip, the AI path end to end, keyboard focus, and
reduced motion.

## Future Roadmap

**Deploy to Vercel.** The blocker is storage: `better-sqlite3` writes to local
disk, which doesn't survive serverless. Swap to Neon Postgres via the Vercel
Marketplace behind the existing `db.ts` helpers, then deploy. Goals already live
in a cookie, so they need no migration.

**Food history charts.** Calories and macros over time. The `log_entries` table
is already dated and indexed by date, so this is a query and a view, not a
schema change.

**User preferences.** Beyond goals: metric/imperial units, a custom meal-time
schedule feeding the clock-based default, and favourite foods pinned to the top
of quick add.

**Barcode scanning.** Camera lookup against a food database, as a fourth tab
beside Photo — reusing the same confirm step as the other AI paths.

**Nearer-term, smaller:**

- Editable quantities on an existing entry (currently remove and re-add). Would
  also let the AI confirm step offer a serving count.
- Per-item meal assignment in the AI confirm step, rather than one meal for the
  whole batch.
- A multi-day history view.
- Undo on remove, instead of relying on re-adding.
