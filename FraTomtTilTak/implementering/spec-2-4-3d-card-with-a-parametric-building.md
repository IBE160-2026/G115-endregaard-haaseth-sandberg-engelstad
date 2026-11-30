---
title: 'Story 2.4: 3D card with a parametric building'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '2fda0a9031164c5e26c14ed4beb41b7ec0d76e39'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-2-context.md'
  - '{project-root}/FraTomtTilTak/planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/DESIGN.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The frame's 3D card (`data-region="view3d"`) is empty, and the only game 3D is the parked v0.5 walking scene. The student cannot see a concept as a building, so choices have no visible answer (FR-6, UX-DR22).

**Approach:** A look-only 3D card driven by one pure `SceneState` (floors, system, footprint, plot, height limit), loaded lazily, that shows the chosen building as realistically as a school laptop allows: a parametric building dressed in photo-scanned PBR materials per structural system, lit by a real sky (HDRI). Header, footer, dashed height-limit line, red floors over the limit, a skeleton while loading, and a static illustration with a Norwegian text alternative when 3D is unavailable.

## Decisions (Oskar, 2026-11-30)

1. **Realism: option B.** CC0 PBR materials (colour, normal, roughness; ambientCG and Poly Haven) and a CC0 HDRI sky (Poly Haven) for light and reflections. Facade per system: cast-in-place board-formed concrete or render; precast concrete panels with joints; steel glass curtain wall with metal panels; CLT vertical timber cladding with glass. Ground gravel/asphalt/grass. Soft shadows and ambient occlusion. Project photos (e.g. the references in `references.ts`) are only a visual reference, never shipped. Ready-made 3D props (crane, huts, people) are not in this story (story 4.10).
2. **Performance: start high**, v0.5's automatic drop (`?kvalitet=lav`, fps sample after 3 s; < 32 fps → pixel ratio 1, AO off, smaller shadows).
3. **Test branch: copy only the engine parts** of `test/ekte-3d-i-spillet:FraTomtTilTak/app/src/landing3d.ts` (sky/PMREM setup, footprint shape, pause-when-hidden), with a source comment, adapted to `params` and `'precast'`. Its prototype integration is not used.
4. **Shared modules:** the building, materials and sky live in `ui/scene` so the landing page can move onto them in a later story; `landing.ts`/`landing3d.ts` do not change here.
5. **No concept yet:** the empty 2,000 m² plot (S10) with the height-limit line, text "Tom tomt på 2 000 m². Høydegrense 28 m."
6. **Split:** `world.ts`, `props.ts`, `cast.ts` stay parked; their clean-up is its own story.

## Boundaries & Constraints

**Always:** AD-15: `View3d` is exactly `update(SceneState)`, `setActive(on)`, `dispose()`; no player, walking, listeners or required camera input. `three` and the textures load only through a literal dynamic `import()` behind `AppDeps`, never on the landing page. Figures come from the input value (only S4, S9, S10 read from `params`). Student-facing text lives in `src/content`; status is never colour alone. Reduced motion cuts transitions. Every shipped texture and HDRI is CC0, listed in `app/assets/textures/SOURCES.md` with URL and licence, at 1K–2K, ≤ 15 MB in total.

**Never:** No engine code, `derive`, playthrough state or Konsept controls (2.1, 2.5); no meeting scene (2.3); no stage 2 progress (Epic 4). No import from `02. Arkiv` or a parked file. No photos from project websites in the app.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Within limit | 7 floors, steel, footprint 329, plot 548, 4 m/floor, limit 28 | glass-and-metal building on the plot; dashed limit line; header "7 etasjer · stål · fotavtrykk 329 m²"; text alternative names height and limit | N/A |
| Over limit | 8 floors (32 m) | floor 8 red, limit line red; badge "Over grensen"; text ends "1 etasje over grensen." | N/A |
| No concept | `sceneState(null)` | empty plot and limit line, text per decision 5 | N/A |
| No WebGL / load fails | context check fails, or `three`/textures reject | static SVG illustration + text alternative | caught; frame keeps working |
| Update while loading | `update` before ready | latest state applied when ready | N/A |
| Low quality | `?kvalitet=lav` or slow fps | AO off, pixel ratio 1, smaller shadows | N/A |

</frozen-after-approval>

## Code Map

- `app/vite.config.ts`, `tsconfig.json`, `biome.jsonc` -- unpark only `src/ui/view3d.ts` and `src/ui/scene/visuals.ts`/`.test.ts`; `gantt`, `world`, `props`, `cast` stay parked. `src/parked.test.ts` keeps the lists equal.
- `app/src/architecture.test.ts` -- its parked-import example uses `'./view3d'`; switch to `'./gantt'`. Keep `view` layer list covering `ui/`.
- `app/src/ui/view3d.ts` (v0.5) -- `git mv` to `ui/scene/view3d.ts`; reuse renderer, tone mapping, shadows, quality block, ResizeObserver, `setActive`, `dispose`; drop player, walking, `OrbitControls`, hooks, minimap, tags, day-night.
- `app/src/ui/scene/visuals.ts` + test -- replaced by `scene/sceneState.ts`; delete.
- `test/ekte-3d-i-spillet:…/landing3d.ts` (read-only) -- Sky/PMREM, footprint W = round(√(A·1.7)), IntersectionObserver pause; hard-coded `GFA`/`FH` and `'pre'` not reused.
- `app/src/landing.ts` l. 330–350 -- WebGL check and lazy `import()` with `.catch`; reuse the pattern.
- `app/src/ui/app.ts` -- `AppDeps`; add `view3d(host): Promise<View3d>`. `main.ts` passes the real factory.
- `app/assets/` (Vite `publicDir`) -- new `textures/` and `hdri/` folders; Three's `RGBELoader`/`HDRLoader` and `TextureLoader`.
- `FraTomtTilTak/planlegging/ux-designs/…/DESIGN.md` -- the 3D palette section changes from flat colours to the PBR look (decision 1).

## Tasks & Acceptance

**Execution:**
- [x] Parked lists, `architecture.test.ts` -- per Code Map.
- [x] `app/src/ui/scene/sceneState.ts` + test -- `ConceptFacts | null` → `SceneState` (height, floors over limit, W×D).
- [x] `app/src/content/scene.ts` + test -- header, footer, badge, system words, text alternative, empty-plot text.
- [x] `app/src/ui/scene/materials.ts` -- PBR materials per system and ground, loaded and cached once; `sky.ts` -- HDRI environment and background.
- [x] `app/src/ui/scene/building.ts` -- parametric building: floors, facade modules, windows, roof edge; limit line; red floors over the limit.
- [x] `app/src/ui/scene/view3d.ts` -- the card view per AD-15 with shadows, AO and the quality drop.
- [x] `app/src/ui/scene/card.ts` + test (jsdom, fake factory) -- skeleton, fallback, update-before-ready.
- [x] `app/src/ui/app.ts`, `main.ts`, `styles.css` -- factory and card styles.
- [x] `app/assets/textures/`, `app/assets/hdri/`, `SOURCES.md` -- the CC0 files and their sources.
- [x] `DESIGN.md` 3D palette; `app/docs/manual-test-plan.md` -- 3D rows (3–8 floors per system, `?kvalitet=lav`, 4× CPU throttle, reduced motion).

**Acceptance Criteria:**
- Given the landing page, when it loads, then it is unchanged and loads neither `three` nor any texture.
- Given each system at 3–8 floors, when shown, then the facade is that system's material and over-limit floors are red and named.
- Given `npm test`, `npm run build`, `npm run lint`, then all pass.

## Implementation Notes

- Implemented in the session in a worktree on `feat/2-4-3d-card` (from main `2fda0a9`). New: `ui/scene/{sceneState,materials,sky,building,card}.ts`, `content/scene.ts`, tests for sceneState, scene text and the card (jsdom, fake factory); `view3d.ts` moved to `ui/scene/` and rewritten (no player, walking, controls or hooks). `AppDeps.view3d` is optional: without it (tests) the card shows the drawing.
- Assets: 9 ambientCG materials re-encoded (facades 1024 px, ground 512 px) and one Poly Haven HDRI, 5.1 MB in total, listed in `assets/textures/SOURCES.md`. Geometry carries UVs in metres (`metricBox`), so a tile always has its real size.
- The card writes its HTML once and then updates only header, overlay, text and footer, so the host holding the canvas (and the view's resize and visibility observers) is never replaced.
- Checked in the built app with `?ramme` in headless Edge: the empty site renders with sky, materials and the limit line; `three` is a separate lazy chunk (index 28 kB). A building can only be shown once 2.5 feeds a concept; the four systems were checked in a standalone mock with the same materials (screenshot sent to Oskar).

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | blind | Textures and HDRI untracked, so a clean checkout would 404 | false | reject | They were added before the commit: `785a9ea` holds the 30 JPGs and `sky_1k.hdr` |
| 2 | blind, edge | A missing texture or sky never reached the card's fallback | medium | patch | `createView3d` is async and resolves only after `mats.preloadAll()` and the sky load; any failure removes the canvas and rejects, so the card shows the drawing |
| 3 | edge | Setup failing after the canvas is appended left an orphan context | medium | patch | `fail()` disposes and removes it, then rethrows |
| 4 | edge | `v.update` throwing left a live view behind the fallback | low | patch | Caught in the card: the view is disposed and the drawing shows; tested |
| 5 | blind, edge | The card had no teardown, so the view leaked | medium | patch | `mountViewCard` returns `dispose`; a view resolving after dispose is freed at once; tested |
| 6 | blind, edge | Paused time counted in the quality sample | medium | patch | The sample counts only running time and restarts after a pause; a separate `sampled` flag |
| 7 | edge, blind | Sky, AO targets and shadow map not freed; a late sky landed in a dead scene | low | patch | All disposed in `dispose`; the view no longer exists before the sky resolves |
| 8 | blind | The visibility observer overrode a caller's `setActive(false)` | low | patch | `wanted && visible` decides; the caller's choice wins |
| 9 | blind, edge | `canUseWebGL` left a live probe context | low | patch | `WEBGL_lose_context` releases it |
| 10 | verification-gap | Nothing checked that the frame mounts the card and passes the factory | medium | patch | Two `app.test.ts` cases (drawing without factory; factory gets the host with stubbed WebGL) |
| 11 | verification-gap | Nothing kept `three` out of the entry chunk | medium | patch | Import-graph test from `main.ts`; a static import of `scene/view3d` in `app.ts` turned it red |
| 12 | verification-gap | Updates after load never checked on the live view | medium | patch | Asserted `view.update` gets the later state |
| 13 | verification-gap | Text visibility after a load failure unchecked | low | patch | Asserted |
| 14 | blind, verification-gap | "2 000" not pinned (`.` regex) | low | patch | Exact string with the no-break space |
| 15 | blind, verification-gap | UV maths and 3D status rules untested | low | patch / defer | `materials.test.ts` checks the UVs; `building.test.ts` deferred to 2.5 (needs a DOM loader) |
| 16 | verification-gap, edge | Deleting `visuals.ts` enlarges the parked clean-up | low | defer | Logged in `deferred-work.md` with how to restore from tag `v0.5` |
| 17 | verification-gap | `optimizeDeps` listed v0.5 modules | low | patch | Now RoomEnvironment, HDRLoader, EffectComposer, RenderPass, GTAOPass, OutputPass |
| 18 | blind | Stale `WINDOWS` comment; Norwegian word in SOURCES.md | low | patch | Fixed |
| 19 | edge | Non-integer height would print float noise | low | reject | S4 and S9 are whole metres, checked by `params.test.ts` |
| 20 | edge | Material cache keyed by folder only | low | reject | Every tile has its own folder and metal flag |
| 21 | blind | Status colours duplicated from CSS tokens | low | reject | WebGL cannot read CSS variables; the values match DESIGN.md and the comment names the tokens |
| 22 | blind | Spec Code Map and sizes worded differently from the code | low | reject | Fix is a spec edit; Implementation Notes hold the facts |
## Verification

**Commands:** (in `FraTomtTilTak/app`) `npm test`, `npm run build` (three and textures in lazy chunks/files), `npm run lint`.

**Manual checks:** `npm run dev` with `?ramme`: the building per system looks like real materials in daylight; WebGL off → illustration and text; `?kvalitet=lav` → AO off; total texture size ≤ 15 MB.
