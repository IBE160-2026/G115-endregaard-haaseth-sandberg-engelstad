---
title: 'Story 4.11: A working construction site in 3D (part A + C)'
type: 'feature'
created: '2026-12-08'
status: 'in-progress'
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
- [ ] `ui/scene/site.ts` + `site.test.ts`: state, figures, spots, objects per step (no DOM)
- [ ] `ui/scene/quality.ts` + test: the two settings
- [ ] `ui/scene/sceneState.ts`, `view3d.ts`: site in the state and the view, animation gated
- [ ] `content/scene.ts` + test: the workers clause
- [ ] `ui/app.ts` + `ui/app.run.test.ts`: hired workers and the count in the text
- [ ] `ui/scene/building.test.ts`: the deferred 2.4 items
- [ ] Delete the parked files and edit the three config lists
- [ ] `implementering/sprint-status.yaml`: 4-11 `done` in the merging PR (B6)

**Acceptance Criteria:**
- Given a `SceneState` for a week, when a test runs without a DOM, then it checks which site objects are there for each part.
- Given "Leie inn arbeidere" with h=12 confirmed, when the run continues, then the text says 36 workers until that part is done, and 24 after.
- Given a laptop, when the site renders, then the card stays at 30 fps or more, with the automatic quality drop as the fallback.

## Implementation Notes

## Review Triage Log

## Verification

**Commands:**
- In `FraTomtTilTak/app`, run `npm test`, `npx tsc --noEmit -p .`, `npm run build` and `npx biome check src`. All four should be clean.

**Manual checks:**
- Take screenshots with `.shots/oskar-4-10-3d.mjs`. They should show the excavator in groundworks, the crane and scaffolding in the frame, and no crane in the fit-out.
