---
name: 'Fra tomt til tak'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'Functional core, imperative shell, with ports and adapters at the AI edge'
scope: 'The whole simulator: engine, adviser, view, server function, deployment'
status: final
created: '2026-11-05'
updated: '2026-12-14'
binds: ['FR-1..FR-38', 'NFR-1..NFR-10']
sources:
  - ../../prds/prd-fra-tomt-til-tak-2026-10-31/prd.md
  - ../../prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md
  - ../../prds/prd-fra-tomt-til-tak-2026-10-31/addendum.md
  - ../../ux-designs/ux-fra-tomt-til-tak-2026-10-31/EXPERIENCE.md
  - ../../ux-designs/ux-fra-tomt-til-tak-2026-10-31/DESIGN.md
  - ../../../../01. Admin/tilbakemelding-product-brief.md
  - ../../../app
  - ../../../../02. Arkiv/AI_BYGGplant/server
companions: []
---

# Architecture Spine — Fra tomt til tak

## Design Paradigm

**Functional core, imperative shell, with ports and adapters at the AI edge.** All numbers come from a pure core. Everything with an effect (DOM, WebGL, network, clock, randomness) lives in a thin shell around it. The language model sits behind one port and can be missing.

| Layer | Directory | May do |
|---|---|---|
| **Engine** (core) | `FraTomtTilTak/app/src/engine` | Calculate. No effects. |
| **Adviser rules** (core) | `FraTomtTilTak/app/src/engine/adviser` | Suggestions, warnings, recommendations, as data. |
| **Content** | `FraTomtTilTak/app/src/content` | Norwegian text, prepared answers, formatting of facts. |
| **AI layer** (adapter) | `FraTomtTilTak/app/src/ai`, `FraTomtTilTak/app/api` | Ask the language model for text. Fall back. |
| **View** (shell) | `FraTomtTilTak/app/src/ui`, `FraTomtTilTak/app/src/main.ts` | Hold state, render, draw 3D, run the clock. |

```mermaid
graph TD
  main[main.ts] --> ui[ui: store, surfaces, 3D]
  ui --> ai[ai: port, guard, fallback]
  ui --> content[content: Norwegian text]
  ui --> engine[engine + engine/adviser]
  ai --> content
  ai --> engine
  ai -.mirrors.-> contract[api/_lib/contract.js]
  content --> engine
  server[api: Vercel function] --> contract
  server --> claude[Claude API]
```

Arrows are the only allowed imports. `engine` imports nothing outside itself. `api` imports nothing from `src` (only its end-to-end test does). No code imports from `02. Arkiv/AI_BYGGplant/`.

## Invariants & Rules

### AD-1 — The engine is pure and deterministic [ADOPTED]

- **Binds:** FR-30, NFR-8, all of `src/engine`
- **Prevents:** Results that differ between runs, and tests that need a browser.
- **Rule:** `src/engine` has no DOM, `three`, `fetch`, `Date`, `Math.random`, `localStorage` or `process`, and no imports from `ui`, `ai` or `content`. A test scans the folder and fails on any of these. The same seed, plan and decisions give the same result.

### AD-2 — One seeded stream, drawn once into a fixed table [ADOPTED]

- **Binds:** R15–R17, R25, FR-19, FR-30
- **Prevents:** A choice shifting later draws. v0.5 draws inside `step` and `raise`, so its stream depends on play.
- **Rule:** `drawAll(seed)` runs the mulberry32 generator from v0.5 once at start and returns a `Draws` value with fixed slots, in R15 order: 5 deviations, 4 known risks, 6 reliability draws, then slots appended for later rules. Slots never move. Rules read slots by index; nothing else generates random numbers. An avoided risk keeps its slot. New draws go after the last slot. Engine functions take `Draws`, not a seed, so tests inject the values in the worked examples. The shell picks the seed; `?seed=` sets it for tests and demos.

### AD-3 — Integer units, rounded once per rule [ADOPTED]

- **Binds:** Rules §0, FR-24, FR-31
- **Prevents:** 8.5 rounding to 8, and a budget bridge that does not sum.
- **Rule:** Money is whole NOK, probability is whole percent, and durations are whole weeks at rule outputs with tenths inside a rule. All division that rounds goes through one `roundDiv` helper in `engine/units.ts`; ⌊ ⌋ cases use `floorDiv`. MNOK with decimals exists only in `src/content` formatting. Each rule rounds at its end and not before.

### AD-4 — The building-block model replaces the fixed scenario [ADOPTED]

- **Binds:** FR-3–FR-13, R1–R14
- **Prevents:** Two models of truth, or stories adapting the old hours/crew/rate model to fit the rules.
- **Rule:** The project is derived from `Concept` (floors, system) by R1–R14. The six main parts are the only work breakdown. Targets are derived by R14, not stored. `engine/scenario.ts`, `game.ts`, `simulate.ts`, `events.ts`, `chapters.ts`, `advisor.ts` and their tests are removed, not adapted; see the disposition table. New code never imports them. Seed hunting (`findStory`) is removed: targets are judged in bands (R29).

### AD-5 — Every parameter lives in one data file

- **Binds:** FR-31, S1–S35, R10
- **Prevents:** Magic numbers in rules, so the group can change an estimate without touching code.
- **Rule:** `engine/data/params.ts` holds every S-value keyed by its S-id, and the risk table (R10). `engine/data/references.ts` holds the citable projects from the addendum §2, and only those. A numeric literal in a rule function is a defect, except 0, 1 and 100.

### AD-6 — A run is a pure fold over six parts, and events are fixed at approval

- **Binds:** R16–R24, R34, FR-18–FR-22, FR-34
- **Prevents:** A weekly tick with its own state, forecasts by cloning mutable state, and event sets that shift with decisions.
- **Rule:** `selectEvents(plan, draws)` is decided at approval and depends on nothing else (R17–R19). `replay(plan, draws, policy, upTo?)` folds over the parts in order: apply events at the part's start, ask `policy` for each decision, then compute duration and cost. It returns a `Run` with start and finish per part, cost and events. The forecast (R24) is `replay` with the events cut off after the last decided one. The visible forecast (R34) is the same `replay` with the student's estimates for parts not yet started. Weeks are playback: the shell moves a cursor over the `Run`, `timelineAt(run, week)` gives progress, and the cursor stops at the next undecided event. This replaces the v0.5 `step` loop; only its concepts and values carry over.

### AD-7 — One state, changed only by commands

- **Binds:** All surfaces, FR-6, FR-13, FR-34
- **Prevents:** Copies of figures in the view that drift from the model, and mutation from click handlers.
- **Rule:** `Playthrough` (id, seed, difficulty, stage, draft plan, approved plan, log) is immutable data. `reduce(state, command)` in `engine/playthrough.ts` is the only way to change it, and the store in `ui/store.ts` holds the current value. After approval the plan is frozen and `reduce` refuses plan commands. Stage 1 navigation, playback week, adviser messages and the live flag are `UiState` in the store and never feed a calculation. Figures, warnings, suggestions, forecasts and the debrief are computed by `derive(state)` and never stored. Wall-clock time arrives as `at` on the command and is only written to the log.

### AD-8 — The decision log is the single record

- **Binds:** FR-15, FR-23–FR-29, FR-38, R26–R30
- **Prevents:** The debrief keeping its own counters, or a decision that shows in one place and not another.
- **Rule:** `log` is append-only and written only by `reduce`. Stage 2 decisions exist nowhere else: `replay` reads them from the log. Each entry has time, step or event id, the choice, the adviser's recommendation and any warning. Stage 1 is logged at commit points (leaving a step, using a suggestion, approval), not per slider tick. A warning is logged once, when it first fires. The debrief is a pure function of `plan`, `draws` and `log`.

### AD-9 — Every "what if" is a replay

- **Binds:** FR-22, FR-24, FR-26, FR-28, FR-38, R25–R27, R30
- **Prevents:** A second calculation of cost in the debrief that disagrees with the run.
- **Rule:** The AI path, bridge runs, "right" tests and impact ranking each call `replay` with a different plan or `policy`. The four bridge causes must sum exactly to final minus target, and a test asserts it for many seeds. [ASSUMPTION] When an R30 swap of a stage 1 choice changes the event set, stage 2 decisions are kept for events that still occur and the AI recommendation handles new ones.

### AD-10 — Adviser rules are engine code and return data

- **Binds:** FR-9, FR-14, FR-15, FR-20, FR-22, FR-33, FR-36, R4, R9, R12, R25, R30
- **Prevents:** Warnings that depend on the language model, and logic mixed with Norwegian sentences as in v0.5 `advisor.ts`.
- **Rule:** `engine/adviser` returns records such as `{ kind, ruleId, subject, values, citation? }` and no text. Same input, same output. A citation can only point into `references.ts`. Suggestions are applied only by a command the student triggers (`Bruk forslaget`); no adviser code issues commands.

### AD-11 — The language model only explains

- **Binds:** FR-17, PRD §6
- **Prevents:** A model reply changing the plan or the numbers.
- **Rule:** `src/ai` returns text to the view and has no access to `dispatch` or `reduce`. A reply goes into `UiState` adviser messages and is never parsed into a command, logged as a decision or fed to the engine. The server has no route that takes or returns state changes.

### AD-12 — Prepared answers are the floor, and replies pass a figure guard

- **Binds:** FR-16, FR-17, NFR-1
- **Prevents:** A broken adviser without a key, and model figures that differ from the engine.
- **Rule:** Every question, chip or free text, always gets an answer, with no error shown. `ai/ask.ts` is the one entry point: it returns a model reply, or `nearestPrepared(question, step, facts)` marked `Forberedt svar`. That fallback runs in the client, so it works with no server. Prepared answers are templates filled from engine facts, never literal figures. Before display, `guard(reply, facts)` checks that every number in the reply equals a value in the approved facts; a miss means fallback. Prepared answers pass the same guard in a test. Replies are not streamed to the browser, because a guard cannot take back text already shown.

### AD-13 — The client never holds the key; one small server function does

- **Binds:** NFR-1, NFR-2, FR-17
- **Prevents:** A key in the bundle, the SDK in the client, and client and server drifting apart.
- **Rule:** The server function lives in `FraTomtTilTak/app/api`, inside the app's Vercel Root Directory, and uses the app's `package.json`. `api/_lib/adviser.js` is the only code that reads `FTTT_API_KEY` (from `process.env`) or imports `@anthropic-ai/sdk`. The key never gets a `VITE_` prefix, never reaches `src`, and is never logged; only the status code of a failed model call is logged. Everything under `api/` is plain JavaScript (ESM, types in JSDoc), because Vercel's Node builder cannot use the app's TypeScript 7 (build log 2026-11-03). Helpers and tests sit in `api/_lib`, which Vercel does not route. `api/_lib/contract.js` is the source of the contract below; `src/ai/contract.ts` mirrors it by hand, and the two are kept in step. The model id is `claude-sonnet-5-5`, fixed as `MODEL` in `api/_lib/adviser.js`. The call runs at effort medium (`output_config`), and on a refusal the API's server-side fallback (`FALLBACK_BETA`) may answer with a model Anthropic picks. Code worth keeping from the archive is copied in and adapted, never imported. The status route reports `live: false` with no key, and the POST route answers 503. *Revised 2026-11-25:* was a separate `app/server` package on TypeScript ~5.9.3 reading `ANTHROPIC_API_KEY` and `ADVISER_MODEL`. *Revised 2026-12-14:* the model was `claude-haiku-5-5` until 2026-12-13, when Oskar changed it (Open Question 4); this rule had not followed.

```ts
// GET /api/adviser/status -> { live: boolean }
// POST /api/adviser
interface AdviserRequest {
  v: 1;
  playthroughId: string;
  step: string;                                  // current surface
  question: string;                              // max 500 chars
  history: { role: 'user' | 'adviser'; text: string }[]; // max 6
  facts: { id: string; label: string; value: string }[]; // the approved facts
}
interface AdviserReply { answer: string; basis: string; onTopic: boolean } // 200 only
// Any other status (400, 405, 413, 429, 502, 503, 504) means: use the prepared answer.
```

### AD-14 — Fixed budget per call and per playthrough

- **Binds:** PRD §6, FR-17, EXPERIENCE (adviser thinking)
- **Prevents:** Open-ended cost and a student left waiting.
- **Rule:** The client allows 20 calls per playthrough [ASSUMPTION, from PRD §6], then uses prepared answers. It aborts at 31 s. The server sets the SDK to a 30 s timeout for the whole question with `maxRetries: 0` (8 s and 7 s until 2026-12-13, raised by Oskar after the 3.14 after-run), rejects bodies over 32 KB, and applies an in-memory limit of 20 calls per playthrough id and 60 per `x-forwarded-for` IP per hour. A 429 from Claude is passed on as 429; a timeout gives 504; credits used up (402), a bad key and every other model failure give 502. That limit is best effort, since each function instance has its own memory; the hard cap is the prepaid credit on the Claude account, topped up by hand. Used-up credit gives 402, so the client falls back to prepared answers. The server does not log questions or facts. The client asks the status route once per playthrough, so the no-key path never waits.

### AD-15 — 3D reads state and never changes it [ADOPTED]

- **Binds:** FR-6, FR-18, NFR-4, NFR-5
- **Prevents:** Game logic in the scene, and a playthrough that fails without WebGL.
- **Rule:** `SceneState` is computed by a pure `sceneState(view)` and is the view's only input. `View3d` is `update(SceneState)`, `setActive(on)`, `dispose()` (plus the optional walking calls in the amendment below); it has no callbacks to the shell and imports no engine types beyond what `SceneState` names. Everything animated is presentation time. `three` is loaded lazily, so a failed load or missing WebGL gives the static illustration and the run continues. `describeScene` in `src/content` gives the text alternative from the same `SceneState`. The v0.5 automatic quality drop stays. No camera input is needed to play.
- **Walking mode (amended 2026-12-07, story 4.12):** The student may choose to walk around the site in first person. Walking is presentation: the keys, the pointer and where the student stands live in the view and never reach the engine or the playthrough log. The building, the crew and the events still come from the shell's state, and the event card and its options are the same as without walking. Walking is opt-in and the run never waits for it, so a student who does not walk, and a machine without WebGL, play the same game. Source: Oskar, 2026-12-07; prototype on `/byggeplass.html` (draft PR #101). In the game (story 4.12, 2026-12-09) `View3d` gains four optional calls for it, `canWalk()`, `walk(on)`, `key(code, down)` and `look(dx, dy)`, which the card sends from its own keys and pointer. When walking ends by itself (low quality, the site gone), the view fires `walkend` on its host element for the card. It still never calls the shell. The meetings are shown from the site hut through `SceneState.place: 'hut'` (Oppdrag, Legg frem and stage 3), which the shell sets from the step and stage alone.
- **Orbit, zoom and pick (amended 2026-12-14, R1 follow-up F4, story 7.3):** In stage 2 the student may also turn, tilt and zoom the overview, and click or press Enter on a thing on the site to have it named. Like walking, this is presentation: the camera and the picked thing live in the view and never reach the engine or the playthrough log, and the run never waits for it. `View3d` (`ui/scene/sceneState.ts`) gains optional calls for it: `canOrbit()`, `orbit(dx, dy)`, `zoom(deltaY, factor)`, `orbitKey(key)`, `resetView()`, `viewMoved()`, `pick(x, y)`, `cycle()` and `showLabel(html)`. The card sends them from its own pointer, wheel and keys, and builds the label text from the state it shows; the view still never calls the shell. *Revised 2026-12-14:* the rule above named only `update`, `setActive`, `dispose` and the walking calls.

### AD-16 — UI strings are Norwegian and live in one place

- **Binds:** NFR-6, NFR-9
- **Prevents:** Text scattered through logic, and unexplained terms.
- **Rule:** Student-facing text, including term explanations and prepared answers, lives only in `src/content`. Surfaces take it from there; engine and adviser return codes. Code, comments and documentation are English. Rule, parameter and event ids never show in the UI, except source names in *Grunnlag*.

### AD-17 — Vanilla TypeScript renderers, one mounted form [ADOPTED]

- **Binds:** All of `src/ui`, NFR-5
- **Prevents:** Lost focus and caret on every recompute, and framework creep.
- **Rule:** No UI framework. As in v0.5, surfaces are pure functions from view data to HTML strings, written through `setHtml`, with one delegated listener mapping `data-action` to commands. Input controls are mounted once per step and are not re-rendered while the step is open; only output regions (top bar, consequence table, Gantt, warnings) re-render. The app starts through `mountApp(root, deps)`, with the 3D factory, adviser port, clock and seed source in `deps`. Top-level side effects as in v0.5 `main.ts` are gone. Controls are hand-built in Fluent style, with `DESIGN.md` tokens as CSS custom properties.

### AD-18 — Rules are tests, and rule ids are traceable [ADOPTED]

- **Binds:** FR-31, SM-3, NFR-8
- **Prevents:** Implementation drifting from the group's hand-checked rules.
- **Rule:** Each worked example in rules §4 runs in `engine/worked-examples.test.ts` with values copied from the document and `Draws` injected. A failing example is fixed in the code or, if the rule changes, in the document first. The function implementing a rule has a doc comment starting with its id (`/** R16: … */`), and the test title starts with the id. A test reads `simulation-rules.md` and fails if an `R` id has no test.

### AD-19 — Four test layers

- **Binds:** NFR-8, NFR-10, SM-3, instructor feedback
- **Prevents:** Logic tested through the DOM, and flows tested nowhere.
- **Rule:** (1) Vitest in Node for `engine`, `content`, `ai` with a fake `fetch`, and `api` with an injected client; no network and no key. (2) DOM tests under jsdom, set per file, that drive click flows through `mountApp` with a fake `View3d` and adviser port, one per UX flow, including the no-key path. (3) A manual test plan in `FraTomtTilTak/app/docs/manual-test-plan.md` [ASSUMPTION] for the 3D view, free-text answers and a full playthrough, with results recorded per round (NFR-10). (4) Playwright browser tests in `e2e/`, which start the Vite dev server and drive the real app in Chromium at desktop and phone size: pages load without errors, the playthrough runs, and axe finds no serious or critical accessibility problems (`npm run e2e`, its own CI job). The purity scan from AD-1 runs in layer 1. *Revised 2026-12-14:* `e2e/` was added on 2026-12-07 outside a story (`69e0eed`) and was not named here; the heading said three layers.

### AD-20 — Vercel is the one deployment, and local needs nothing

- **Binds:** NFR-1, NFR-2, SM-4
- **Prevents:** A README that needs a key, and two hosting paths.
- **Rule:** The Vercel project's Root Directory is `FraTomtTilTak/app`. Vercel serves the static Vite build and turns each file in `api/` into a function by its path (`api/adviser/index.js` is `POST /api/adviser`, `api/adviser/status.js` is `GET /api/adviser/status`), so `vercel.json` needs no services or rewrites. `npm install && npm run dev` in `FraTomtTilTak/app` runs the full game on prepared answers: Vite does not run `api/`, so the status route does not answer with `live: true` and the client stays on prepared answers. `FraTomtTilTak/app/.env.example` lists `FTTT_API_KEY` with no value. The key is set in Vercel for Production and Preview. To run the language model locally, `vercel dev` in `FraTomtTilTak/app` runs Vite and the functions together, with the key pulled into the git-ignored `.env.local` by `vercel env pull .env.local --environment=preview`. *Revised 2026-11-25:* was two Vercel services with a rewrite, `npm start` in `server` with a Vite proxy, and the key in Production only. GitHub Pages is dropped: remove `02. Arkiv/ByggAPP-v0.x-specs/.github` and `BASE_PATH`.

## Consistency Conventions

| Concern | Convention |
|---|---|
| Ids | Rules `R16`, parameters `S14`, events `E1`–`E10`, as in the rules document. Main parts `permit`, `ground`, `frame`, `envelope`, `interior`, `handover`. Systems `cast`, `precast`, `steel`, `clt`. Responses `accept`, `reduce`, `transfer`, `avoid`. |
| Files | camelCase `.ts`, test beside the code as `name.test.ts`. One rule group per engine file. |
| Commands | Plain objects with `type` in camelCase (`setFloors`, `approvePlan`, `decideEvent`) and `at`. |
| Display numbers | Only `src/content/format.ts` formats: MNOK with 1 decimal and a comma, `uke 67`. Tests compare integers in the engine, text at the surface. |
| Bands | R29 labels only: *På mål*, *Litt over*, *Klart over*. No pass or fail wording. |
| Errors | The engine throws only on programmer error (an unknown id). Bad input is a warning record, not an exception. The student never sees an error message. |
| Decision-log file | One UTF-8 CSV with BOM and `;` separators, one row per entry, built by a pure function. |
| Privacy | No analytics, cookies or storage. A leave-page prompt, no resume. Free-text questions go to the server; nothing else leaves the browser. |
| UX authority | `EXPERIENCE.md` and `DESIGN.md` bind behaviour and look. The spine decides only where they name architecture. |

## Stack

| Name | Version |
|---|---|
| TypeScript, app | 7.0.2 |
| Server function | Plain JavaScript (ESM, JSDoc types) in `api/` |
| Vite | 8.3.5 |
| Vitest | 5.0.5 |
| three | 0.186.1 |
| @types/three | ^0.186.0 |
| jsdom [ASSUMPTION] | 31.0.0 |
| @anthropic-ai/sdk | ^1.14.0 |
| Claude model | `claude-sonnet-5-5` at effort medium, with the server-side fallback on a refusal, fixed in `api/_lib/adviser.js` (`claude-haiku-5-5` until 2026-12-13) |
| Node, functions and CI [ASSUMPTION] | 22.x |
| Hosting | Vercel: static build plus functions from `api/` |

## Structural Seed

```text
FraTomtTilTak/app/
  src/
    engine/
      data/        params.ts, references.ts
      adviser/     suggest, warn, recommend, closeness
      debrief/     bridge, trust, goals, bands, impact
      units, draws, concept, risks, targets, events, replay, playthrough, derive
    content/       no.ts, terms, prepared answers, facts, describeScene, format
    ai/            contract, ask, guard, prepared
    ui/            store, dom (setHtml), frame, adviserWindow, gantt
      surfaces/    start, meeting, concept, schedule, risk, present, execution, debrief
      scene/       view3d, sceneState, world, props, cast
    main.ts        mountApp(root, realDeps)
  api/
    adviser/       index.js (POST), status.js (GET)
    _lib/          contract, adviser, prompt, ratelimit, tests
  docs/            manual-test-plan.md
```

**Added after the seed (recorded 2026-12-13).** The seed above is the plan of 2026-11-05. The table lists the modules the stories added later, each in the layer the seed gives it. None of them changes a decision above; where the text of a decision now lags behind the code, the pull request that recorded this table says so.

| Module | What it holds | Story | Governed by |
|---|---|---|---|
| `engine/options.ts` | Event options with their effect for `replay`, and the adviser records for R20, R21 and R32 | 4.3, 4.4 | AD-6, AD-10 |
| `engine/adviser/record.ts` | The shared shape of suggestion and warning records | 3.1, 3.2 | AD-10 |
| `engine/adviser/aiPath.ts` | A plan replayed with R25's pick at every event: bridge run 3 on the student's plan, AI-veien on the reference plan | 4.5, 5.1, 7.6 | AD-9, AD-10 |
| `engine/adviser/ownPlan.ts` | AI-veien, the opponent's own run on the R14 reference plan, and its visible forecast at the student's week | 7.5, then 7.6 | AD-9, AD-10 |
| `engine/debrief/planActual.ts` | Plan against actual per part, milestone and warning | 5.5 | AD-8, AD-10 |
| `engine/debrief/outcome.ts` | The result against the approved plan, its bands and the outcome (good, mixed, bad) | 7.7 | AD-8, AD-10 |
| `engine/debrief/types.ts` | The debrief's data shape; types only | 5.4 | AD-8 |
| `content/*.ts` | One file per surface instead of one `no.ts`; among them `goals.ts` (the four learning goals, start and end), `parts.ts` (the six part names), `scene.ts` (`describeScene`, captions and pick labels), `callOut.ts`, `measure.ts` and `walk.ts` | 2.x–7.x; goals 7.9, parts 7.14 | AD-16 |
| `ai/facts.ts` | The approved facts per step, stage 2 and the debrief (the seed put facts in `content`) | 3.5, 3.14, 7.4, 7.16 | AD-12 |
| `ai/calc.ts`, `api/_lib/calc.js` | Rådgiver's calculator: the server runs it for the model's tool, the client computes each result again before the guard accepts it | 3.15 | AD-12, AD-13 |
| `ai/termFacts.ts` | The game's term explanations as facts for the model | 3.16 | AD-12, AD-16 |
| `ui/app.ts`, `ui/adviser.ts` | `mountApp`, and the adviser wiring moved out of it (retro B3) | 1.6, 3.3–3.9 | AD-11, AD-17 |
| `ui/terms.ts`, `ui/leaveGuard.ts`, `ui/measure.ts` | Term popover; leave-page prompt; the `?maaling` measuring panel | 2.10, 2.3, 6.5 | AD-16, AD-17 |
| `ui/surfaces/decisionLog.ts`, `debriefPlan.ts`, `debriefClose.ts`, `goals.ts` | Decision log dialog; plan against actual; conclusion; learning goals | 5.7, 5.5, 5.6, 7.9 | AD-17 |
| `ui/scene/card.ts`, `building.ts`, `materials.ts`, `sky.ts` | The 3D card and the parametric building, where the seed named `world`, `props` and `cast` | 2.4 | AD-15 |
| `ui/scene/city.ts`, `cityScene.ts`, `traffic.ts`, `quality.ts` | The city block, its camera framing, people and cars, and the quality steps | 2.12, 7.15 | AD-15 |
| `ui/scene/site.ts`, `siteState.ts` | The working construction site and the call-out bubble | 4.11, 7.3 | AD-15 |
| `ui/scene/walkMode.ts`, `hutRoom.ts` | Walking on the card's site; the meetings in the hut, which react to the outcome in stage 3 | 4.12, 4.13, 7.7 | AD-15 (walking amendment) |
| `ui/scene/orbit.ts` | Turning, tilting and zooming the overview in stage 2, and the active part | 7.3 | AD-15 |
| `ui/walk/` | The walk-around prototype on `/byggeplass.html`, with its own entry; its site model and world are reused by `scene/site.ts`, `walkMode.ts` and `hutRoom.ts` | 4.12 | AD-15 (walking amendment) |
| `src/landing.ts`, `landing3d.ts`, `version.ts` | The landing page, whose buttons open the game at `?spill`, and the version label | retro A5 | AD-17 |
| `e2e/` | Playwright browser tests with axe, in Chromium | Added 2026-12-07 outside a story (`69e0eed`); later 7.2, 7.10 and others | AD-19 |
| `eval/` | Rådgiver's quality test, run by hand | 3.13 | AD-19 |
| `test/` | Test harnesses, seeded draws and the shared source scan for AD-1 and the import arrows | 1.10, 4.1, 6.2, retro B3 | AD-1, AD-19 |
| `scripts/` | `check-bundle.mjs` (no key in the built bundle) and `shot.mjs` (screenshots, from `69e0eed`) | 3.8 | NFR-2 |
| `docs/performance-and-timing.md` | Protocol and results sheet for speed and session length | 6.5 | AD-19 |

**What happens to the v0.5 code**

| Code | Fate |
|---|---|
| `engine/scenario, game, simulate, events, chapters, advisor` + tests | **Remove.** Keep mulberry32, the reliability values and the idea of the fork record. |
| `ui/story, scenes, play, hud, budgetLines`, `ui/tabs/*`, `scene/walk` + tests | **Remove.** Reuse text and layout of `renderFork` and `renderFinal` when writing path comparison and debrief. |
| `main.ts` | **Rewrite** as `mountApp`. Keep `setHtml` and delegated clicks. `?uke`, `?scene` give way to `?seed`. |
| `ui/view3d.ts`, `scene/visuals.ts` | **Adapt.** Parametric building from floors and footprint, site-office scene, no player, no hooks. |
| `scene/world, props, cast`, `scene/challenge` | **Adapt** the first three. Remove `challenge` unless a story re-keys it to E1–E10. |
| `ui/gantt.ts` | **Adapt** to six parts, plan-against-actual overlay. |
| `ui/format.ts` | **Keep**, move to `content`. |
| `styles.css` | **Replace** with `DESIGN.md` tokens; the glass HUD goes. |
| `assets/icons`, `G115_*.md`, `.docs` | **Keep** what is used. Rename the package and page title. |

```mermaid
graph LR
  subgraph Browser
    app[Static app]
  end
  subgraph Vercel
    rw{{routing}} -->|"/api/adviser…"| fn[api/ functions<br/>key in env]
    rw -->|"/(.*)"| static[static Vite build]
  end
  app --> rw
  fn --> anthropic[Claude API]
  app -. no key, no server, timeout .-> prepared[Prepared answers in the client]
```

| Environment | Key | Adviser free text |
|---|---|---|
| Local, `npm run dev` | none | Prepared answers |
| Local, `vercel dev` | `.env.local`, pulled from Preview | Language model, then prepared |
| Vercel Preview | Vercel env | Language model, then prepared |
| Vercel Production | Vercel env | Language model, then prepared |

## Capability → Architecture Map

| Capability | Lives in | Governed by |
|---|---|---|
| FR-1, FR-2 Start, meeting | `playthrough`, `surfaces/start, meeting` | AD-2, AD-7 |
| FR-3–FR-6 Concept | `concept`, `targets`, `surfaces/concept`, `scene` | AD-3, AD-4, AD-15 |
| FR-7–FR-9, FR-32 Schedule, milestones | `concept`, `adviser/suggest`, `surfaces/schedule`, `gantt` | AD-4, AD-10 |
| FR-10–FR-12, FR-36 Risk, reserve | `risks`, `adviser/warn`, `surfaces/risk` | AD-5, AD-10 |
| FR-13 Approve | `playthrough`, `surfaces/present` | AD-7, AD-8 |
| FR-14–FR-16 Adviser rules, chips | `engine/adviser`, `content`, `adviserWindow` | AD-10, AD-12 |
| FR-17 Free text | `ai`, `api` | AD-11–AD-14 |
| FR-18–FR-22, FR-33–FR-35 Execution | `events`, `replay`, `adviser/recommend`, `surfaces/execution` | AD-2, AD-6, AD-9 |
| FR-23–FR-29, FR-38 Debrief | `engine/debrief`, `surfaces/debrief` | AD-8, AD-9 |
| FR-30, FR-31 Simulation model | `engine`, `worked-examples.test.ts` | AD-1, AD-2, AD-18 |
| FR-37 Assignment trace | PRD §13 | No code |
| NFR-1, NFR-2 | `ai`, `api`, deploy | AD-12, AD-13, AD-20 |
| NFR-3, NFR-7 Session, desktop | `surfaces`, frame | UX spine |
| NFR-4, NFR-5 3D, accessibility | `scene`, `content` | AD-15, AD-17 |
| NFR-6, NFR-9 Language | `content` | AD-16 |
| NFR-8, NFR-10 Testing | All tests, `docs` | AD-18, AD-19 |
| FR-2 Learning goals at the start (added 2026-12-13, story 7.9) | `content/goals`, `surfaces/goals`, `surfaces/meeting` | AD-16, AD-17 |
| FR-18 Following the site in stage 2 (added 2026-12-13, story 7.3) | `scene/orbit`, `scene/siteState`, `scene/card` | AD-15 |
| FR-22, FR-26 AI-veien (added 2026-12-13, story 7.6) | `adviser/ownPlan`, `adviser/aiPath` | AD-9, AD-10 |
| FR-38 Result against the plan (added 2026-12-13, story 7.7) | `debrief/outcome`, `surfaces/debrief`, `scene/hutRoom` | AD-8, AD-10, AD-15 |

## Open Questions

1. ~~**R24 forecast shows the truth too early.** Example (c) forecasts with actual durations for parts not yet started, so the top bar shows the real overrun from week 0 of stage 2 and stands still between events. Keep it, or use estimates for unstarted parts? The second option changes example (c). Implemented as written until the group decides.~~ *Closed 2026-11-24:* both, as two views of one replay. R24 stays as the full forecast for R25, R26, R27, R30 and the final AI path, so example (c) does not change. The new R34 is the visible forecast, with the student's estimates for unstarted parts, and drives everything shown in stage 2. See simulation rules revision 8 and example (h) (epics story 1.4).
2. ~~**Rules are missing for MVP scope.** FR-33 and FR-35 have no rule (open point 20). R15, R29 and R30 have no worked example, though FR-31 asks for one per rule. Those stories wait for these.~~ *Closed 2026-11-23:* FR-32, FR-33 and FR-35 have rules (R31, R32 and R33, simulation rules revisions 5–7), and R15, R29 and R30 have worked examples (revision 4). History: *Update 2026-11-18:* the R15, R29 and R30 half is closed (simulation rules revision 4, examples (i), (j), (k)). The FR-32, FR-33 and FR-35 half stays open until R31–R34, now confirmed by the group, are written into the rules (epics stories 1.1–1.4). *Update 2026-11-22:* FR-32 is closed by R31 and example (e) (simulation rules revision 5, epics story 1.1). FR-33 and FR-35 stay open until R32 and R33 are written (stories 1.2 and 1.3); R34 (story 1.4) closes Open Question 1. *Update 2026-11-22 (story 1.2, after 1.1):* FR-33 is closed by R32 and example (f) (simulation rules revision 6, epics story 1.2). FR-35 stays open until R33 is written (story 1.3). *Update 2026-11-23 (story 1.3, after 1.2):* FR-35 is closed by R33 and example (g) (simulation rules revision 7, epics story 1.3), with the opportunity draws in slots 15–16 as AD-2 already allows.
3. ~~**Crew stepper against R21.** UX shows a stepper stopped by site capacity. R21 hires a fixed 12, so 36 workers never reach the placeholder 40. Which holds?~~ *Closed 2026-11-22:* the stepper holds. R21 is generalised to `h` hired workers, 4 to 16 in steps of 4 (default 12), and R32 caps the site at 24 + h ≤ 40 (S36). See simulation rules revision 6 and example (f) (epics story 1.2).
4. **Model, cost and owner.** *Decided 2026-11-25:* model `claude-haiku-5-5`; Elisabeth owns the key; the cost cap is prepaid credit, topped up by hand; the key stays in Preview until the group decides otherwise. *Changed 2026-12-13 (Oskar):* model `claude-sonnet-5-5` and a 30 s limit, after Haiku 5.5 failed both calculation questions and seven of 32 timed out in the 3.14 after-run (`implementering/adviser-eval/2026-12-13-1943.md`). Still open: measure the cost per playthrough and the response time with Sonnet 5.5.

## Deferred

- **Prompt text and approved-facts list.** Tuned in the FR-17 story, as the contract and guard already bound them.
- **Prompt caching and token budget per call.** Wait for measured cost.
- **Dependency bumps** (three 0.187, vite 8.3.6, vitest 5.1). Routine; no decision depends on them.
- **Delivery order and when v0.5 is deleted.** Epic planning decides. Whatever the order, AD-4 bans new imports of the old engine.
- **CI.** A root GitHub Action for tests and build of the app, which includes the `api/` tests [ASSUMPTION]; add it when the first engine tests land. Vercel does not run tests. *Revised 2026-12-14:* built. `.github/workflows/ci.yml` came with story 1.8 and now runs two jobs on every pull request and push to `main`: lint, tests with coverage (`api/` included), build and bundle scan in one, and the Playwright browser tests in the other.
- **Rate-limit store outside memory.** Only if the deployed app is abused; the prepaid credit caps cost until then.
- **Renaming `FraTomtTilTak/app`.** Cosmetic; it touches `vercel.json` only.
- **Save and resume, the HMS check, analytics.** Out of MVP per PRD §8.3. *Revised 2026-12-14:* the AI's own plan was on this list; it is built. Oskar moved it into scope on 2026-12-11 (F7, rules revision 16), and AI-veien now plays the reference plan from `engine/adviser/ownPlan.ts` through AD-9's replay (story 7.6, PR #220).
