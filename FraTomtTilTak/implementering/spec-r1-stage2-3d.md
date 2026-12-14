---
title: 'R1 follow-ups F3, F4, F6: follow and explore the site during the run'
type: 'feature'
created: '2026-12-11'
status: 'done'
baseline_commit: 'cb612eb808687148800e080f56ea20129332d761'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/app/docs/manual-test-plan.md'
  - '{project-root}/FraTomtTilTak/implementering/spec-4-11b-event-call-outs.md'
  - '{project-root}/FraTomtTilTak/implementering/spec-4-12-walk-around-the-site.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** In manual test round 1 (Trond, 2026-12-11, step 7–8) the student could not tell what was happening on the site during the run (F3), could only watch the camera (F4), and found the call-out speech bubble hard to see (F6).

**Approach:** One user goal: the student can follow and explore the site during stage 2. The card names the part being built and its week in a visible caption, outlines the active part in the scene and aims the camera at it (F3). In stage 2 the overview camera can be turned, tilted and zoomed with mouse, touch and keyboard, reset with a button, and a click (or Enter on the focused view) names a part or a worker in a short label (F4). Walk mode (4.12/4.13) stays the way to go in; its button sits in the same control bar, so it is found. The bubble becomes a large cream bubble with a dark rim, a gold ring and a leader line with a dot on the speaker (F6).

**Decisions:** The group approved fixing all R1 follow-ups (2026-12-11). Scope check said multi-goal by surface; "Keep all goals" and Checkpoint 1 "Approve and continue" were approved in advance by Trond, 2026-12-11.

## Boundaries & Constraints

**Always:**
- Orbit extends the existing overview camera (`cameraAt`/`framing` in `city.ts`); no second camera system and no OrbitControls. Walk mode keeps its own keys and drag.
- Keyboard on the focused view (stage 2, not walking): arrows turn and tilt, `+`/`-` zoom, `Home` resets, Enter or `I` names the next thing on the site, Esc hides the label. Space is never taken.
- Under `prefers-reduced-motion` the framing cuts instead of easing, the dot does not pulse and the bubble does not animate in. Orbit is the student's own move and works under reduced motion.
- No new assets; at most one extra draw call (the outline); works on all quality steps.
- Text in Norwegian, "du", no exclamation marks. New text on the bubble reaches 4.5:1 (tested in `styles.test.ts`).
- The caption and label are `aria-hidden`; their words reach screen readers through the existing text alternative and a `role="status"` line for the label.

**Never:** no engine change; no change to the event card, the adviser, the approval dialog, the debrief or the site office; no change to stage 1 or the meetings; no OrbitControls import.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Frame rising | week 34, frame 60 %, 5 of 7 floors | caption "Uke 34 · Råbygg 60 %" / "Etasje 5 av 7 reises · kran og betongpumpe"; outline around floor 5 | N/A |
| Groundworks | step ground, pit | outline around the pit; caption names the excavator | N/A |
| Permit / finished | step permit or finished | caption shows, no outline | N/A |
| Drag, wheel, keys | stage 2 overview | camera turns, tilts within limits, zooms within limits; sway stops until reset | N/A |
| Reset | button or Home | back to the swaying overview | N/A |
| Click on crane | pick | label "Tårnkran" + what it does; status line reads it | click on sky hides label |
| Walking | walk mode on | orbit keys and drag off; walk handles them | N/A |
| Fallback (no WebGL) | any stage 2 state | caption shows, no orbit controls | N/A |

</frozen-after-approval>

## Code Map

- `app/src/ui/scene/view3d.ts` -- overview camera (`placeCamera`, `target`, `frame`), bubble placement, tick loop. Add orbit state, eased aim, outline, pick/label, leader line.
- `app/src/ui/scene/city.ts` -- `cameraAt(angle, frame)`, `framing`, `swayAngle`; reuse unchanged.
- `app/src/ui/scene/card.ts` -- card HTML, walk bar, stage key/drag handling for walking; add caption, view controls (reset), orbit input, pick status. Reuse the walk bar (`.view-walk`).
- `app/src/ui/scene/sceneState.ts` -- `View3d` optional methods (fakes fit); `BuildProgress`.
- `app/src/ui/scene/siteState.ts` -- pure site data, `placeBubble`; add `bubbleLeader`.
- `app/src/ui/scene/site.ts` -- name the hut, fence and yard groups for picking.
- `app/src/content/scene.ts` -- text; add caption, labels, help text.
- New `app/src/ui/scene/orbit.ts` -- pure orbit maths and focus zone (tested).
- `app/src/styles.css` -- `.scene-bubble`, caption, label, leader, controls.
- Do not touch `ui/app.ts` Space handling (F2 is another branch).

## Tasks & Acceptance

**Execution:**
- [x] `ui/scene/orbit.ts` + test -- orbit state (turn, tilt, zoom, reset, key map), `orbitCamera`, `activeZone`, `focusY` -- pure, testable
- [x] `content/scene.ts` + test -- `activityCaption`, `PICK_LABEL`/`pickText`, `VIEW` help -- one source of text
- [x] `ui/scene/siteState.ts` + test -- `bubbleLeader(box, anchor)` -- leader from the bubble edge to the speaker
- [x] `ui/scene/site.ts` -- named groups for hut, fence, yard
- [x] `ui/scene/view3d.ts` -- orbit, eased aim, outline, pick/cycle/label, leader line and dot
- [x] `ui/scene/sceneState.ts`, `ui/scene/card.ts` + `card.test.ts` -- caption, controls bar, orbit input, pick status
- [x] `styles.css` + `styles.test.ts` -- bubble, caption, label, contrast pairs

**Acceptance Criteria:**
- Given stage 2 with WebGL, when the student drags, scrolls or uses the arrow keys on the focused view, then the camera turns/zooms and "Tilbakestill visning" returns it.
- Given a call-out, when the bubble shows, then it is cream with dark text, a leader line ends in a dot on the speaker, and it stays clear of the floor being built.
- Given `npm test`, lint and typecheck, then all pass, including the 6.4 axe test.

## Design Notes

Lenses: Vera's "one focal point at a time" (caption + outline + aim say the same thing) and Kai's "every visual says something; keep the frame budget" (the active-part frame is a DOM overlay with no draw call, picking only on click).

## Verification

**Commands:**
- In `FraTomtTilTak/app` (PowerShell): `npm test`, `npx tsc --noEmit -p .`, `npm run lint`, `npm run build`, `npm run check:bundle` -- all clean.

**Manual checks:**
- Real GPU, Chrome: drag/scroll/keys/reset, click labels on crane, workers, building; bubble at E2/E4/E8; 30 fps+ on medium with `?maaling`; reduced motion.

## Implementation Notes

- Approved in advance by Trond, 2026-12-11: scope check "Keep all goals", Checkpoint 1 "Approve and continue". Implemented directly in this session (no implementation subagent), from the spec.
- **Outline as a DOM frame:** the active part is marked by a dashed gold frame with a "Nå: <part>" tag, projected from the zone's 8 corners each frame like the bubble. A translucent mesh would land in GTAO's normal pass (AO halos) and `LineBasicMaterial` is 1 px on WebGL; the DOM frame costs no draw call and stays readable. It hides while walking, in the hut, and when it would fill over 80 % of the stage.
- **Camera aim:** in stage 2 the aim moves halfway from the framing's target to the active zone (`focusY`), gliding in the loop and cutting under reduced motion. Untouched, `orbitCamera` equals `cameraAt` (tested). Once the student turns the view, the sway stops until "Tilbakestill visning" or Home.
- **Orbit vs walk:** orbit is the overview camera with the student's angle, slope and zoom on top; walk mode (4.12) is unchanged and its button sits in the same bar, which now shows from the first week of stage 2. Orbit works on every quality step (it costs nothing per frame); walking still needs medium or high.
- **Labels:** a click (under 5 px of movement) raycasts the building and the site's named groups (hut, fence and yard were named for this); hidden objects are skipped (three's raycaster ignores `visible`). Enter or I on the focused stage steps through what shows. The label is `aria-hidden`; a `role="status"` line reads "<name>: <what it does>". A label on the building follows the weekly rebuild.
- **Bubble (F6):** cream (`--bubble-fill` = surface-sunken, resolved at `:root` so the card's token remap does not reach it), 16 px text, dark rim, 3 px gold ring, z-index over the other overlays, a gold leader line from the nearest bubble edge (`bubbleLeader`) to a dot on the speaker, which pulses unless reduced motion.
- Space is not used; with the stage focused, Space still reaches the app's pause handler (F2 is on another branch).
- Verified: `npm test` 97 files / 1733 tests pass (incl. the 6.4 axe test), `tsc`, `npm run lint`, `npm run build`, `npm run check:bundle` clean.

## Spec Change Log

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | self-review | Design Notes promised "one LineSegments"; the build uses a DOM frame. | low: GTAO and 1 px lines; the frozen intent says "outlines the active part", which the frame does. Design Notes updated. | fixed |
| 2 | self-review | The real camera, picking, overlay placement and frame rate are not unit-tested (need WebGL). | low: pure parts (orbit, zone, leader, texts, card wiring) are tested; the rest is on the manual GPU list. | deferred to manual check |
