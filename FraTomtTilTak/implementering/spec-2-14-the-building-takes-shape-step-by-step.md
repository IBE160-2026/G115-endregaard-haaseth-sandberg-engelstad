---
title: 'Story 2.14: The building takes shape step by step in the plan'
type: 'feature'
created: '2026-12-07'
status: 'draft'
baseline_commit: 'ff40fdce849b9aaba241c2a9bb50d49618c04215'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The 3D card shows the finished building with facade and materials from the first moment in Konsept, so a choice adds nothing the student can see (Oskar, 2026-12-07: «først et omriss av etasjer … så kommer det til hvordan det skal se ut»).

**Approach:** Three looks for stage 1: empty (Oppdrag), outline (Konsept until the student chooses a system) and material (after a system choice, or after leaving Konsept with the preselected one, and on every later step). The outline is one thin slab and edge per floor, no facade or windows. Story 2.14 in `epics.md`.

## Boundaries & Constraints

**Always:** the look is pure data on `SceneState` and decided by a pure function, testable without a DOM; the city block (2.12), the limit line and the red over-limit floors stay in every look; a change between looks, or of the system, is a transition of at most 0.5 s and cuts under `prefers-reduced-motion`; the static drawing and the text alternative follow the look.

**Never:** no change to stage 2 (story 4.10), the engine, the figures or the layout; no new log entry kind; a floors change alone is not animated.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Oppdrag | meeting | empty plot and dashed limit, as now | N/A |
| Konsept, untouched | 5 floors cast preselected | outline of 5 floors; header "5 etasjer · omriss · fotavtrykk … m²"; text "Omriss av 5 etasjer, 20 m høyt, på en tomt på … m² i et bykvartal ved en gate. Høydegrense 28 m." | N/A |
| Floors change in outline | slider to 8 | outline of 8 floors, top floor red, limit line red | N/A |
| System chosen | any system radio, also clicking the preselected one | material look of that system | N/A |
| Leave Konsept untouched | "Neste" to Tidsplan | material look (cast) on Tidsplan and later | N/A |
| Back to Konsept | after leaving it | stays material | N/A |
| Reduced motion | any look or system change | cut, no transition | N/A |

</frozen-after-approval>

## Code Map

- `app/src/ui/scene/sceneState.ts` -- `ConceptFacts`, `BuildingState`, `sceneState(facts)`; add `look: 'outline' | 'material'` to the facts and the building state, and a pure `sceneLook(step, systemChosen)`.
- `app/src/ui/app.ts:259` `renderScene(step)` -- builds facts via `conceptFacts`; `:975` the `system` radio handler (fires on `change` only; a click on the checked radio fires none).
- `app/src/ui/store.ts:47` `UiState`/`INITIAL_UI` -- add `systemChosen: boolean`.
- `app/src/engine/playthrough.ts` -- `log` has `{kind:'stepLeft', step:'konsept'}` when Konsept was left; read it, do not change the engine.
- `app/src/ui/scene/building.ts:110` `buildScene` -- material building; add the outline branch; `disposeScene` frees non-shared materials.
- `app/src/ui/scene/view3d.ts:218` `update(state)` -- swaps the group at once; `reducedMotion` at :39; `tick` loop at :149.
- `app/src/ui/scene/card.ts:35` `elevationSvg`, `:61` header -- static drawing and header.
- `app/src/content/scene.ts` -- `SceneText`, `sceneHeader`, `describeScene`; `card.ts` maps `SceneState` to `SceneText` (`toText`).
- `app/docs/manual-test-plan.md` -- 3D card rows (2.4, 2.12).

## Tasks & Acceptance

**Execution:**
- [ ] `app/src/ui/scene/sceneState.ts` + test -- `look` on the state; `sceneLook` for each stage 1 step.
- [ ] `app/src/ui/store.ts`, `app/src/ui/app.ts` + test -- `systemChosen` set by a system radio change or a click on the checked radio; the look passed to `sceneState`; a new playthrough starts with false.
- [ ] `app/src/ui/scene/building.ts` + test -- the outline: per floor a thin translucent slab and its edges as lines, plus the over-limit tint and the limit line.
- [ ] `app/src/ui/scene/view3d.ts` -- a 0.4 s upward wipe from the old look to the new on a look or system change (local clipping on cloned materials), cut under reduced motion.
- [ ] `app/src/content/scene.ts`, `app/src/ui/scene/card.ts` + tests -- "omriss" in header and text; the drawing draws outline floors without fill.
- [ ] `app/docs/manual-test-plan.md` -- rows for the outline, the choice, the transition and reduced motion.

**Acceptance Criteria:**
- Given `npm test`, `tsc`, `npm run lint`, `npm run build`, `check:bundle` and `npm run e2e`, then all pass.
- Given headless Chrome at 1440 × 900 with `?ramme&kvalitet=lav`, then a screenshot of Konsept shows the outline, and after choosing steel the steel facade.

## Design Notes

The wipe: the new building is clipped to y < h and the old to y > h, h going from ground to roof in 0.4 s; materials are cloned for the wipe so shared cached ones are never clipped, and the old group is disposed after. Plot and limit line come from the new group only.

## Verification

**Commands:**
- `npm test`, `npx tsc --noEmit -p .`, `npm run lint`, `npm run build && npm run check:bundle`, `npm run e2e` -- all pass

**Manual checks:**
- `?ramme`: Konsept outline, move floors, choose CLT, watch the wipe; with reduced motion it cuts.
