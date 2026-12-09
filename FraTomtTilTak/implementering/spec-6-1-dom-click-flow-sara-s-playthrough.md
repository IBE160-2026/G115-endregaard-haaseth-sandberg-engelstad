---
title: 'Story 6.1: DOM click flow, Sara''s playthrough'
type: 'chore'
created: '2026-12-08'
status: 'done'
baseline_commit: 'b45addfc2a89012ba0323447dc510777d8bdd3d0'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Each stage has its own app test, but nothing clicks the whole journey (UJ-1, EXPERIENCE Flow 1) in one go. A change that breaks a hand-over between stages can pass every test.

**Approach:** One new test file plays Sara's playthrough through `mountApp` under jsdom, by clicks only. It uses a fake 3D view, a fake adviser port, a fake clock and a fixed seed. It checks the screen against a shadow playthrough that the test builds in the engine from the same commands.

Oskar 2026-12-08: "neste oppgave som ikke påvirker andre?", then "ja kjør 6.1". Only new test files. Debrief as it is on main today (final figures and *Plan mot faktisk*). The 5.6 checks (risks, AI path, trust, conclusion) come with story 5.6.

## Boundaries & Constraints

**Always:**
- Click flow only. Inputs, buttons and dialogs are reached through the DOM, as a student would.
- The expected figures come from the engine (`start` + `reduce` + `deriveRun`) fed the test's own commands. They never come from the app's store, nor from wrapping `reduce` like `app.run.test.ts` does.
- Fixed seed 115, difficulty *middels*, `now` fixed.
- Sara's choices as in Flow 1:
  - 8 floors first, then 7 and steel
  - her own estimates, frame below the reference
  - risk responses and a reserve of 2 weeks / 4 MNOK
  - approval with the warning open
  - every event decided
- The test always picks each event's first option.

**Never:**
- No change to `src/` outside the new test file. That covers app, surfaces, content, engine, ui/scene and ai.
- Do not touch any file that the open branches 4.11b, 3.14, 5.4 or 5.6 work in.
- No assertions on 5.4/5.6 debrief sections that are not on main yet.
- No Playwright. That is the e2e suite, not this story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Whole journey | Seed 115, Flow 1 clicks start → debrief | Stage labels pass Oppdrag → Konsept → Tidsplan → Risiko → Legg frem → Gjennomføring → Debrief. The final cost and week on screen equal the shadow engine's `deriveRun(…, 999)`. | Test fails with the stage it stopped in |
| Height limit | Slider at 8 | "Neste" has `aria-disabled="true"` and a visible reason. A click leaves Konsept open and adds no log entry. | N/A |
| Decision log | Flow finished | The log dialog shows one row per decision the test made. The count is from the test's own tally, not from the store. | N/A |
| Fake ports | `view3d` fake, adviser fake with `live: true` | The view gets `update` calls. One free-text question in Tidsplan gets the fake's answer in the adviser window. | N/A |

</frozen-after-approval>

## Code Map

- `app/src/ui/app.ts` -- `mountApp(root, deps)` and `AppDeps` (`now`, `seed`, `view3d`, `adviser`, `clock`, `save`); read only.
- `app/src/ui/app.run.test.ts` -- patterns to copy, not import:
  - `fakeClock`
  - `approvedC` (the stage 1 click sequence)
  - `engineC` (the same plan as engine commands)
  - `decide` and `advance` (the run loop, including `continueRun` after the path comparison)
- `app/src/ui/app.konsept.test.ts:171-200` -- the 8-floor block. `conceptNext` has `aria-disabled`, and its reason is in the InfoBar.
- `app/src/ui/app.decisionLog.test.ts` -- the log dialog (`[data-action="log"]`, `.log-table tbody tr`) and its row texts (`LOG_TEXT`).
- `app/src/ui/app.adviser.test.ts` -- how a fake `AdviserSession` (`status`, `ask`, `atLimit`, `stats`) is built and how free text is sent.
- `app/src/ui/scene/card.test.ts:32-50` -- a fake `View3dFactory`. jsdom needs `HTMLCanvasElement.prototype.getContext` stubbed for the card to call it (see the 4.11 test in `app.run.test.ts`).
- `app/src/engine/playthrough.ts` -- `start`, `reduce`, `Command`, `LogEntry` kinds (`stepLeft`, `suggestionFollowed`, `planApproved`, `eventDecided`).
- `app/src/ui/surfaces/execution.ts:194` -- `finishedHtml`: `[data-final="cost"]` and `[data-final="week"]`. `surfaces/debriefPlan.ts` holds the *Plan mot faktisk* section (`data-section="plan"`).
- `app/src/content/execution.ts` -- `STAGE_LABELS`. `content/format.ts` holds `formatNokAsMnok`.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/ui/app.flow.test.ts` -- new, `// @vitest-environment jsdom`. Do these:
  1. One `describe('story 6.1 Sara's playthrough')` that drives Flow 1, with small local helpers.
  2. A shadow `Command[]` fed to `reduce` as the test goes. Each event is decided in the shadow too, with the same first option.
  3. The asserts in the matrix, plus the *Plan mot faktisk* rows equal to `planVsActual` of the shadow.
  The reason for this design: one test that fails on any broken hand-over.

**Acceptance Criteria:**
- Given the new file, when `npm test` runs, then it passes in under 10 s and every other test is unchanged.
- Given a deliberately broken hand-over (e.g. `startRun` not wired), when the test runs, then it fails naming the stage. Check this by hand once, then revert.

### Review Findings

Code review 2026-12-09 (blind, edge-case, verification-gap and acceptance layers) of `app.flow.test.ts` and `test/flowHarness.ts` as they are on main after stories 5.4, 5.6 and 6.2.

- [x] [Review][Patch] The approval dialog's open warnings are not checked on screen: R9 is read from the shadow's log, so a dialog that stops listing the warning passes (FR-13, "approval with the warning open"). Check `.dialog-warnings li` against `warn(shadow)` before confirming [app/src/ui/app.flow.test.ts:140]
- [x] [Review][Patch] The event option is taken from the shadow's card and never checked as the app's first option; a reordered card would still pass [app/test/flowHarness.ts:103]
- [x] [Review][Patch] The height reason is a hard-coded string; take it from `blockedReason` as the other texts come from content [app/src/ui/app.flow.test.ts:93]
- [x] [Review][Patch] Stale comments: the header says the 5.6 sections are checked elsewhere (they are checked here), "got every state" promises more than a call count, and the harness header lists only two of its four users [app/src/ui/app.flow.test.ts:2]

**Rejected:**
- false — A second `clock.every` overwrites the playback tick: only `ui/measure.ts` registers another, and only under `?maaling`; the flows mount `/?ramme`.
- false — `mount` leaks listeners into a later test: each flow file has one mount per test and vitest isolates files.
- false — The shadow's hire `h` can differ from the app's stepper: both start at `params.S32.value.start` (`store.ts:94`).
- false — No explicit timeout: `vite.config.ts` sets `testTimeout: 20_000`.
- false — The free-text question needs an `input` event: the app reads the field on the ask click; the fake's answer on screen proves it.
- false — `save` is never checked: `save` is the download, not progress (as in the earlier triage, row 9).
- false — `start(...) as Playthrough` hides a type mismatch: `start` already returns `Playthrough`; the cast only widens it from the frozen literal.
- low — Missing `td` or empty `rows[0]` guards: the app always renders them; a TypeError still fails the test.
- low — No-log on the blocked Neste checked only at the end, the reason's visibility, the plan's late column, the debrief asserts without a step message: already triaged (rows 3, 8, 15) or always in the debrief.
- low — The meeting is skipped, and `getContext`/`fakeClock` are not all moved to the harness: Flow 1's choice as frozen, and refactoring other stories' tests is out of scope.
- low — The `playRun` guard and `clock.tick(2)`: the event-count check after the loop fails with the open step.
- reject (spec edit) — The Code Map names `[data-final]`, which no longer exists; the test checks the debrief figures, as intended.

## Implementation Notes

- Implemented directly in the worktree, not by a subagent: a subagent starts in the shared repo folder, where other sessions switch branches.
- One test, `src/ui/app.flow.test.ts`, with local helpers only (no import from other test files, no `vi.mock` of the engine). The shadow playthrough is fed the commands each click stands for; event options come from `deriveCard(shadow, S32 start)`, the hire stepper's start value.
- Sara's choices: estimates 12/10/4/8/8/4 (frame far below the reference, so a warning is open at approval), E2 (wind) reduced, others accepted, reserve 2 weeks / 4 MNOK.
- Failures name where the student was: the `q` helper throws "Not on screen: <selector> (open step: <stage / step>)". Checked by hand: with `startRun` unwired in `app.ts` the test fails at "Stadium 1 av 3: Planlegging / leggFrem"; `app.ts` restored.
- `npm run lint`, `npm test` (83 files, 1440 passed) and `npm run build` green; the new file runs in about 1.5 s.
- After review: the same checks green again; emptying the open warnings in `app.ts` now fails the test (`expected [] to deeply equal [ 'R9:ground', 'R9:frame' ]`), `app.ts` restored.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Evidence | Route |
|---|---|---|---|---|---|
| 1 | blind | 4.11 call-out `delay` dep not passed | false | `AppDeps` on main has no `delay`; the reviewer read the 4.11b branch in the shared folder (`delay` in `app.ts:681` is an option id) | reject |
| 2 | blind | Height reason only checked non-empty | low | any text passed | patch: the exact reason text |
| 3 | blind, edge | Blocked Neste could log an entry unnoticed | false | the final row count against the test's tally and `logRows(shadow.log)` fails on any extra entry | reject |
| 4 | blind | 5.6 debrief checks not tracked | medium | only the file comment named them | defer: deferred-work entry |
| 5 | blind | Log checked by count only | medium | wrong or reordered rows with the right count passed | patch: rows equal `logRows(shadow.log)` |
| 6 | blind, gap | Open warning only checked in the shadow, not on screen | medium | emptying `open` in `app.ts:507` left the test green (shown by the gap layer, re-run here: now fails) | patch: `R9:frame` open at approval, and `[data-warning]` in Plan mot faktisk equals `plan.warnings` |
| 7 | blind | Only the first option; hire path untested | false | first option is the frozen choice; `continueRun` is reached through `q`, which throws if missing | reject |
| 8 | blind | Plan rows: only two cells | low | lateness unchecked | patch: `data-late` equals `lateWeeks > 0` |
| 9 | blind | Weak checks (ask text, view final state, save) | low | ask text: patched; `save` is the download, not progress (false); final view state needs a SceneState stage the view has no field for | patch ask; reject rest |
| 10 | blind | Magic numbers, run end not asserted | low | `999`, `400` unexplained; finish only seen in stage list | patch: named `END`, `TO_THE_END`, `clock.running` false |
| 11 | blind | Teardown leaves the app mounted | low | one test in the file; vitest isolates files | reject |
| 12 | blind | Sprint status not updated | false | the diff file covered `app/` only; sprint-status is set in this change | reject |
| 13 | edge | Shadow-null error omits the open step | low | direct fix | patch |
| 14 | edge | Plan rows could be fewer than parts | low | direct fix | patch: `plan.parts` has every part |
| 15 | edge | Plain expects do not name the stage | medium | AC says a broken hand-over names the stage | patch: `openStep(root)` as message on the flow asserts |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npx vitest run src/ui/app.flow.test.ts` -- expected: passes
- `cd FraTomtTilTak/app && npm run lint && npm test && npm run build` -- expected: all green
