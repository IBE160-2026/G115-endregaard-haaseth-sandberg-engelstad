---
title: 'Story 4.11: A working construction site in 3D (part A + C)'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_commit: 'a6926119514eabff0d3744330c692c29af027ebc'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Since 4.10 the building rises in stage 2, but the plot around it is empty. You cannot tell the phase from the site, and you cannot see the crew you hired.

**Approach:** A pure `siteState` says what stands on the plot in a week, and how many workers are on it. A new `ui/scene/site.ts` draws it in the 3D card: a fence, site huts, an excavator, a tower crane, scaffolding and workers in hard hats. It also animates them while the run plays. It builds these from the walk-around prototype's parts. The three parked v0.5 files are deleted.

**Decisions (Oskar, 2026-12-08):**
- 4.11 is split. The event call-outs (part B) are deferred to `deferred-work.md` as their own story.
- `world.ts`, `props.ts` and `cast.ts` import v0.5 modules that no longer exist, so they are deleted, not repaired.
- The prototype (PR #101) is merged to `main`. 4.11 stays in the 3D card and imports the prototype's parts from `ui/walk/world.ts` and `ui/walk/site.ts`. They are not rebuilt.
  - `createCrane`, `createExcavator`, `createFigure`, `buildYard` and `buildScaffold`
  - `Palette`, `siteLayout` and `SiteState`

  The prototype keeps its own page. 4.11 does not change how the prototype looks or behaves.

## Boundaries & Constraints

**Always:**
- `siteState(progress, hired, active)` is pure and returns a `CardSite`. It reads `BuildProgress.step` (4.10):
  - **Fence, containers and site huts:** from Grunnarbeid through Overlevering. They are gone at `finished` and during Prosjektering.
  - **Excavator:** Grunnarbeid only.
  - **Tower crane:** Råbygg and Tett bygg. It is gone from Teknikk og innredning, so it is down before handover.
  - **Scaffolding:** as in the prototype's `buildScaffold`, from late Råbygg (over 70 %) through Tett bygg.
- **Workers:** `S27 + hired` while the site is open, otherwise 0.
  - `hired` is the `h` of an `eventDecided` hire on the current part, and 0 on any other part. So hired workers leave when their part is done.
  - `describeScene` adds "<n> arbeidere på plassen" to the progress sentence.
  - On the low quality step, one figure stands for up to 4 workers. The text count stays exact.
- **Animation:** it runs only when `active` is true (the run is playing, not waiting, not on the path comparison) and not under `prefers-reduced-motion`.
  - The crane's jib turns and the hook moves between the ground and the top of the raised floors.
  - Workers walk loops on the ground outside the footprint. Some stand on the top slab at its back half, so they never hide the floor being built from the street-side camera.
  - Workers who arrive walk in from the site gate, and workers who leave walk out to it. Under reduced motion they appear and disappear.
  - When the run is stopped, everything stands still, and the site still shows the phase.
- **Quality:** `STEP_SETTINGS` gets `siteFigures` (1 on high, 4 on medium and low) and `siteMotion` (false on low). The site is reduced before the city.
- `building.test.ts` covers the items deferred from 2.4: the red floors over the limit, the limit line colour and the window counts.
- `world.ts`, `props.ts` and `cast.ts` are deleted and taken off the parked lists in `vite.config.ts`, `tsconfig.json` and `biome.jsonc`.

**Never:**
- no speech bubbles or call-outs (part B)
- no walking camera (4.12)
- no engine change
- no change to `ui/walk/*` or `/byggeplass.html` other than exporting what the card needs

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Permit | step `permit` | nothing on the plot, 0 workers | N/A |
| Groundworks | step `ground` | fence, huts, excavator, 24 workers | N/A |
| Frame, hired 12 | `hire` h=12 on frame | crane, scaffold, 36 workers, "36 arbeidere på plassen" | N/A |
| Hire on an earlier part | h=8 on ground, step `frame` | 24 workers | N/A |
| Interior | step `interior` | fence and huts, no crane or scaffold | N/A |
| Finished | `finished` | nothing on the plot, 0 workers | N/A |
| Low quality | 36 workers | 9 figures, text says 36 | N/A |
| Stopped or reduced motion | `active` false | site drawn, no motion | N/A |

</frozen-after-approval>

## Code Map

- **New `ui/scene/site.ts`:**
  - pure `siteState` and `CardSite` (named so, as `ui/walk/site.ts` already has a `SiteState`), plus `figureCount(workers, perFigure)`
  - `toWalkSite(progress, site)`, which maps 4.10's `BuildProgress` to the prototype's `SiteState`. `buildScaffold` and `Crane.update(dt, slabTop)` read it.
  - `workerSpots(n, dims)`, which places workers and is tested for the footprint and back-half rule
  - `createSite(mats)`, returning `{group, set(site, dims, step), animate(dt)}`. It uses shared geometry, as `traffic.ts` does.
  - **The prototype's parts:**
    - `createCrane`, `createExcavator`, `createFigure`, `buildYard`, `buildScaffold` and `Palette` from `ui/walk/world.ts`
    - `siteLayout(concept)` from `ui/walk/site.ts`, which places the building off-centre.

    The card's site group is moved by minus the centre of `layout.building`, so the building sits at the card's origin, as 4.10 draws it.
- `ui/scene/sceneState.ts`: `ConceptFacts` and `BuildingState` get an optional `site`.
- `ui/scene/view3d.ts`:
  - `update` passes `state.site` to the site object.
  - `tick` calls `animate(dt)` when `site.active && STEP_SETTINGS[step].siteMotion && !reducedMotion`.
  - `apply` re-sets the figures per step.
  - `disposeScene` frees the site.
- `ui/scene/quality.ts`: `siteFigures` and `siteMotion`. The test is `quality.test.ts`.
- `content/scene.ts`: `progressSentence(p, floors, workers?)`, plus the workers clause.
- `ui/app.ts` `renderRunScene`:
  - `hired` comes from `state.log` (`kind === 'eventDecided'`, `choice.option === 'hire'`, `event.part === progress.step`).
  - `active = ui.playing && !isWaiting(f) && ui.comparing === null`, and stage 3 is never active.
- Delete `ui/scene/world.ts`, `props.ts` and `cast.ts`. Edit the parked lists in `vite.config.ts` (`parked`), `tsconfig.json` (`exclude`) and `biome.jsonc`.

## Tasks & Acceptance

**Execution:**
- [x] `ui/scene/site.ts` + `site.test.ts`: state, figures, spots, objects per step (no DOM)
- [x] `ui/scene/quality.ts` + test: the two settings
- [x] `ui/scene/sceneState.ts`, `view3d.ts`: site in the state and the view, animation gated
- [x] `content/scene.ts` + test: the workers clause
- [x] `ui/app.ts` + `ui/app.run.test.ts`: hired workers and the count in the text
- [x] `ui/scene/building.test.ts`: the deferred 2.4 items
- [x] Delete the parked files and edit the three config lists
- [x] `implementering/sprint-status.yaml`: 4-11 `done` in the merging PR (B6)

**Acceptance Criteria:**
- Given a `SceneState` for a week, when a test runs without a DOM, then it checks which site objects are there for each part.
- Given "Leie inn arbeidere" with h=12 confirmed, when the run continues, then the text says 36 workers until that part is done, and 24 after.
- Given a laptop, when the site renders, then the card stays at 30 fps or more, with the automatic quality drop as the fallback.

## Implementation Notes

- Implemented and reviewed in this session without subagents (Oskar merges his own PRs on 2026-12-08). The story was claimed first as draft PR #113 (B5). The prototype, PR #101, was merged to `main` before implementation started.
- **Split by bundle:**
  - The pure part is `ui/scene/siteState.ts`: `CardSite`, `siteState`, `figureCount`, `cardLayout`, `ringPoint`/`ringLength`, `workerSpots` and `toWalkSite`. `ui/app.ts` imports it without `three`.
  - The drawing is `ui/scene/site.ts` (`createSite`), loaded only with the 3D view. `check:bundle` is clean.
- **Prototype changes:** two, in `ui/walk/world.ts`. The fence moved out of `buildStatic` into an exported `buildFence`, and `buildHut` is now exported. The prototype draws the same as before, and its tests pass.
- **Bug found by the tests:** swapping the scaffold re-ordered the site's groups. The scaffold now lives in a fixed holder, and the groups are named (`SITE_PARTS`).
- **Parked files:**
  - The parked list is empty in all three configs. `parked.test.ts` still checks that they agree.
  - Two tests of the parked mechanism planted `src/ui/scene/world.ts` and were removed with it: "fails on importing a parked v0.5 file" (architecture) and "ignores a parked file" (lint).
  - The `deferred-work.md` entry from 2.4 (un-park the scene files) is done.
- **Test changed:** the 4.10 app test now expects "24 arbeidere på plassen." in the sentence.
- **Screenshots** (`.shots/oskar-4-10-3d.mjs`, local, seed 1):
  - groundworks: fence, hut, yard, excavator and spoil heap
  - frame at 86 %: tower crane and scaffolding around the skeleton
  - stage 3: a cleared plot
- Verified:
  - `npm test` gives 1396 passed and 6 todo.
  - `tsc`, `build` and `check:bundle` are clean.
  - `biome check src` is clean.
## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | blind | From the card's distance a worker is a few pixels high, so 24 figures read as a handful of dots. | low: the text gives the exact count. The figures are the prototype's real size. Scaling them up would make them wrong next to the building. | rejected (low) |
| 2 | edge-case | A worker arriving for a spot on the top slab appears there at once instead of climbing. | low: the prototype's stair route is for walking mode. In the card the top workers are far away and few (at most 8). | rejected (low) |
| 3 | edge-case | The fence follows the whole site (S10), while the card's white plot edge is the concept's smaller plot. | false: the prototype fences the whole site too, and the card's surroundings (`siteSize`, the city) are laid out around S10. The fence stays inside the street and the neighbours (screenshots). | rejected |
| 4 | verification-gap | The 30 fps criterion is not measured. | maybe-false: the quality drop (2.12) samples the frame rate and steps down, and the site is reduced first (`siteFigures` 4 from medium, no motion on low). A real laptop run in 6.5 (performance) settles it. | deferred to 6.5 |
## Verification

**Commands:**
- In `FraTomtTilTak/app`, run `npm test`, `npx tsc --noEmit -p .`, `npm run build` and `npx biome check src`. All four should be clean.

**Manual checks:**
- Take screenshots with `.shots/oskar-4-10-3d.mjs`. They should show the excavator in groundworks, the crane and scaffolding in the frame, and no crane in the fit-out.
