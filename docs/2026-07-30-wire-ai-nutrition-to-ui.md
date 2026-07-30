# 2026-07-30 — Wiring the AI nutrition routes into the UI

## What was built

The two Gemini nutrition routes added earlier the same day were backend-only;
nothing in the app called them. They are now the second and third of three
ways to add food:

- **Quick add** — unchanged. `FoodPicker`/`FoodCard` over the static 25-food
  catalog, one click = one serving.
- **Describe a meal** — a textarea posting to `POST /api/nutrition/text`.
- **Photo** — a file picker (`accept="image/*"`, so mobile offers the
  camera) that shows a local preview of the chosen image and posts it to
  `POST /api/nutrition/image`.

New components: `AddFoodPanel` (the tab shell), `TextLookupForm`,
`PhotoLookupForm`, `NutritionResults` (the shared confirm step), plus two
small primitives, `Spinner` and `ErrorNotice`. New modules:
`src/lib/api-client.ts` (browser-side fetch + error wording) and
`src/lib/nutrition.ts` (the Zod schema and a `NutritionItem` → `Food`
converter, split out of `gemini.ts`). New server action: `addLogEntries`,
backed by `insertLogEntries` in `src/lib/db.ts`.

Both AI paths converge on `NutritionResults`: one checkbox per identified
food, all checked by default, with live "Selected: N cal · P/C/F" totals and
Discard / "Add N to log" buttons. Confirming writes every selected food to
the same `log_entries` table quick add uses, so all three paths persist
identically.

## Key decisions and why

**Three tabs, not three stacked inputs.** `AddFoodPanel` renders a
`role="tablist"` switcher (Quick add / Describe a meal / Photo) and shows one
input at a time. Stacking a textarea and an upload dropzone above the
existing 25-card grid would have pushed `DailyLog` — the thing the user
actually came to look at — well below the fold on a phone. Tabs also frame
the three paths as one feature ("add food") rather than three unrelated
widgets, and only one of them can be mid-request at any moment, which keeps
the loading and error states unambiguous.

**A shared confirm step, and no auto-logging.** The obvious shortcut is to
take Gemini's answer and write it straight to the log. That was rejected:
these are estimates, and the app's only correction mechanism is removing a
row and re-adding it — there is no edit. Auto-logging a four-item photo
result the user disagreed with would mean four removals to undo. So
`NutritionResults` sits between the estimate and the database for both
paths, and a photo that returns five foods lets the user keep three of them.
The alternative of a single all-or-nothing "Add these" button was rejected
for the same reason: photos routinely surface a garnish or a drink the user
doesn't want counted.

**One `NutritionResults` for both paths rather than a confirm step per
form.** The two lookups differ only in their input; the output shape is
identical (`nutritionEstimateSchema`), so the review UI is genuinely the same
component. `TextLookupForm` and `PhotoLookupForm` are consequently near-twins
by design — same `isLoading`/`error`/`estimate` triple, same
spinner/error/results tail — differing only in how they collect input and in
their loading copy ("Asking Gemini…" vs "Looking at your photo…"). Factoring
that shared tail into a fourth wrapper component was considered and rejected
as indirection that would obscure two very short files.

**`addLogEntries` as a batch action, not a loop over `addLogEntry`.**
Confirming a multi-item estimate is conceptually one user action, so it is
one `db.transaction` (`insertLogEntries`) and one `revalidatePath("/")`.
Looping the single-entry action would have meant N round trips, N
revalidations, and a partially-written log if the third of five failed.

**Server-side sanitization in `addLogEntries` even though the data came from
our own route.** `sanitizeNumber` clamps non-finite/negative macros to 0,
`sanitizeText` trims and caps names at 120 chars, and `MAX_BATCH_SIZE = 20`
bounds the write. A Server Action is a public endpoint — the arguments are
whatever the client sends, not necessarily what our UI sent — and the values
originate from a language model either way. Trusting the shape because Zod
validated it inside the route handler would misplace the trust boundary.

**Splitting `src/lib/nutrition.ts` out of `src/lib/gemini.ts`.** Client
components need the estimate type and the item → `Food` conversion;
`gemini.ts` constructs the provider with `process.env.GEMINI_API_KEY` and
must never be reachable from a client component's import graph. The
schema/type/converter therefore live in a client-safe module and `gemini.ts`
re-exports them, so the routes still have a single import site while
`NutritionResults` can import the converter directly.

**`src/lib/api-client.ts` centralizes fetching and error wording.** Both
routes already answer with `{ error }` and human-readable text on failure, so
the client surfaces the server's own message on a non-2xx rather than
inventing a second vocabulary; only network failures ("Couldn't reach the
server…") and unparsable responses get client-authored copy. The image guards
(`image/*`, 10MB) are duplicated here deliberately — the route still enforces
them, but checking locally means an obviously wrong file never costs an
upload. Both forms behave identically because neither contains any error
logic of its own.

## Model change: `gemini-2.5-flash-lite` → `gemini-3.5-flash-lite`

A real API key was supplied partway through verification, which immediately
surfaced a problem the placeholder key had been masking. With a valid key the
error changed from "API key not valid" to:

> This model models/gemini-2.5-flash-lite is no longer available to new
> users. Please update your code to use a newer model.

The pinned model chosen in the backend entry is retired for newly issued
keys. Worth noting for the future: `gemini-2.5-flash-lite` still appears in
the key's own `ListModels` response, so enumerating available models is not
sufficient to tell whether a model is usable — only an actual call is.

`src/lib/gemini.ts` now pins `gemini-3.5-flash-lite`, the current model in the
same fast/cheap lite tier, which nutrition estimation (a short, well-bounded
task) does not need to exceed. The `gemini-flash-lite-latest` alias was
considered — it would have auto-migrated past exactly this breakage — and
rejected because a silently changing model would change estimates underneath
the user with no signal; an explicit failure that prompts a deliberate bump is
preferable for a pinned dependency. A comment at the pin records the symptom
and the `ListModels` command so the next person hitting a retirement doesn't
have to rediscover it.

## Follow-up: the upload control was undiscoverable

First real use of the finished UI produced the report "there's no option to
upload the photo" — and the reporter was right about what they saw, even
though every code path worked. Two affordance failures compounded:

1. **The tab bar didn't look like a control.** Inactive tabs were pale grey
   text (`text-zinc-500`) on the same white surface as the card behind them,
   with no track, border, or separator. On load the page shows the Quick add
   grid, so "Photo" read as a static label and the entire photo feature was
   invisible. Fixed by making it a proper segmented control: an inset grey
   track (`bg-zinc-100`) with the active tab raised as a white chip
   (`bg-white shadow-sm ring-1`), so unselected tabs visibly sit *in* a
   switch.
2. **The dropzone didn't look like a button.** A dashed box containing only
   centred grey text is the standard visual idiom for an *empty state
   message*, not a target. Fixed with an upload icon and a solid
   button-styled "Choose a photo" call to action inside it; the whole box
   remains the click target, so this is presentation-only.

Worth recording because the debugging instinct was wrong at first: the
absence of any `Nutrition image lookup failed` line in the server log was
read as "the request never got sent", which was true but incidental — the
user had never reached a state where a request *could* be sent. Verification
had covered every path except whether a first-time user could find the
entry point, because every test drove the tab by `role="tab"` selector rather
than by looking at the page.

## Follow-up: iPhone photos were rejected before any request

With the control now findable, uploads still did nothing. Cause: both guards
tested `file.type.startsWith("image/")`, but **`File.type` is supplied by the
OS, not read from the file**, and Windows has no registered MIME mapping for
`.heic` — so an iPhone photo arrives with `type: ""` and was rejected client
side as "not an image" before any request left the browser. That is why the
server log stayed empty through every failed attempt. Two further
consequences of the same root cause: `image/*` in the `accept` attribute
greys those files out in the Windows file dialog, and `mediaType: image.type`
would have forwarded an empty string to Gemini even if validation had passed.

`src/lib/image.ts` now owns the rules, shared by the browser guard and the
route so they cannot drift: `resolveImageMediaType(name, type)` trusts a
real `image/*` type and otherwise falls back to the extension (jpg, jpeg,
png, webp, gif, heic, heif), returning null only for genuine non-images.
`MAX_IMAGE_BYTES` moved there too — it had been declared separately in both
files with a comment asking them to be kept in sync, which is the same class
of bug waiting to happen.

Separately, Chrome and Firefox cannot decode HEIC in an `<img>`, so even a
successful pick rendered a blank preview box. `PhotoLookupForm` now catches
the image's `onError` and shows "<filename> selected. Your browser can't
preview this format, but it can still be analyzed" — the upload path is
unaffected, only the local preview is.

Verified: a file named `IMG_4821.heic` sent with an empty content type now
passes validation and reaches Gemini (it fails there only because the test
bytes weren't really HEIC), where before it was a 400; a genuine `.txt` is
still rejected with "Uploaded file must be an image."; and a normal PNG still
returns a 200 estimate.

## Follow-up: the file dialog never opened

Even with the control visible and the media-type guard fixed, clicking it
opened no dialog at all. The dropzone was a `<button>` whose handler called
`inputRef.current?.click()` — a script-initiated click on a hidden input.
That approach has two silent failure modes that are indistinguishable from a
dead button: the optional chaining does nothing if the ref isn't attached,
and a script-initiated `.click()` on a file input can be blocked outright in
embedded or sandboxed browser frames, where only a genuine user gesture on
the input counts.

Both the dropzone and "Choose a different photo" are now `<label htmlFor>`
elements tied to the input's `useId()`. The native label→input association
opens the picker with **no JavaScript involved**, so it cannot be defeated by
either failure mode, and it comes with keyboard access and a proper
accessible name for free (the input now reports the label's text). The input
carries `disabled={isLoading}` so clicks are genuinely inert mid-lookup
rather than merely looking that way, since a label has no `disabled`
attribute of its own. `inputRef` survives only to clear `.value` on reset.

The general lesson, and the reason this took three passes: every automated
check drove the input with Playwright's `setFiles`, which injects files
directly and **never opens the real dialog**. The one step that was broken
was the one step the test harness structurally could not exercise.

## Deviations / notes from implementation

- Verified in a real browser against the running dev server, not just by
  typecheck: quick add → hard refresh → row still present; remove → hard
  refresh → row still gone.
- **Verified against live Gemini** once the real key was in place. Text tab:
  "a chicken shawarma wrap with garlic sauce and a handful of fries" returned
  three correctly decomposed items (wrap 650 cal / garlic sauce 150 /
  fries 312, against a selected total of 1112 cal); unchecking the sauce moved
  the button to "Add 2 to log"; after a hard refresh exactly the two confirmed
  foods were in the log and the sauce was absent. The image route was
  exercised over real multipart upload and returned a valid 200 estimate,
  proving transport → vision → structured output end to end — though the only
  image available in-repo was an app screenshot, not a meal, so the *quality*
  of photo identification is unverified (Gemini confabulated "Avocado Toast"
  from a UI screenshot, which is the expected behaviour of a model asked to
  find food in a picture with none). A genuine meal photo is still the one
  untested input.
- Before the key arrived, the same flows were verified with both route
  handlers temporarily short-circuited to a hardcoded three-item estimate;
  those stubs were reverted and `grep` confirms no marker remains in `src/`.
  The pre-key run also confirmed the failure path: `ErrorNotice` reading
  "Failed to estimate nutrition. Please try again." with a working "Try
  again", and no unhandled promise rejection in the console — only the
  expected 500 resource log.
- Test rows created during those walkthroughs were removed through the UI
  afterward, which incidentally re-verified deletion of AI-sourced entries.
- The generic "Failed to estimate nutrition" copy is right for users but hides
  the cause from whoever is debugging — the retired-model failure was
  indistinguishable from an auth failure in the browser and only became clear
  from the server log. Both routes do `console.error` the real error, so the
  information is there; `CLAUDE.md` now points at
  `.next/dev/logs/next-development.log` as the first place to look.
- `npx tsc --noEmit`, `npm run lint`, and `npm run build` all pass; both
  nutrition routes still build as dynamic (`ƒ`).
- Everything logs as exactly 1 serving — `NutritionResults` has no quantity
  control, so "two eggs" is whatever single serving Gemini described rather
  than a 2× multiplier on one egg. Acceptable because the model is asked to
  estimate the serving it was told about, but a real quantity control is the
  natural follow-up and is now noted in *What's next*.
- Still unfixed and still out of scope: the pre-existing
  `toLocaleDateString` hydration mismatch warning in `CalorieTrackerApp.tsx`,
  flagged in the previous entry. Untouched by this change.
- `CLAUDE.md` was rewritten where it was stale — it had claimed the routes
  were "backend-only for now" and listed wiring them up under *What's next*.
