---
title: 'Story 2.1: Playthrough state, commands and decision log'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: 'e3684442902c1f7d99c7fad738f04e6741bb4c27'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The Epic 1 engine computes plans, but nothing holds a playthrough: no seed-bound state, no way to change a draft plan, no lock on approval and no decision log. Every later surface needs one shared state to read.

**Approach:** Add an immutable `Playthrough` in `engine/playthrough.ts`, changed only by `reduce(state, command)`; a pure `derive(state)` in `engine/derive.ts` that computes plan figures by R8 and the blocking/target warnings; and a small `ui/store.ts` that holds the current value and notifies listeners (AD-7, AD-8).

**Decisions (2026-11-30):**
- A new draft plan starts with 5 floors, cast (`{ floors: 5, system: 'cast' }`), a neutral middle so the student must move toward the reference concept themselves.
- Every known risk needs an explicit response before the plan is complete (story 2.8): until then `plan` is `null` and approval is refused.
- `id` is `pt-${seed}-${difficulty}`: no wall-clock time in state outside the log (AD-7), and the same seed gives a deep-equal state (FR-30).
- The `planApproved` entry lists every warning open at approval (`openWarnings`), besides the first-time `warnings`, so the log shows a plan approved despite a missed target (FR-13).

## Boundaries & Constraints

**Always:** Engine stays pure (AD-1: no `Date`, `Math.random`, `crypto`; the purity test must pass). An accepted command returns a new, deeply frozen state (draft, approved plan, log and entries frozen); the input is never mutated. A refused command returns the same state (reference-equal). Wall-clock time enters only as `at` on a command and is written only to the log. Figures, warnings and bands are computed by `derive`, never stored. Programmer errors throw: unknown difficulty, system, part or risk id; a response for a risk the concept lacks or one not offered. Out-of-range student input is refused.

**Never:** No UI surfaces, no frame wiring, no `UiState`/navigation (2.3). No milestones (2.7 extends `ApprovedPlan`). No adviser warnings R9/FR-36 or suggestions (Epic 3). No stage 2 commands. No storage.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Start | `start({ seed, difficulty })` | id, seed, difficulty, stage `'plan'`, draft (5 floors cast, all estimates `null`, no choices, reserve `null`/`null`), `approved: null`, empty log, `draws = drawAll(seed)` | bad seed or unknown difficulty throws |
| Plan command | `setFloors 7` on draft | new state, floors 7, old state unchanged, no log entry | floors outside 3–8 or not whole → same state |
| Concept change drops risks | system `cast`→`steel` with E9 chosen | E9 choice removed (not a known risk of the new concept) | — |
| Estimate | `setDuration { part, weeks }` | weeks stored; `weeks: null` clears it | weeks not whole ≥ 1 → same state; unknown part throws |
| Reserve | `setReserveWeeks`/`setReserveCost` | value stored, 0 allowed; `null` clears | weeks not whole ≥ 0, or cost not a whole multiple of 1,000 NOK ≥ 0 → same state |
| Missing response | estimates and reserve filled, one risk unanswered | `derive`: `missingResponses` lists it, `plan: null`, `canApprove: false` | — |
| Leave step | `leaveStep { step, at }` | one entry `{ at, kind: 'stepLeft', step, choice: draft snapshot, recommendation: null, warnings }` | — |
| Approve, valid | complete plan, no breach | `approved` = frozen `ApprovedPlan`; one `planApproved` entry with `openWarnings`; missed targets only warn | — |
| Approve, blocked | breach, or any estimate, response or reserve missing | same state, no entry | — |
| After approval | any plan command, `leaveStep`, `approvePlan` | same state (reference-equal) | — |
| Warning once | `heightLimit` in an earlier entry's `warnings` | not in later `warnings` (still in `openWarnings` if open at approval) | — |

</frozen-after-approval>

## Code Map

- `app/src/engine/targets.ts` -- reuse `Plan`, `targets()`, `costBand`, `weekBand`, `Band`. Do not add fields to `Plan` (it is `suggestedPlan`'s type).
- `app/src/engine/concept.ts` -- reuse `Concept`, `PARTS`, `Durations`, `checkConcept`, `zoningBreaches`, `baseCost(concept, constructionWeeks(estimates))`, `planCost`, `planWeek`.
- `app/src/engine/risks.ts` -- reuse `Choices`, `knownRisks`, `responseOutcomes` (`offered`), `exposure` (throws on an unoffered response).
- `app/src/engine/draws.ts` -- `drawAll(seed)`, `Draws`.
- `app/src/engine/data/params.ts` -- `System`, `Part`, `Response`, `Risk`; `S35` keys `easy|medium|hard` are the difficulty ids.
- `app/src/content/frame.ts` -- `STEPS` keys `oppdrag|konsept|tidsplan|risiko|leggFrem`. Write `{…} as const satisfies Record<Step, string>` and make `StepId` an alias of `Step`. No other change.
- `app/src/engine/purity.test.ts`, `app/src/architecture.test.ts` -- must keep passing; `ui/store.ts` is in the view layer.
- `app/src/ui/app.ts` -- not touched in this story.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/playthrough.ts` -- types and `start()`, `reduce()` as in Design Notes -- AD-7/AD-8.
- [x] `app/src/engine/derive.ts` -- `derive(state)` → `{ targets, breaches, missingParts: Part[], missingResponses: Risk['id'][], reserveComplete, exposure, plan: Plan | null, bands: { cost, week } | null, warnings: WarningCode[], canApprove }`; `WarningCode = 'heightLimit' | 'footprintLimit' | 'costTarget' | 'weekTarget'` -- R8, R14, R29. Exposure counts a missing response as accept for display. `reduce` uses `derive` for approval and warnings.
- [x] `app/src/ui/store.ts` -- `createStore(initial)` with `get()`, `dispatch(command)`, `subscribe(fn) → unsubscribe`; notifies only when the state reference changes.
- [x] `app/src/content/frame.ts` -- `satisfies Record<Step, string>`, `StepId = Step`.
- [x] `app/src/engine/playthrough.test.ts`, `app/src/engine/derive.test.ts`, `app/src/ui/store.test.ts` -- every I/O matrix row; derive's plan equals `suggestedPlan({ floors: 7, system: 'steel' })` when the draft holds its values; same seed and commands give a deep-equal state (FR-30). `footprintLimit` cannot occur at 3–8 floors (plot ≤ 1,278 m² < 2,000), so test it by calling `derive` on a hand-built 2-floor state.

**Acceptance Criteria:**
- Given a sequence of slider-like commands (`setFloors` 3→8→7), when they run, then the log stays empty.
- Given `npm test`, `npm run lint` and `npm run build` in `app/`, when run, then all pass.

## Implementation Notes

- `footprintLimit` is tested on a hand-built **1-floor** state, not 2 floors: at 2 floors the plot is 1,917 m² (< 2,000), so no breach; at 1 floor it is 3,833 m².
- A plan with a zoning breach still gets figures in `derive` (`plan` non-null); `canApprove` is false. Target warnings (`costTarget`, `weekTarget`) fire only once `plan` exists.
- `leaveStep` with an unknown step and an unknown command type throw (programmer errors), like the other unknown ids.
- `setFloors`/`setSystem` also drop choices for risks the new concept lacks; with today's data only a system change does that.
- `npm run lint` could not run on this machine: Windows Application Control blocks `biome.exe` (so `src/lint.test.ts` fails in `npm test` here too). Lint and format were checked with Biome's WASM build (`@biomejs/wasm-nodejs` 2.6.9, same `biome.jsonc`) over all non-parked `src`/`test` files: 0 problems.

## Spec Change Log

## Review Triage Log

| # | Source | Finding | Verdict | Evidence | Route |
|---|---|---|---|---|---|
| 1 | edge-case, blind | `setDuration`/`setReserveWeeks`/`setReserveCost` have no upper bound; huge typed values make `derive` throw (unsafe integers in `toThousandNok`) | medium | `S14 × weeks` passes 2^53 at ~3×10^10 weeks; `assertIntegers` then throws inside `derive`, called by `leaveStep`/`approvePlan` and every render | patch |
| 2 | edge-case | `derive` throws on accepted extreme values | medium | Same root as #1; bounding input in `reduce` removes it | patch (with #1) |
| 3 | edge-case | `command.at` not validated | low | Typed `number`, set only by `deps.now()`; NaN would be a programmer error. Not shown reachable; fix adds a guard | reject |
| 4 | edge-case, blind | Warning that clears and fires again is not logged again | false | Matches the frozen decision and AD-8 ("logged once, when it first fires"); `openWarnings` carries it at approval | reject |
| 5 | edge-case | Reentrant dispatch notifies later listeners twice | low | No consumer dispatches from a listener; fix adds a queue | reject |
| 6 | edge-case, blind | A throwing listener stops later listeners | low | No consumers yet; fix adds try/catch and error routing | reject |
| 7 | edge-case | Listener unsubscribed mid-dispatch still gets the state | low | `[...listeners]` snapshot; direct one-line fix (`if (listeners.has(l))`) | patch |
| 8 | edge-case, blind | `deepFreeze` skips already-frozen objects | false | Every object in state is built by `start`/`reduce`/`derive`; the only pre-frozen input is `drawAll`'s array of numbers | reject |
| 9 | edge-case | Spec says 2 floors breach footprint; test uses 1 | low | Spec arithmetic wrong (1,917 m²); fix edits the spec; noted in Implementation Notes | reject |
| 10 | blind | Concept change keeps a response no longer offered | false | `offered` depends only on the risk's fixed cost `c` (`risks.ts` `responseOutcomes`), not on the concept | reject |
| 11 | blind | A response cannot be cleared to "unanswered" | low | Not asked by the spec; risk rows are radios (EXPERIENCE.md) that cannot be unselected | reject |
| 12 | blind | Same-value commands make a new state and notify listeners | low | True, but harmless re-render of output regions; fix needs value comparison per command | reject |
| 13 | blind | Playthrough id not unique across playthroughs | false | Frozen decision (`pt-${seed}-${difficulty}`); no storage or resume (Privacy convention) | reject |
| 14 | blind | `difficulty` unused | false | Used by S35 in stage 2 (Epic 4); story only stores it | reject |
| 15 | blind | `STEP_ORDER` and `STEPS` key order can drift | low | `frame.ts` renders `Object.keys(STEPS)`; one test asserting equal order is a direct addition | patch |
| 16 | blind | `leaveStep` accepted anytime, duplicates possible | low | Navigation is UI state (2.3); commit points are the UI's job | reject |
| 17 | blind | `FLOORS` duplicates `checkConcept`'s range | false | `checkConcept` checks ≥ 1; `FLOORS` is the offered 3–8, a different rule | reject |
| 18 | verification-gap | Site overhead from the student's own weeks is not pinned by a test | medium | Pre-verified: dropping `constructionWeeks(durations)` passes all tests | patch |
| 19 | verification-gap | "Subscribed twice is called twice" untested | low | Pre-verified; direct test addition | patch |

## Design Notes

Types in `playthrough.ts`:

```ts
type Difficulty = keyof typeof params.S35.value;        // 'easy' | 'medium' | 'hard'
type Step = 'oppdrag' | 'konsept' | 'tidsplan' | 'risiko' | 'leggFrem';  // STEP_ORDER
type Stage = 'plan' | 'run' | 'debrief';                 // stays 'plan' after approval; Epic 4 moves on
interface DraftPlan { concept: Concept; estimates: Record<Part, number | null>;
  choices: Choices; reserve: { weeks: number | null; cost: number | null } }
type ApprovedPlan = Plan;                                // 2.7 adds milestones here
type LogEntry =
  | { at; kind: 'stepLeft'; step: Step; choice: DraftPlan; recommendation: null; warnings: WarningCode[] }
  | { at; kind: 'planApproved'; choice: ApprovedPlan; recommendation: null; warnings: WarningCode[]; openWarnings: WarningCode[] };
interface Playthrough { id; seed; difficulty; stage; draws: Draws; draft: DraftPlan; approved: ApprovedPlan | null; log: LogEntry[] }
```

(all `readonly`). `Command` is a union of `setFloors`, `setSystem`, `setDuration`, `setResponse`, `setReserveWeeks`, `setReserveCost`, `leaveStep`, `approvePlan`, each `{ type, at, … }`.

- Draws are stored on `Playthrough` (drawn once at start, AD-2), frozen; derived only from `seed`.
- Reserve starts empty, like estimates, so FR-36's zero-reserve warning (Epic 3) does not fire before the student has chosen.
- `warnings` on an entry = codes in `derive(state).warnings` not in any earlier entry's `warnings`.

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test` -- expected: all pass, incl. purity and architecture.
- `cd FraTomtTilTak/app && npm run lint` -- expected: no errors or warnings.
- `cd FraTomtTilTak/app && npm run build` -- expected: success.
