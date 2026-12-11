---
title: 'Story 4.12: Walk around the site'
type: 'feature'
created: '2026-12-09'
status: 'done'
baseline_commit: '0e278efc85499e446ba47f74a5db706898274303'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** In stage 2 the student only watches the site from a fixed, swaying camera in a narrow card. Oskar wants the site to feel like a real place the student leads:
- meetings held in the site hut
- walking out from the hut onto the site, looking around and taking the stairs up the floors
- turning to whoever calls out a problem
- ending in the hut

Today all of this exists only in the `/byggeplass.html` prototype (PR #101).

**Approach:**
- The 3D card gets a walking mode in stage 2. It reuses the prototype's walking model (`ui/walk/site.ts`) on the card's site (`cardLayout`, `toWalkSite`).
- The card shows the inside of the hut during the meetings.
- AD-15 (amended 2026-12-07): all of this is presentation only. Nothing reaches the engine, and the run, the event cards and the meeting and debrief texts are unchanged.

Oskar 2026-12-09: "ja kjør 4.12". Decisions in this story:
- While walking, the card expands over the form column, and "Tilbake til oversikt" gives the space back (Oskar: "Utvid kortet").
- The meetings in the hut come into the game as well (Oskar: "Også møtene i brakka"). The 3D card shows the hut's meeting room in three places:
  - Oppdrag (the start meeting)
  - Legg frem (the plan is presented in the site office)
  - stage 3 (the closing meeting)
- Walking starts at the hut door. The meeting and debrief surfaces' texts and flows are not changed.

## Boundaries & Constraints

**Always:**
- Show "Gå rundt på plassen" in stage 2 only, with the 3D view live, not on the low quality step.
- "Tilbake til oversikt" and Esc both return to the overview camera and the normal layout.
- Walking:
  - The camera is at eye height (`EYE`), starting at the hut door.
  - Arrow keys or WASD move the student, Q/E turn, Shift runs. Mouse drag or touch drag looks around.
  - There is no pointer lock, and the keys work only while the card's stage has focus. Tab leaves it.
  - The stairs lift the student floor by floor.
- When a call-out appears, the camera turns towards the speaker. Under `prefers-reduced-motion` it cuts instead.
- An event card stays visible and usable while walking: the expanded card never covers it.
- If the quality drops to low, walking ends and the button hides.
- The hut view in the meetings shows the room from inside, with the client (and Rådgiver) at the table, using the prototype's hut. It is shown in the 3D card only.
- Every text lives in `content/` (AD-16).

**Never:**
- No engine change, and no new command or log entry.
- No change to the meeting, Legg frem or debrief surface files, beyond passing which place the 3D card shows.
- No walking in stage 1 or stage 3.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Meeting | Oppdrag, Legg frem, stage 3 | 3D card shows the hut's meeting room from inside | Fallback drawing as today |
| Enter | Stage 2, 3D live, high or medium step | Button visible. Click: card expands, eye height at the hut door, focus on the stage. | N/A |
| Move | W/↑ held while the stage has focus | Walls and the building block movement. The stairs go up a floor at a time. | Keys ignored without focus |
| Event | A call-out appears while walking | The camera turns to the speaker. The event card shows beside the expanded view. | Reduced motion: cut |
| Leave | "Tilbake til oversikt", Esc, or the run reaching stage 3 | Overview camera and normal layout. Focus goes back to the button, or to stage 3's title. | N/A |
| Low step | Quality drops to low | Walking ends, button hidden | N/A |

</frozen-after-approval>

## Code Map

- `ui/walk/site.ts` -- the pure walking model: `move`, `floorAt`, `surfaces`, `obstacles`, `EYE` and the stairs. Reuse it unchanged. Port the controller from `ui/walk/run.ts:260-345` (keys, drag-to-look, `walk`, `lookAt`) into a pure `ui/scene/walkMode.ts`.
- `ui/walk/world.ts` -- `buildHut` (the room, with the door at `hut.doorZ`) and `createFigure`. Add a table and chairs if the room has none.
- `ui/scene/siteState.ts` -- `cardLayout`, `toWalkSite`, `speakerSpot`. Stage 0 has no concept, so the hut needs a default layout.
- `ui/scene/site.ts:90-205` -- the speaker's head, which the bubble points at, is the turn target.
- `ui/scene/view3d.ts` -- the camera comes from `cameraAt` (about line 145). Use the walk pose or the fixed hut pose instead. The bubble projects with the active camera. `site` exists only for `kind: 'building'` (about line 173).
- `ui/scene/sceneState.ts` -- add `SceneState.place?: 'hut'`, and optional walking calls on `View3d` (line 205).
- `ui/app.ts:300-352` -- pass `place: 'hut'` for Oppdrag, Legg frem and stage 3. Nothing else changes there.
- `ui/scene/card.ts` -- the button, Esc, focus on `.view-stage`, keys scoped to it, and the expanded class. `styles.css` and `content/scene.ts` hold the layout and the texts.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/ui/scene/walkMode.ts` + test -- pure controller covering blocking, the stairs, the turn towards a speaker and the reduced-motion cut.
- [x] `app/src/ui/walk/world.ts` -- a meeting table and chairs in `buildHut` if missing.
- [x] `app/src/ui/scene/sceneState.ts`, `app/src/ui/app.ts` -- `place: 'hut'` for the three meeting places, with a test in `sceneState.test.ts` / `app.test.ts`.
- [x] `app/src/ui/scene/view3d.ts` -- the hut camera, walking on and off, the pose from the controller, `allowsWalking()` by step, auto-exit on low and at stage 3.
- [x] `app/src/ui/scene/card.ts` + `card.test.ts` -- the button, Esc, focus, the expanded class, and no button outside stage 2 or in the fallback.
- [x] `app/src/styles.css`, `app/src/content/scene.ts` -- layout and texts.

**Acceptance Criteria:**
- Given Chromium with WebGL, when the flow is played, then screenshots show the hut meeting in Oppdrag, the student at the hut door, on the stairs, during a call-out turn with the event card visible, and the hut in stage 3. At `?kvalitet=lav` there is no button.
- Given keyboard only, when the student tabs to the button, presses Enter, walks and presses Esc, then focus returns to the button.

## Implementation Notes

- Implemented directly in the worktree (a subagent starts in the shared repo folder).
- New files:
  - `ui/scene/walkMode.ts`: a pure controller, ported from `ui/walk/run.ts` on the unchanged `ui/walk/site.ts`. It provides `doorPose`, `poseLookingAt` and `createWalker` (`step`, `look`, `lookAt` with a cut, `setSite`). It has 5 tests, covering blocking, the stairs, the turn and the cut.
  - `ui/scene/hutRoom.ts`: `buildHut` (which already had a table and chairs) plus the client and Rådgiver seated, with a camera pose aimed at them from the door end of the table. `seat()` poses them again once the CC0 bodies load.
- `sceneState.ts`: `place?: 'hut'`, `inHut`, `inHutOn(step)`, `WALK_END`, and four optional calls on `View3d`. `app.ts` passes `inHut` for Oppdrag, Legg frem and stage 3 (two lines). New `app.hut.test.ts`.
- AD-15: the amendment gains one sentence naming the four optional calls and the `walkend` event on the host. The card test of `keyof View3d` now lists them.
- Walking:
  - It starts once the site is open (from groundworks). In the permit phase there is no hut or fence on the card, so the button is hidden.
  - It starts just outside the hut door, facing the site. A start inside the hut made the call-out turn face the hut wall.
- Layout: `.app-frame.is-walking` gives the card the whole main area. `:has(.event-card, .paths-panel)` brings the form column back beside it, and the adviser comes back with the overview. The CSS block sits at the end of `styles.css` (Biome specificity order).
- `card.ts`:
  - The button sits under the stage, and the help line shows while walking.
  - The keys are handled on `.view-stage` with `tabindex` while walking. Arrows are kept from scrolling the page, and Space is left to the app.
  - Drag uses pointer events. Esc returns focus to the button. `WALK_END` resets the card.
  - The view is updated before the card renders, so the card asks the view about the new state.
- Browser check: Chromium with software GL, `?kvalitet=middels`. Screenshots in the session:
  - the hut meeting with both people at the table
  - the call-out turn, with the event card beside the view
  - the full-width walk after the event
  - walking towards the building
  - Further checks: no button in the permit phase or in stage 3, no button at `?kvalitet=lav`, and no page errors. Focus returns to the button after Esc.
  - Not screenshotted: going up the stairs in the browser. The test in `walkMode.test.ts` covers the stairs.
- `npm run lint`, `npm test` (93 files, 1604 passed), `npm run build` and `npm run e2e` (20 passed) are green.
- After review: 21 findings patched. `npm test` (93 files, 1614 passed), lint, build and e2e (20 passed) are green.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Evidence | Route |
|---|---|---|---|---|---|
| 1 | gap, blind | The view's walking rules (allowed, end at stage 3, end on low) are untested | medium | only fakes in tests; WebGL not in jsdom | patch: pure `walkable(state, siteMotion)` in sceneState.ts, tested, used by view3d for both |
| 2 | gap | Hut line in the text alternative tested at mount only | medium | the app delivers it by `update` | patch: update-path test |
| 3 | gap | View-then-render order unpinned | medium | swapping it delays the button a week | patch: test with a view whose `canWalk` follows the last state |
| 4 | gap | Release of held keys on blur untested | low | direct fix | patch: test |
| 5 | blind | Help text wrong: arrows left/right turn, A/D step sideways | medium | `walkMode` key map | patch: text names each key |
| 6 | blind, edge | Focus lost when walking ends by itself | medium | tabindex removed, button hidden | patch: focus to the button, or the open step title; tested |
| 7 | blind | No reason read when walking ends by itself | low | direct fix | patch: `WALK.ended` |
| 8 | blind | `aria-label` on a generic div | low | ARIA needs a role | patch: `role="group"` and `aria-describedby` the help line |
| 9 | blind | Near plane 0.05 unnamed, z-fighting risk | low | 1:40 000 near/far | patch: `EYE_NEAR` 0.1 |
| 10 | blind | `inHutOn` tested on a hard-coded list | low | direct fix | patch: over `STEP_ORDER` |
| 11 | blind | Hut test skips Tidsplan and Risiko | low | direct fix | patch |
| 12 | blind, edge | `createWalker` drops `from.pitch` | low | direct fix | patch, tested |
| 13 | blind | Card `dispose` leaves walking state | low | direct fix | patch: release keys, reset |
| 14 | blind | AD-15 rule line contradicts the amendment; `place` not named | low | the rule still listed three calls | patch: rule names the optional calls; amendment names `place: 'hut'` |
| 15 | edge | Quality drop while not walking leaves the button | medium | `render` not re-run | patch: the view fires `walkend` anyway, the card re-renders; tested |
| 16 | edge | Focus lost when the form column hides after a decision | medium | `display: none` drops focus to body | patch: while walking, `render` moves focus from body to the stage |
| 17 | edge | Ctrl/Alt/Cmd shortcuts swallowed, keyup lost | low | direct fix | patch: modifiers release and pass; tested |
| 18 | edge | A new week can wall the student in | medium | `move` refuses every step | patch: `setSite` sends them to the door; tested (and a lost floor lets them down, tested) |
| 19 | edge | `lookAt` pitch unclamped, yaw arbitrary straight above | low | direct fix | patch, tested |
| 20 | edge | Pointer capture kept after walking ends | low | direct fix | patch |
| 21 | edge | A throwing `view.update` leaves the text stale | low | direct fix | patch: try/finally |
| 22 | blind | Epics 4.12 ACs (gate, site manager meeting, walk back) differ from this build | medium | the frozen intent records Oskar's 2026-12-09 choices; epics.md is other sessions' file today | defer: update the story text |
| 23 | blind | Floor named in the status line | low | not in this spec's intent | reject |
| 24 | blind | Touch users cannot move | low | desktop only (NFR-7); drag looks around | reject |
| 25 | blind | No spec and no sprint status in the diff | false | both are in the worktree; the diff covered app and planning only | reject |
| 26 | edge | Walking started during a call-out turns away from the site | false | turning to the speaker is the intent | reject |
| 27 | gap (other) | Two `WALK` constants in content (scene.ts, walk.ts) | low | different files, different keys; rename touches the prototype | reject |
| 28 | gap (other) | The view's own wiring still has no test | low | WebGL not in jsdom; rules moved to `walkable` (#1) | defer: test seam for createView3d (already listed from 4.11) |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm run lint && npm test && npm run build` -- expected: all green
- `cd FraTomtTilTak/app && npm run e2e` -- expected: green (stage 2 and axe unchanged)

## Review 2026-12-11 (the rest)

After PR #168 (drag and focus), the remaining findings of the 2026-12-11 review are closed on `fix/4-12-review-rest`:

- **Focus at stage 3:** when walking ends because the run reached stage 3, the app replaces the form after the card has moved focus to the old title. The card now checks again at the end of the task, and a focus lost to body goes to the new title (`focusStepTitle` in `card.ts`). Two tests in `card.test.ts`; the first fails on the old code.
- **Walking in view3d, and the event card while walking:** new `e2e/walk.spec.ts` with WebGL (`?kvalitet=middels`, fixed step). Holding W changes the picture, the event card is in view and does not overlap the 3D card, a decision keeps the walk, and Esc returns focus to the button.
- **Legg frem → Risiko:** `app.hut.test.ts` goes back by the rail; the card leaves the hut, and is back in it with Legg frem.
- **Pause and skip hidden while walking:** between events the run's panel (status, Pause/Fortsett, Hopp til neste hendelse) stays in a narrow column beside the walk; "Hendelser så langt" and the adviser come back with the overview. The help line names Space for pause. Covered by the same e2e test.
