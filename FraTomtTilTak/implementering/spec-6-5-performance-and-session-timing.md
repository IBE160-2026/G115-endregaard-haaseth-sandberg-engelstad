---
title: 'Story 6.5: Performance and session timing'
type: 'feature'
created: '2026-12-09'
status: 'done'
baseline_commit: '1e1a8d7df43129ad7ee2e1b59e1f09d57f6eb055'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** NFR-3 (about 20 minutes: 10 planning, 6 execution, 4 debrief) and NFR-4 (at least 30 fps, or the automatic quality drop) are assumed, not measured. The app shows no frame rate and records no stage times, so a test round has nothing to read them from.

**Approach:** Give the group what a measured round needs: a way to read the frame rate, the quality step and the time per stage during a playthrough, and a protocol with a results sheet for the laptop check, the 5 outside testers (SM-1) and the four learning-goal questions (SM-2). The measurements themselves are done by people, later.

**Decisions (Oskar, 2026-12-09):** (1a) a small "Måling" panel behind `?maaling` (with `?ramme`, and `?spill` once PR #137 is merged) shows time per stage, fps and the quality step, with a "Kopier" button for the results sheet. (2a) Claude drafts one SM-2 question per learning goal with an answer key; the group approves them in the PR.

## Boundaries & Constraints

**Always:** nothing measured leaves the browser (no analytics, no storage; PRD privacy); the playback speed stays one named constant (`WEEK_MS`), and the doc says where to change it; Norwegian UI text in `content/`; the normal game looks unchanged without the URL switch.

**Never:** no change to the engine, the decision log or its CSV; no change to the quality steps or the drop rule (2.4, 2.12); nothing in `ui/walk/*` (4.12); no edits to `docs/manual-test-plan.md` (6.3 owns it; link to it instead).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Measuring on | `?ramme&maaling`, a playthrough | stage times count while each stage is open; fps and quality step shown while the 3D card runs | N/A |
| Measuring off | `?ramme` | no measuring panel, no timers | N/A |
| No WebGL | `?ramme&maaling` without WebGL | stage times shown; fps reads as not available | N/A |
| Quality drops | fps below 32 for the sample | the shown step changes (høy → middels) | N/A |
| Hidden tab | tab in the background | the 3D card pauses as today; fps is not sampled while hidden | N/A |

</frozen-after-approval>

## Code Map

- `app/src/ui/surfaces/execution.ts:31` `WEEK_MS = 2000` -- the one playback constant (AC 3); used only by `ui/app.ts:657`.
- `app/src/ui/scene/view3d.ts:30` -- the quality sample (3 s visible, below 32 fps step down); `quality.ts` steps `high/medium/low`, URL names `hoy/middels/lav`.
- `app/src/ui/app.ts` -- `startRun` and the stage change to `debrief` (`renderRun`, `opened`) mark the stage boundaries; `wantsFrame` shows the URL switch pattern.
- `app/src/engine/playthrough.ts` -- the log has no run start/finish times; do not add them.
- `app/docs/manual-test-plan.md` -- 6.3's file; link only.

## Tasks & Acceptance

**Execution:**
- [x] Measuring per question 1, with tests (on/off, stage times, no WebGL).
- [x] `app/docs/performance-and-timing.md` -- protocol: laptop fps check (NFR-4), 5 outside testers with times per stage against 10/6/4 and the 25-minute limit (SM-1), the four questions (SM-2) per question 2, results tables, and where `WEEK_MS` is changed.
- [x] `implementering/sprint-status.yaml` -- 6-5 per sync.

**Acceptance Criteria:**
- Given `npm test`, `tsc`, lint, build, `check:bundle`, `npm run e2e`, then all pass.
- Given the doc, when a group member runs a round, then every figure the story asks for has a place in the results tables.

## Implementation Notes

- `ui/scene/view3d.ts`: with `?maaling` it sends `FPS_EVENT` (`ui/scene/quality.ts`) about once a second with the frame rate and the step in use. The first second after a start or a pause is skipped, because loading read as 0 fps. Without `?maaling` nothing changes.
- `ui/measure.ts`: `stageTimer` (time per stage, from Start), `addSample` (last and lowest second), and `mountMeasure`, a folded `<details>` panel at the bottom left with a "Kopier" button (`navigator.clipboard`). It refreshes every second through `deps.clock` and on each store change. Wired at the end of `runPlaythrough`. Text is in `content/measure.ts`, and `formatClock` is in `content/format.ts`.
- `docs/performance-and-timing.md`: the panel, `WEEK_MS`, round 1 (laptop fps), round 2 (5 testers, times, SM-1), the four SM-2 questions with an answer key (a draft for the group to approve), and the results tables.
- The matrix row "Hidden tab" is covered in code (`run()` resets the count, and the first second is skipped), not by a unit test: `view3d` needs WebGL, which jsdom does not have.
- Verified: tests 1596, `tsc`, lint (exit code checked), build, `check:bundle`, e2e 20. A screenshot at 1280 × 720 with real 3D shows the panel with fps, the step dropping to "middels", and the stage times.

## Spec Change Log

## Review Triage Log

Review in-session (blind, edge-case and verification-gap lenses), 2026-12-09.

| # | Layer | Finding | Verdict | Route |
|---|-------|---------|---------|-------|
| 1 | edge | The open panel shows a running clock to the tester, which can change how they play (SM-1) | medium | patch: the panel is a folded `<details>`, and a test asserts it starts closed |
| 2 | edge | The first fps second includes loading, so "laveste" read 0 | medium: found in the screenshot | patch: the warm-up second after each start or pause is skipped |
| 3 | blind | The panel was wider than the rail and reached into the form column | low | patch: the width follows `--nav-width` |
| 4 | edge | On plain http the clipboard is not available, so "Kopier" does nothing | low: the rows stay on screen to copy by hand; the deploy is https | reject |
| 5 | edge | While the 3D card is hidden (Tidsplan) the last fps value stays on screen | low: the doc measures in stage 2, where the card shows | reject |
| 6 | verification | No test drives the real stage changes through the app | low: `stageTimer` is unit-tested and the panel reads `store.get().stage` on every store change | reject |

## Verification

**Commands:**
- `npm test`, `npx tsc --noEmit -p .`, `npm run lint` (check the exit code), `npm run build && npm run check:bundle`, `npm run e2e` -- all pass
