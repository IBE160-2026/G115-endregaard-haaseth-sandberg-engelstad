---
title: 'The 3D card frames the roof and the limit line at every height'
type: 'bugfix'
created: '2026-12-11'
status: 'done'
baseline_commit: 'fee40a4f72442952c9aef2614ead633e13f8a921'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** At 8 floors with materials, the roof and the dashed height-limit line are cut off at the top of the 3D card (manual test plan, story 2.12 row 2, "fails in part"; Oskar's issues.md, 2026-12-08). The camera is framed on the building's height alone. It leaves no room for the roof rim above it, and none for the limit line (S9, 28 m) when the building is lower than it.

**Approach:** Frame the orbit camera on the highest thing that must stay visible: the building's top plus its roof rim, or the limit line, whichever is higher, plus a small margin. Prove it with a test that projects the top corners through the real lens (fov 32°) and checks that they fall inside the picture.

## Boundaries & Constraints

**Always:** Keep `framing()` pure and in `ui/scene/city.ts`. The existing "clear view from every angle" test keeps passing. The look at 3–7 floors changes as little as possible: the camera may move back, but the building should still fill the card. Reduced motion and the sway are unchanged.

**Never:** Do not change walk mode (`fromEye`, `EYE_FOV`), the room view or the wipe. Do not change the building, the roof or the limit line itself.

## I/O & Edge-Case Matrix

| Scenario | Input | Expected |
|---|---|---|
| 8 floors, any system | heightM = 8 × floor height (above 28 m) | The roof rim's top corners are inside the picture, with a margin, from every sway angle |
| 3 floors | heightM below 28 m | The limit line at 28 m is inside the picture from every sway angle |
| Empty plot | `kind: 'empty'` | Framed on the limit line, as today |

</frozen-after-approval>

## Code Map

- `app/src/ui/scene/city.ts:259-272` -- `framing(heightM, w, d)` gives `targetY = 0.42 h` and `distance = span × 1.45 + 24`; `cameraAt(angle, f)` puts the camera at `targetY + 0.32 × distance`. Extend `framing` (or its input) so the highest point it frames is a parameter.
- `app/src/ui/scene/view3d.ts:571,596` -- `height` is `state.heightM` for a building and `heightLimitM` when empty, and goes to `framing`. Pass the highest visible point here. The orbit camera is `PerspectiveCamera(32, aspect, …)` (line 99); the aspect follows the card (`resize`, line 166).
- `app/src/ui/scene/cityScene.ts:104` -- the roof rim is a 0.9 m box on top of the building.
- `app/src/ui/scene/sceneState.ts:125,150-176` -- `heightLimitM` (S9) and `heightM`, `floorHeightM`.
- `app/src/ui/scene/city.test.ts:74-90` -- the clear-view test over plots, heights and sway angles. Add the fit test next to it, with the same loops.

## Tasks & Acceptance

**Execution:**
- [x] `ui/scene/city.ts` + `city.test.ts` -- framing on the highest visible point, plus a test that the top corners and the limit line project inside a 32° vertical lens with a margin, for heights 3–8 floors and every sway angle (the narrowest card aspect in use for the horizontal check).
- [x] `ui/scene/view3d.ts` -- pass max(roof top, limit line) to `framing`.
- [x] `app/docs/manual-test-plan.md` -- note under 2.12 row 2 that the framing was fixed (date, this spec), so the row can be rerun.

**Acceptance Criteria:**
- Given 8 floors in any system, when the card shows the building, then the roof and the limit line are fully inside the card.
- Given 3–7 floors, when the card shows the building, then the framing still fills the card (the building is not visibly smaller than before by more than the added margin).

## Implementation Notes

- `framing(heightM, w, d, topM = heightM)` keeps `targetY = 0.42 h` and only backs the camera off: the distance is the old one or the least distance at which `topM`, half a plot diagonal behind the target, sits under the picture's top edge less an 8 % margin, whichever is larger. The top edge holds the camera's horizontal right axis, so that bound is exact up and down.
- `frameTop(buildingM | null, limitM)` gives max(building + `ROOF_M` (2 m, the plant room), limit); the empty site gives the limit, so its framing is unchanged. `OVERVIEW_FOV` (32°) moved from `view3d.ts` to `city.ts`, so the test and the lens share it.
- Distances (steel, real plots): 3 floors +0 %, 4 +1.6 %, 5 +1.0 %, 6 +0 %, 7 +4.7 %, 8 +10.3 %.
- The fit test checks every concept (4 systems × 3–8 floors, real footprints and plots) both ways at aspect 1 (stage 3 at 1024 × 900 px is about 328 × 316 px; the game stage is 1.45 or wider), and every plot × height of the clear-view loops up and down only. The clear-view test now uses the new framing too. The empty site's corners can leave a narrow card's sides, as before; only its vertical fit is checked.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Evidence | Route |
|---|---|---|---|---|---|
| 1 | inline (main session) | Is the closed form right? | false | camera height targetY + RISE·d; a point at depth d + half-diagonal fits when (camY − topM)/(d + behind) ≥ drop, which solves to the code; the fit test projects through the real 32° lens at 13 angles | reject |
| 2 | inline (main session) | Tall narrow windows can still cut the sides | low | the horizontal check assumes a square-or-wider card; the game targets 1024 px and wider | reject |
| 3 | inline (main session) | Manual row 2 needs a GPU rerun | low | noted in manual-test-plan.md; not code | reject |

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npx tsc --noEmit` (in `FraTomtTilTak/app`) -- all pass
- `npm run shot` at 8 floors steel and at 3 floors, if it runs headless -- the roof and the limit line are inside the picture

**Result (2026-12-11):** tests 1702 passed, lint and tsc clean. Headless Playwright screenshots (a one-off script, `?ramme&seed=1&kvalitet=lav`, 1440 × 900 and 1024 × 900, two frames 6 s apart) show the whole roof at 8 floors steel and the dashed limit line at 3 floors inside the card, the line close to the top edge as before.
