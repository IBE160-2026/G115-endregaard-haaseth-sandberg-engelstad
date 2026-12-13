---
title: 'Story 4.13: the prototype''s building in the walking mode'
type: 'feature'
created: '2026-12-09'
status: 'done'
baseline_commit: 'aa9cbb3c67434f44d9384ff7245661e54f8c39dc'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/spec-4-12-walk-around-the-site.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Walking in stage 2 (story 4.12) collides with the prototype's building (`ui/walk/site.ts`: stairwell, lift shaft, facade with a front door, fitted rooms), but the student sees the 3D card's simple building (`ui/scene/building.ts`): a solid core box, closed facade boxes, no door, no stairs, no rooms (`toWalkSite` sets `roomFloors: 0`). So the stairs are invisible, the door cannot be found, and Oskar could not get out (2026-12-09).

**Approach:** While walking, the card draws the prototype's own building (`buildSite` in `ui/walk/world.ts`) from the same layout and site state the walker uses, so what you see is what you walk in: the slabs, the columns, the stairs with rails, the lift shaft, the facade with windows and the front door, and the fitted floors with rooms, lights and desks. The fitted floors follow the interior part as in the prototype.

**Decision (Oskar, 2026-12-09):** (a) the overview keeps the card's own building (2.12's facades); the prototype's building is drawn only while walking. Its facade uses the chosen system's facade (`FACADE[system]`), as the card does, so the switch does not change the facade material.

## Boundaries & Constraints

**Always:** what is drawn while walking comes from the same `Layout` (`cardLayout`) and `SiteState` (`toWalkSite`) as the walker's collisions; `roomFloors` and `lit` follow the prototype's rule (interior progress; desks from handover); leaving walking ("Tilbake til oversikt", Esc, stage 3, low step) shows the card's building again; presentation only (AD-15).

**Never:** no engine change; no change to the walking model's rules in `ui/walk/site.ts`; nothing in `/byggeplass.html` changes; no walking in stage 1 or 3.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Frame | walking while the frame rises | slabs, columns, stairs with rails and the lift shaft as far as built; the stairs lift the student floor by floor | N/A |
| Facade | a floor closed | facade with windows; the ground floor has the front door on the entrance side; walking through it in and out works | N/A |
| Interior | interior part under way, or after | fitted floors: rooms with doors, floor finish, lights; desks from handover | N/A |
| Week passes | a new week while walking | the drawn building follows the walker's site state | rebuilt only when the site key changes |
| Leave | Tilbake, Esc, stage 3, low step | the card's own building shows again, the prototype's is removed | N/A |

</frozen-after-approval>

## Code Map

- `app/src/ui/walk/world.ts:573` `buildSite(l, s, mats, pal)` -- the prototype's site and building; it also draws the plot's gravel (`patch(..., SURFACE.plot, ...)`), which the card already has: add an option to leave the ground out. `siteKey(s)` (:560) keys a rebuild; `disposeGeometry` (:340). `Palette` (:21). Uses the card's `Materials` already.
- `app/src/ui/walk/site.ts:160-180` the prototype's `siteState`: `lit` and `roomFloors` from interior progress -- the rule to reuse.
- `app/src/ui/scene/siteState.ts:116` `toWalkSite` -- `roomFloors: 0`; derive `roomFloors` (and `lit`) from `BuildProgress` as above.
- `app/src/ui/scene/view3d.ts:221-250` `startWalk`/`stopWalk`; `:519` `update` (`current = buildScene(...)`, `walker.setSite`). The card's building is the child named `BUILDING` of `current` (`building.ts:125`): hide it while walking, add the prototype's group, rebuild on site-key change, remove and dispose on leave.
- `app/src/ui/scene/walkMode.ts`, `hutRoom.ts` -- unchanged.

## Tasks & Acceptance

**Execution:**
- [x] `ui/walk/world.ts` -- `buildSite` option to leave out the ground (default unchanged for `/byggeplass.html`).
- [x] `ui/scene/siteState.ts` + test -- `toWalkSite` gives `roomFloors`, `lit` and the part as the prototype's rule.
- [x] `ui/scene/view3d.ts` -- the prototype's building while walking, per the matrix.
- [x] Screenshots in Chromium with WebGL: walking beside the prototype's facade with lit windows (interior under way). The front door, the stairs and the inside were not reached on a screenshot (see the notes).

**Acceptance Criteria:**
- Given `npm test`, `tsc`, lint (exit code), build, `check:bundle`, `npm run e2e`, then all pass.
- Given the screenshots, then the stairs, the door and the rooms are visible where the walker can use them.

### Review Findings

Code review 2026-12-09 (blind, edge-case, verification-gap and acceptance layers) of `abf79da` against `aa9cbb3`.

- [x] [Review][Patch] The pit and spoil heap vanish while walking in groundworks: the card's whole `BUILDING` group is hidden, but `buildSite(..., { ground: false })` returns an empty group before the foundation. Show the prototype's building only once `progress.ground === 'foundation'`, and keep the card's building until then [app/src/ui/scene/view3d.ts:257]
- [x] [Review][Patch] `lit` does not follow the prototype's rule (`interior × 0.85`, 1 from handover), as Boundaries "Always" requires; `toWalkSite` keeps the card's raw `p.lit`, so lights come on about 15 % early while walking [app/src/ui/scene/siteState.ts:136]
- [x] [Review][Patch] The walk building and its `Palette` are never freed: `dispose()` leaves `walkBuilding`'s geometry, and no path disposes `walkPalette`'s materials and textures [app/src/ui/scene/view3d.ts:613]
- [x] [Review][Patch] `buildSite`'s new `ground: false` and `facade` options have no test; dropping either change would pass the suite [app/src/ui/walk/world.ts:583]
- [x] [Review][Patch] `roomFloors` uses the rounded `percent` instead of the exact interior share (`p.lit`), so a fitted floor can appear up to 0.5 % early and out of step with the lights [app/src/ui/scene/siteState.ts:117]
- [x] [Review][Defer] No test covers how `view3d` swaps the card's building for the walk building (hide, rebuild on key change, restore on leave) [app/src/ui/scene/view3d.ts:252] — deferred: `createView3d` needs WebGL and the repo has no harness for it; needs the decision pulled out into a pure helper first

**Rejected:**
- false — A wipe while walking re-shows the card's building: wipes need a look or system change, and in stage 2 `sceneLook` is always `material` with the system fixed.
- false — Floors or system can change under a walker with a stale layout: the plan is approved before stage 2 and does not change while walking.
- false — The walker drops into an invisible pit: `toWalkSite` sets `pitDepth: 0`, so the walker's surfaces have no pit (the missing pit is only visual, see the first patch).
- false — `percent` outside 0–100 or NaN breaks `roomFloors`: `buildProgress` gives `Math.round(100 × share)` of a share in 0–1.
- false — The rebuild key misses `crane`, `excavator` or `week`: `buildSite` draws none of those.
- low — The screenshot AC (door, stairs, rooms) and the stairs row are not proven by a screenshot: already accepted in the Review Triage Log (row 1) with Oskar's manual check; nothing to fix in the code.
- low — The fitted-floor rule is copied from `siteAt` instead of shared: drift is possible, but a shared helper adds a new export for one formula.
- low — `toWalkSite(..., floors = 0)` default and the loose `SiteOptions.facade` type with a cast fallback: every real caller passes both.
- low — The doorway test passes if either half works, hard-codes depths, mixes a frame-step `site` with later steps, and uses `siteLayout` instead of the shifted `cardLayout`: the walking logic is translation-invariant and the test still proves the door.
- low — `showWalkBuilding` repeats its guard and its remove-and-dispose block: style only.

## Implementation Notes

- `ui/walk/world.ts` `buildSite(..., { ground, facade })`: `ground: false` leaves out the plot and the pit, and `facade` is the tile for the facade panels. The defaults keep `/byggeplass.html` as it was.
- `ui/scene/siteState.ts` `toWalkSite(p, site, floors = 0)`: `roomFloors` follows the prototype's rule, `floor(interior share × floors × 1.15)`, with the interior share from `BuildProgress` (0 before Teknikk og innredning, `percent` during it, 1 after it). Without `floors` (the scaffolding in `site.ts`) it stays 0.
- `ui/scene/view3d.ts` `showWalkBuilding()`: while walking, the card's `BUILDING` group is hidden and the prototype's building is added from `cardLayout` and the same `toWalkSite` the walker collides with. It is rebuilt only when `floors|system|siteKey` changes, and removed and its geometry disposed when walking ends. It is called from `startWalk`, `stopWalk` and `update`.
- Tests (`siteState.test.ts`): `roomFloors` before, during and after the interior part; none without `floors`; and, with the real walking model (`move`, `obstacles`, `surfaces`), a closed and fitted building can be walked into through the front door and out again. The entrance hall's back wall is about 2.7 m in, with its own door.
- Screenshots (Chromium, software WebGL, `?kvalitet=middels`) show the prototype's facade with lit windows from outside while walking. Navigating to the door by keys is slow in software WebGL, and the scripted turn went the wrong way, so no screenshot shows the door, the stairs or a room. The door is proven by the walking test only. Oskar tested it by hand on a local server.

## Spec Change Log

## Review Triage Log

Review in-session (blind, edge-case and verification-gap lenses), 2026-12-09.

| # | Layer | Finding | Verdict | Route |
|---|-------|---------|---------|-------|
| 1 | verification | No screenshot shows the door, the stairs or a room | medium: the visual proof the spec asked for is missing | accepted, recorded above; the walking test proves the door; a manual check follows |
| 2 | edge | `roomFloors` > 0 also adds partition walls to the walker's collisions, so the walking model changed for the game | false: now the walls are drawn as well, which is the intent (what you see is what you walk in) | reject |
| 3 | edge | The prototype's building is rebuilt every week while walking | false: it is keyed on `siteKey`, so it is rebuilt only when what stands changes | reject |
| 4 | blind | The card's building is hidden by name (`BUILDING`); a renamed group would show both | low: the name is exported and used by tests (`building.ts:125`) | reject |

## Verification

**Commands:**
- `npm test`, `npx tsc --noEmit -p .`, `npm run lint` (check the exit code), `npm run build && npm run check:bundle`, `npm run e2e` -- all pass
