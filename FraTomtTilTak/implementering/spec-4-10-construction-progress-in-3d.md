---
title: 'Story 4.10: Construction progress in 3D'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_commit: '0e01f30289a8a929007f717c0867dfda46375ad8'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** In stage 2 the 3D card still shows the finished building from stage 1, so the weeks pass without the building changing (FR-18).

**Approach:** A pure `buildProgress(timeline, floors)` turns the playback cursor into what stands on the plot. The building then grows in five steps: an outline, then excavation and foundation, then a bare skeleton floor by floor, then the facade closing it from the bottom, then rooms lighting up. `describeScene` says the same in words.

## Boundaries & Constraints

**Always:**
- Progress comes only from `RunFigures.timeline.parts` (`done`/`of` per part) at the clamped week. It is derived on every render and never stored (AD-7). `View3d` gets only a `SceneState` (AD-15).
- The step is the first part with `done < of`. When every part is done, the building is finished.
  - **Prosjektering og tillatelse:** the empty plot, plus a faint outline of the approved floors (2.14's outline look).
  - **Grunnarbeid:** an excavation pit in the first half of the part, then a foundation and ground slab.
  - **Råbygg:** `ceil(share × floors)` skeleton floors with columns, beams, slabs and a core, in the system's colour. There is no facade or windows. The rest of the floors stay as outline.
  - **Tett bygg:** `ceil(share × floors)` floors closed from the bottom with the material facade and windows, and the skeleton above. No room is lit.
  - **Teknikk og innredning, and Overlevering:** the whole facade is on, and `isLit` rooms light up in proportion to how much of Teknikk og innredning is done.
  - **Finished:** the building looks as at the end of stage 1.
- `describeScene` puts one sentence first, for example "Uke 34: råbygget er 60 % ferdig, 5 av 7 etasjer reist." The percentage is `round(100 × done/of)`. When the run waits at an event, the sentence adds "Byggingen står stille: <event title>." The event title comes from `eventText`.
- An event is shown by the scene stopping at the event's week, framed as usual, with no camera input. The call-outs in the scene belong to 4.11.
- The camera framing uses the full height, so it does not move as the building grows. Under `prefers-reduced-motion` nothing animates. The weekly change is always a cut, and auto-advance still runs.
- Stage 3 shows the finished building. Stage 1 is unchanged: a state without progress draws as today.

**Never:**
- no crane, fence, machines or workers (4.11)
- no walking camera (4.12)
- no un-parking of `world`, `props` or `cast`
- no dependence on the removed `scene/challenge` (it does not exist)
- no engine change

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Week 0 | permit 0/12 | outline only, "Uke 0: prosjektering og tillatelse …" | N/A |
| Groundworks early / late | ground 2/10, 6/10 | excavation / foundation | N/A |
| Frame 60 %, 7 floors | frame 6/10 | 5 skeleton floors, 2 outline | N/A |
| Envelope 3/9, 7 floors | envelope | 3 closed floors, 4 skeleton | N/A |
| Interior half done | interior 5/10 | full facade, about half the `isLit` rooms lit | N/A |
| Finished / stage 3 | all done | the stage 1 look, "ferdig" sentence | N/A |
| Waiting at an event | `waitingFor` set | scene at the event week, sentence names the event | N/A |
| Zero-length part | `of = 0` | counts as done | N/A |

</frozen-after-approval>

## Code Map

- `app/src/ui/scene/sceneState.ts`:
  - `ConceptFacts`, `BuildingState` and `sceneState` get an optional `progress`.
  - Add `BuildProgress` and the pure `buildProgress(parts, floors, week, event?)`.
  - `lookChanged` stays about look and system only, so progress never wipes.
- `app/src/ui/scene/building.ts`:
  - `buildScene` draws by `progress`: reuse `addOutline` for the upper floors, and add a skeleton, a pit and a foundation.
  - The material facade height becomes the closed floors × FH. Windows are drawn only on closed floors.
  - `isLit` gets a share so rooms can light up gradually.
  - The parapet and plant room go on only when the building is fully closed.
- `app/src/content/scene.ts`: `SceneText` gets an optional progress, and `describeScene` and the header put the progress sentence first. `PART_NAME` comes from `content/schedule.ts`.
- `app/src/ui/scene/card.ts`:
  - `toText` passes `progress` on.
  - `elevationSvg` draws closed floors solid and skeleton or outline floors as outline.
- `app/src/ui/app.ts`: `renderRun` calls a new `renderRunScene(f)`. That builds `sceneState({...conceptFacts(state), progress})` from `f.timeline` and updates the card only when its key changes, the same way `renderScene` does.
- Tests:
  - `ui/scene/sceneState.test.ts`: the matrix
  - `content/scene.test.ts`: the sentences
  - `ui/scene/building.test.ts`: object counts per step, without a DOM
  - `ui/app.run.test.ts`: the card text follows playback and an event

## Tasks & Acceptance

**Execution:**
- [x] `ui/scene/sceneState.ts` + test: `buildProgress`, `progress` in the state
- [x] `content/scene.ts` + test: the progress sentence and the event line
- [x] `ui/scene/building.ts` + test: pit, foundation, skeleton, partial facade, lit share
- [x] `ui/scene/card.ts`: text and fallback drawing follow progress
- [x] `ui/app.ts` + `ui/app.run.test.ts`: the card follows the run in stages 2 and 3
- [x] `implementering/sprint-status.yaml`: 4-10 `done` in the merging PR (B6)

**Acceptance Criteria:**
- Given a `SceneState` for a week, when a test runs without a DOM, then it gives the floors of skeleton and of closed facade from `timelineAt`.
- Given stage 2 playing, when weeks pass, then the card's text and picture change without any camera input.
- Given `prefers-reduced-motion`, when the week changes, then the building cuts to the new state and auto-advance continues.

## Implementation Notes

- Implemented and reviewed in this session without subagents (Oskar merges his own PRs on 2026-12-08). The story was claimed first as draft PR #104 (B5).
- `buildProgress` lives in `ui/scene/sceneState.ts`, beside `sceneState`. It reads `Timeline.parts` only, so the 3D card shares one source with the rail.
- **Pit from week one:** the pit shows from the first week of groundworks, not only after some weeks are done. The run often stops at E1 at the very start of groundworks, and the text there says "byggegropen graves". The first screenshot showed an empty plot at that point, so this was changed (test added).
- **`building.ts`:** split into `addGround`, `addSkeleton`, `addEnvelope` and `addRoof`. `addOutline` takes a `from` floor, and `isLit` takes a share. Without `progress` the building draws exactly as before (2.4 and 2.14 tests unchanged).
- Screenshots (`.shots/oskar-4-10-3d.mjs`, local, seed 1, real-time playback):
  - outline at the E1 stop in week 12
  - steel skeleton above 4 closed floors in week 49
  - the finished building in week 77
- Verified:
  - `npm test` gives 1300 passed and 6 todo.
  - `tsc` and `build` are clean.
  - `biome check src` is clean.
## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | edge-case | The whole building group is rebuilt every week, even when nothing visible changed. | low: the key includes the week, so `update` runs once per 2 s tick. A rebuild is one group with instanced windows, and the screenshot run showed no stall. Skipping it would need a second key without the week. | rejected (low) |
| 2 | blind | A floor over the limit gets its red tint before it is built, over the outline. | low: the student was warned in stage 1, and the plan was approved with that height. The tint shows where the over-limit floors will stand. | rejected (low) |
| 3 | edge-case | The outline's lowest slab overlaps the top slab of the skeleton. | low: they are coplanar at `skeleton × FH`. The outline slab is 22 % opaque, and the screenshots show no flicker. | rejected (low) |
| 4 | verification-gap | Reduced motion is not tested in the app. | false: progress never sets `lookChanged` (tested), so `wipes` is false and every weekly change is a cut whatever the setting. The clock does not read the media query. | rejected |
## Verification

**Commands:**
- In `FraTomtTilTak/app`, run `npm test`, `npx tsc --noEmit -p .`, `npm run build` and `npm run lint`. All four should be clean, apart from the local CRLF noise in `api/`.

**Manual checks:**
- Take screenshots at week 0, during groundworks, at about 60 % of the frame, during the envelope, and in stage 3. The skeleton should rise, then close from the bottom.
