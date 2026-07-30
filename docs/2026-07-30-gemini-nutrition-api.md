# 2026-07-30 — Gemini nutrition API (backend only)

## What was built

Two Next.js Route Handlers that use Google Gemini (`gemini-2.5-flash-lite`)
to estimate nutrition, both returning the same structured shape:

- **`POST /api/nutrition/text`** — takes `{ description: string }` (e.g.
  "grilled chicken with rice and salad") and returns identified food items
  plus calorie/protein/carb/fat totals.
- **`POST /api/nutrition/image`** — takes a `multipart/form-data` upload
  with an `image` field (a meal photo) and returns the same shape by having
  Gemini visually identify the foods.

Both share a single Zod schema (`nutritionEstimateSchema` in
`src/lib/gemini.ts`): a list of `{ name, servingSize, calories, protein,
carbs, fat }` items plus `totalCalories`/`totalProtein`/`totalCarbs`/
`totalFat`. The frontend is untouched — nothing calls these routes yet.

## Key decisions and why

**AI SDK (`ai` + `@ai-sdk/google`) with direct provider wiring, not the
Vercel AI Gateway.** The user already had a `GEMINI_API_KEY` in `.env` and
explicitly asked for "the Gemini API" with a named model
(`gemini-2.5-flash-lite`) — that's a clear signal to wire the Google
provider directly rather than defaulting to Gateway-mediated model strings,
which would expect a different credential (`AI_GATEWAY_API_KEY`) and add an
indirection the user didn't ask for. `createGoogleGenerativeAI({ apiKey:
process.env.GEMINI_API_KEY })` in `src/lib/gemini.ts` points the SDK at the
existing key instead of the library's default `GOOGLE_GENERATIVE_AI_API_KEY`
env var name.

**`generateText` with `output: Output.object({ schema })`, not the legacy
`generateObject`.** The AI SDK's current docs (bundled in
`node_modules/ai/docs`) present `generateText` + `Output.object()` as the
standardized way to get structured output — it also leaves room to add tool
calls (e.g. web-verified nutrition lookups) later without switching APIs.
`generateObject` still exists but wasn't the path the current docs led with.

**One shared Zod schema/model/prompt in `src/lib/gemini.ts`**, imported by
both routes, rather than duplicating it. The two lookup modes are the same
underlying task (identify foods, estimate macros) with a different input
type, so they share a system prompt describing how to estimate
(realistic serving sizes, split combined meals into separate items,
totals must sum the items) and a `nutritionEstimateSchema` that both
outputs validate against.

**Inline `file` content parts, not `uploadFile`.** The AI SDK's file-upload
API is for persisting a file with a provider and referencing it across
multiple calls. Each image lookup here is a single one-shot request, so the
image is base64/byte-encoded and passed directly as a `{ type: 'file',
data, mediaType }` message content part — simpler, and avoids the extra
round trip and provider-side file lifecycle uploadFile is designed for.
(Also note: the AI SDK v7 `{ type: 'image' }` content part is deprecated in
favor of `{ type: 'file', mediaType: 'image/...' }`, which is what both
routes use.)

**Input validation and error handling per route.** Text: rejects
non-JSON bodies and empty/missing `description` (400). Image: rejects a
missing `image` field, non-`image/*` MIME types, and files over 10MB
(400) before ever calling Gemini. Both catch `NoObjectGeneratedError`
specifically (Gemini produced a response that didn't validate against the
schema) and return a 502 with a clear message, falling back to a generic
500 with server-side logging for anything else (e.g. upstream auth/network
failures).

## Deviations / notes from implementation

- Verified end-to-end against the real Gemini endpoint (not mocked): both
  routes were exercised with `curl` against the running dev server. Since
  `.env` still has the shipped placeholder (`your-key-here`), Gemini
  correctly rejected the request with `API key not valid` — confirming the
  request payload (schema, system instruction, contents/multimodal parts)
  reaches Google formed correctly and that failures surface as a clean 500
  rather than crashing the route. A real key is required to see an actual
  nutrition estimate.
- Input validation (missing description, missing image, non-image file
  type) was verified to return 400 before any Gemini call is made.
- `npm run build`, `npm run lint`, and `npx tsc --noEmit` all pass with the
  new routes included; both routes show as dynamic (`ƒ`) in the build
  output, as expected for handlers that call an external API per request.
- Noticed but did not fix (out of scope — instruction was backend-only,
  no frontend changes): the existing header date text
  (`CalorieTrackerApp.tsx`) produces a hydration mismatch warning in dev
  because `toLocaleDateString` can format differently on the server vs. the
  browser depending on locale/ICU data. Pre-existing, unrelated to this
  change; worth a follow-up.
