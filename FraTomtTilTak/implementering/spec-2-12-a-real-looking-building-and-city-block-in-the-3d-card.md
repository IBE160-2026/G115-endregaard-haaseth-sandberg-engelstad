---
title: 'Story 2.12: A real-looking building and city block in the 3D card'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: '96e0375620739be2f40daced519402670887df78'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/DESIGN.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The 3D card shows the building on a lawn with five plain blocks and one street. It does not yet look like a real site in a real city: no lit rooms, pavement, street lights, trees, people or traffic, and only one quality step.

**Approach:** Keep story 2.4's building and daylight, and add a city block around it that loads after the plain scene: lit and dark rooms, varied neighbours with windows, streets with pavement and kerbs, street lights, trees, and pedestrians and cars on fixed paths outside the plot. Three automatic quality steps; the top one adds 2K facade textures. Story 2.12 in `epics.md`, DESIGN.md "3D scene".

## Boundaries & Constraints

**Always:** CC0 assets only, each listed in `assets/textures/SOURCES.md` (or a sibling `SOURCES.md`); the student's building and the dashed limit stay in clear view; nothing moves under `prefers-reduced-motion`; the card pauses when hidden; `View3d` stays `update`/`setActive`/`dispose`.

**Decision (Oskar, 2026-12-07, sketch `figur-skisse.png`):** people and cars are built in code as correctly proportioned shapes with real materials (clear-coated car paint, glass, tyres and rims, cloth), with a few variants of each. Downloaded (CC0): street lamps from Poly Haven (`street_lamp_01`/`02`, 1K glTF, about 2 MB each), leaf atlases and bark from ambientCG for trees built in code (trunk and branches with leaf cards), and 2K facade maps. Realistic tree, people and car models are not used (the smallest CC0 tree is 101 MB).

**Never:** no game assets, no photos from project websites; no crane, scaffolding, machines or workers (story 4.11); no change to time of day (story 2.4's daylight until the group decides); nothing on the plot except the building.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First visit | card mounts | plain 2.4 scene first, the city block appears when its files have loaded | a failed city file leaves the plain scene, no error shown |
| Every concept | any floors, system, plot size | no neighbour, tree, lamp, person or car inside the plot or in the camera's line to the building | N/A |
| Slow machine | sampled fps below 32, then still below | step down: high → medium (no people/cars, 1K textures) → low (2.4's low) | N/A |
| Reduced motion | `prefers-reduced-motion` | people and cars stand still, camera still | N/A |
| No WebGL | | static drawing and text alternative as today | N/A |

</frozen-after-approval>

## Code Map

- `app/src/ui/scene/view3d.ts` -- renderer, composer (GTAO), 2-step quality drop (`QUALITY`, `goLow`), drift camera, visibility pause; `createView3d` resolves after `mats.preloadAll()` + sky. Extend to 3 steps and add the city after resolve.
- `app/src/ui/scene/building.ts` -- `createSurroundings` (grass 600 m, one street at `siteD/2 + 10`, 5 neighbour boxes), `buildScene` (walls, slab edges, instanced window frames/panes, roof, red over-limit tint, limit line), `siteSize()`. Lit rooms go on the panes (`InstancedMesh.setColorAt` / emissive).
- `app/src/ui/scene/materials.ts` -- `FACADE`, `SURFACE` tiles, `Materials` cache, `metricBox`/`metricPlane` (UVs in metres). Add pavement/kerb tiles and a 2K variant of the chosen facade.
- `app/src/ui/scene/sceneState.ts` -- `SceneState` (plot size, footprint, floors); the view's only input.
- `app/src/content/scene.ts` -- `describeScene`; add one short street clause. Test in `scene.test.ts`.
- `app/assets/textures/` + `SOURCES.md` -- 1K CC0 set from 2.4; `app/src/ui/scene/{world,props,cast}.ts` stay parked (4.11).
- `app/docs/manual-test-plan.md` -- 3D card rows (story 2.4) to extend.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/ui/scene/city.ts` (new) + test -- pure layout: neighbours, streets, pavement, kerbs, lamps, trees and the paths for people and cars from `siteSize()` and the plot; a test checks nothing lies inside the plot or the camera corridor for every concept.
- [x] `app/src/ui/scene/traffic.ts` (new) + test -- people and cars moving along the paths; a pure `positionAt(path, t)`; frozen under reduced motion.
- [x] `app/src/ui/scene/building.ts` -- lit and dark rooms (seeded per window, stable across updates).
- [x] `app/src/ui/scene/materials.ts`, `app/assets/textures/**`, `SOURCES.md` -- pavement and kerb materials; 2K maps for the four facades, loaded only on the high step.
- [x] `app/src/ui/scene/view3d.ts` -- city added after the plain scene; three quality steps; `?kvalitet=lav|middels`.
- [x] `app/src/content/scene.ts` + test -- street clause in the text alternative.
- [x] `app/docs/manual-test-plan.md` -- rows for the block, the steps and reduced motion.

**Acceptance Criteria:**
- Given `npm test`, `npm run build`, `npm run check:bundle`, `npm run lint` and `npm run e2e`, then all pass.
- Given headless Chrome at 1440 × 900, then screenshots of Konsept for each system show the block, and the building and limit line are unobstructed.

## Implementation Notes

- Implemented in the session (no subagents) in worktree `../G115-2-12`, branch `feat/2-12-real-city-block` from `main` (`96e0375`).
- `city.ts` (pure): the block from `siteSize()`: main street on the camera side (+z) and a side street on −x, raised pavements (the boxes' sides are the kerbs), 8 neighbours of 12–34 m in brick, glass and curtain wall behind and beside the site, street lights every 24 m, trees on the far pavement and beyond the site's ends, and routes for people and cars. Routes are polylines that start and end over 80 m away and turn the corners, so a mover never pops in or out in view. `framing`/`cameraAt` are story 2.4's camera, moved here so the test uses the same numbers.
- The camera no longer circles (2.4): it sways 0.65 ± 0.45 rad on the street side over 3½ minutes, so no neighbour comes between it and the building. `city.test.ts` checks, for 8 plot sizes × 6 heights × 13 angles, that no neighbour or tree crown crosses the lines from the camera to the building's centre, front foot and four top corners, and that nothing stands or moves on the site; checked by adding a blocking building, which the test caught.
- `cityScene.ts`: loads the lamp glTF (Poly Haven), paving, bark and leaves (ambientCG); trees are an instanced trunk and 130 instanced leaf cards each (0.85 m), with leaf-shaped shadows (custom depth material).
- `traffic.ts` (Oskar's choice A): 18 people and 12 cars built in code with shared geometry; people swing their legs; all cars drive at 9 m/s so cars sharing a lane never pass through each other.
- `building.ts`: about a third of the punched windows show a faint warm room (`isLit`, fixed per side/floor/bay). The curtain wall got a glow first; in daylight it read as brown panels, so it was dropped.
- `quality.ts` + `view3d.ts`: three steps (high: 2K facades, people and cars, AO, 4096 shadows; medium; low), `?kvalitet=hoy|middels|lav` fixes a step and turns the automatic drop off; otherwise the drop samples again after each step down. The city loads after the plain 2.4 scene and replaces its surroundings; a failure leaves the plain scene.
- Assets: 2K colour and normal maps for the four facades (3.3 MB), paving, bark, leaves (0.4 MB) and the lamp (0.8 MB), re-encoded with ffmpeg; `dist` textures, sky and models 9.7 MB (budget 15 MB). `SOURCES.md` lists them.
- `describeScene` says "… i et bykvartal ved en gate." (one clause).
- e2e (`e2e/city.spec.ts`, desktop only, serial): a blocked `models/` request leaves the 3D scene without errors; the camera moves; under reduced motion the canvas stands still. They use `?kvalitet=lav`: headless Chromium draws WebGL in software at about 2 frames per second on the high step (34 s per screenshot). The frame smoke test now also uses `kvalitet=lav`, since the heavier default scene starved it beside the 3D tests.
- Verified: `npm test` 1161 passed and 13 todo; `tsc`, `lint`, `build`, `check:bundle`; `npm run e2e` 9 passed twice. Screenshots of every system at `kvalitet=hoy` in headless Chrome.

## Spec Change Log

## Review Triage Log

Review in the session through the three lenses (blind, edge case, verification gap), no subagents. Findings from looking at the screenshots during implementation are included.

| # | Lens | Finding | Verdict | Route / evidence |
|---|------|---------|---------|------------------|
| 1 | Edge (screenshot) | Movers wrapped back to the start of straight routes that ended at the side-street corner, in view | medium | patched before review: polyline routes round the corners; a test checks every route ends over 80 m away |
| 2 | Blind | Leaf cards cast square shadows | low | patched: custom depth material with the leaf alpha |
| 3 | Edge | Cars on routes sharing a lane had different speeds and could drive through each other | low | patched: one speed for all cars |
| 4 | Blind (screenshot) | The curtain-wall glow read as brown panels in daylight | low | patched: dropped for steel; lit rooms dimmed for the others |
| 5 | Verification gap | The matrix rows "failed city file" and "reduced motion" had no automated test | medium | patched: `e2e/city.spec.ts` |
| 6 | Verification gap | The default frame now loads the heavy high step, and the frame smoke test timed out beside the 3D tests | medium | patched: smoke test on `kvalitet=lav`, 3D tests serial; e2e 9/9 twice |
| 7 | Edge | `?kvalitet=toString` would match an inherited name (`in`) | low | patched: `Object.hasOwn`, with a test |
| 8 | Verification gap | Nothing automated checks that people and cars show only on the high step (`traffic.group.visible`) | low | rejected: settings are tested in `quality.test.ts` and the wiring is one line; manual rows 3 and 5 |
| 9 | Edge | Pedestrians on the side street's far pavement cross the main street through traffic | low | rejected: cosmetic, at 80–130 m; a crossing would be new scope |
| 10 | Edge | Textures that finish loading after `dispose()` stay in the disposed cache | low | rejected: the view is disposed only when the card leaves; a guard adds state for a rare case |
| 11 | Blind | `PCFSoftShadowMap` is deprecated in three 0.186 (console warning) | low | deferred: pre-existing since story 2.4 |

## Verification

**Commands:**
- `npm test`, `npx tsc --noEmit -p .`, `npm run build && npm run check:bundle`, `npm run lint`, `npm run e2e` -- all pass

**Manual checks:**
- `?ramme`, Konsept with each system and 3 and 8 floors; `?kvalitet=middels` and `?kvalitet=lav`; reduced motion in DevTools.
