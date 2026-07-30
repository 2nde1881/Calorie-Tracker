# 2026-07-30 — Product design pass (Ralph Loop + frontend-design)

Took the working tracker from "functional prototype" to something that reads as
a real product. Run as a Ralph Loop (3 iterations, completion promise
`DESIGN COMPLETE`), with the `frontend-design` skill setting the aesthetic
direction up front and verifying each round against screenshots.

## What Ralph found

**Iteration 1 — the app had no point of view.**

Everything was default Tailwind `zinc` on Geist. It looked like the starter
template it grew out of, and nothing on the page told you what mattered most.
Concretely:

- No goal, so the calorie total was a number with nothing to mean anything
  against. "1,242 calories" is trivia; "758 remaining" is information.
- No macro targets — three grams figures with no denominator.
- A flat, ungrouped log. Twelve rows in logging order, no sense of the day's
  shape.
- The food picker rendered all 25 catalog items flat, ~700px tall, burying the
  log below the fold.

**Iteration 1 also surfaced two real bugs, both caught by screenshot rather
than by the type checker:**

1. **The gauge fill was invisible.** The segment container was
   `absolute inset-y-0 left-0` with no width — an absolutely positioned box
   shrinks to fit, so the segments' percentage widths resolved against zero.
   The build passed, lint passed, and the centrepiece of the design rendered as
   an empty track. Fixed with `inset-0` + `shrink-0` on the segments.
2. **Meal shading was keyed to the wrong thing.** Segment opacity was assigned
   per meal type (`snack: 0.44`), so a day of nothing but snacks drew one ghost
   bar at 44%. Now the step is applied by *position among the meals actually
   present*, and the range stops at 0.72 — past that a fill stops reading as
   filled.

**Iteration 2 — hierarchy and polish.**

- Two stacked tracked-caps labels ("TODAY'S LOG" over "BREAKFAST") flattened
  the hierarchy; neither won. Promoted the section to a real heading.
- Four empty meals drew four dashed boxes — four holes in the page. Replaced
  with a quiet `+` line at a fraction of the weight.
- `FoodCard` had inverted hierarchy: the calorie figure outweighed the food
  name, though you scan that grid looking for a food.
- Disabled primary buttons used `opacity-40` on brand teal, which reads as a
  rendering fault rather than "not yet". Now a flat neutral.
- Meal pills wrapped on a phone, orphaning "Snacks". Now a four-up grid.
- Replaced the default Next.js favicon with a branded `icon.svg`.

**Iteration 3 — verification only.** No further changes were warranted.

## What was improved

Features added: daily calorie goal with a green/amber/red progress gauge; macro
breakdown against per-macro targets; meal categories with grouped entries and
per-meal totals; a sticky header with wordmark and date; card-style entries; a
goal editor.

The design direction is documented in `CLAUDE.md` under "Design system". The
load-bearing decision: **the status ramp owns green, amber, and red, so the
brand colour cannot be any of them.** That single constraint pushed the palette
to deep teal and off the AI-default looks (cream/serif/terracotta;
near-black/acid-green; broadsheet hairlines) the design skill warns about.

The signature element is `DayGauge` — the day's budget as one measured strip,
coloured by status but segmented by meal, so "how much is left?" and "what used
it up?" are answered in one glance. It scales to `max(goal, consumed)`, so going
over slides a goal marker in from the right rather than clipping.

Structural change worth noting: goals are stored in a **cookie**, not SQLite.
They're a personal setting rather than shared data, and reading them
server-side in `page.tsx` means the gauge renders against the real target on
first paint. `saveGoals` is a Server Action because Next 16 only permits
cookie writes from a Server Function or Route Handler.

## How the design skill verified quality

Each iteration ended in a screenshot pass rather than a self-assessment. Both
bugs above were invisible to `npm run build` and `npm run lint` — both passed
clean while the gauge rendered empty. Verified:

| Check | Result |
|---|---|
| Desktop (1280px) and mobile (390px) | Pass — no horizontal scroll, pills stay one row |
| Dark mode (`prefers-color-scheme`) | Pass — full token override, no unstyled surfaces |
| Green / amber / red gauge bands | Pass — verified at goals of 2000, 1500, 1200 |
| Over-goal | Pass — label flips to "Over by", marker slides in |
| Whole-day empty state | Pass — single invitation, not four empty slots |
| Goal editor round-trip | Pass — dialog → Server Action → cookie → gauge |
| AI text path end-to-end | Pass — estimate → confirm → lands in chosen meal |
| Keyboard focus | Pass — 2px brand outline via global `:focus-visible` |
| `prefers-reduced-motion` | Honoured globally |

`npm run lint` and `npm run build` are clean. One lint rule
(`react-hooks/set-state-in-effect`) rejected resetting the goal draft inside an
effect; switched to React's documented adjust-state-during-render pattern.

## Known gaps

- Still no quantity control — every logged food is 1 serving.
- Meal assignment for AI results applies to the whole batch, not per item.
- `role="meter"` conveys the aggregate; individual segments are only labelled
  by `title`.
- Deployment is blocked on `better-sqlite3` writing to local disk (see
  "Next steps" in `CLAUDE.md`).
