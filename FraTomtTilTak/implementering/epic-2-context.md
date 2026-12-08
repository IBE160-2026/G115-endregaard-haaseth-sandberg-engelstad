# Epic 2 Context: Plan the project

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

The student goes from the start screen, through the site-office meeting and the four stage 1 steps (Konsept, Tidsplan, Risiko og reserve, Legg frem), to a locked plan, with the building answering every choice in a 3D card. This is the first epic with real surfaces: it adds the immutable playthrough state and decision log, replaces the v0.5 glass HUD with the `DESIGN.md` frame, and unparks the 3D view and Gantt chart. Every figure on screen comes from the Epic 1 engine via `derive`, so the plan the student approves is the one stage 2 runs and the debrief measures. The adviser window is an empty, reserved frame until Epic 3.

## Stories

- Story 2.1: Playthrough state, commands and decision log
- Story 2.2: Frame, design tokens and app shell
- Story 2.3: Start screen and site-office meeting
- Story 2.4: 3D card with a parametric building
- Story 2.5: Konsept step
- Story 2.6: Tidsplan step with Gantt chart
- Story 2.7: Milestones in the schedule step
- Story 2.8: Risiko og reserve step
- Story 2.9: Legg frem: approve the plan
- Story 2.10: Term explanations in plain Norwegian
- Story 2.11: Restyle the app to the "Filmisk" direction
- Story 2.12: A real-looking building and city block in the 3D card
- Story 2.14: The building takes shape step by step in the plan (outline in Konsept until a system is chosen)

## Requirements & Constraints

- **Start:** a playthrough starts with a seed (or `?seed=`) and a difficulty (*lett*, *middels*, *vanskelig*). The order is 100 workplaces, Oslo, target week and target cost, all derived by the engine (currently week 67, 171 MNOK). Never hard-code them.
- **Site is fixed:** one central Oslo plot at 140,000 NOK per m² of plot, max 60 % BYA, max height 28 m, 2,000 m² available. The plot card shows price per m², max %BYA and max height.
- **Concept:** floors 3–8 and system cast/precast/steel/CLT. 8 floors (32 m) can be selected but breaks the height limit. That blocks "Neste" and blocks approval. After every change, plot area, plot cost, building cost, finish week and site overhead per week match `derive`, and the 3D card updates.
- **Schedule:** six main parts in fixed order (permit, ground, frame, envelope, interior, handover), all on the critical path. The fields are whole weeks ≥ 1 and empty until filled. Plan week = sum of estimates + reserve weeks.
- **Milestones:** 2–3, each on a different part, with names from the fixed per-part list (*Tillatelse klar*, *Grunnarbeid ferdig*, *Råbygg ferdig*, *Tett bygg*, *Teknikk og innredning ferdig*, *Overlevert*). *Råbygg ferdig* and *Tett bygg* are pre-filled with the plan's finish weeks, so milestones never block the step. An unedited week follows the estimates, and an edited week stays. Milestones are part of the approved plan and change no cost or time.
- **Risks:** four known risks per concept. These are E4 and E5 (always), E2 wind (p = 5 % × floors) and one risk tied to the system (E9 cast, E3 precast/steel, E10 CLT). Each shows probability, impact and four responses with cost and effect. Transfer is hidden when the cost c = 0. Risk exposure is shown as expected cost and expected delay.
- **Reserve:** weeks and MNOK, zero allowed. Plan cost and plan week include it.
- **Approval:** a zoning breach blocks approval. A missed target only warns, and approval is still allowed. After approval the plan is frozen and stage 1 is read-only. Before approval, any earlier step can be reopened with its values kept.
- **Bands only:** results are compared using *På mål*, *Litt over* and *Klart over* (5 % over, currently 179.550 MNOK / week 71). Never use pass or fail wording.
- **Language:** the interface is Norwegian (*du*, plain, numbers first, no exclamation marks or praise). Code and docs are in English. Every listed term (BTA, BRA, %BYA, kritisk linje, CLT, reserve, rigg og drift, MNOK) is explained where it first appears on each surface.
- **Platform:** desktop only, minimum 1280 × 720. Below that width the desktop notice shows ("Fra tomt til tak er laget for PC. …"). Above 1440 px the frame is centred. The page has a leave prompt mid-playthrough, and there is no save or resume, analytics, cookies or storage.
- **Performance and accessibility:** figures update in under 100 ms. The 3D card degrades gracefully. Every choice works by keyboard.

## Technical Decisions

- **State (AD-7/AD-8):** `Playthrough` is immutable data (id, seed, difficulty, stage, draft plan, approved plan, log). `reduce(state, command)` in `engine/playthrough.ts` is the only writer. `ui/store.ts` holds the current value. All figures, warnings and bands are computed by `derive(state)` and never stored. Stage 1 navigation and other view-only flags are `UiState` and never feed a calculation. `Draws` come from `drawAll(seed)` at start.
- **Commands:** plain objects with a camelCase `type` (`setFloors`, `approvePlan`, …) and `at`. Wall-clock time arrives only as `at` and is written only to the log. After approval, `reduce` refuses plan commands and returns the state unchanged.
- **Log:** append-only and written only by `reduce`. Stage 1 is logged at commit points (leaving a step, using a suggestion, approval), never per slider tick. A warning is logged once, when it first fires. Milestones are included in the step-leave entry.
- **Shell (AD-17):** vanilla TypeScript, no framework. Surfaces are pure functions that return HTML strings, written via `setHtml`, with one delegated `data-action` listener. Input controls are mounted once per step and not re-rendered while the step is open. Only output regions (top bar, consequence table, Gantt, warnings) re-render, so inputs keep focus and caret. Startup goes through `mountApp(root, deps)` (3D factory, adviser port, clock and seed source in `deps`).
- **Text (AD-16):** student-facing strings live only in `src/content`, and a test scans `src/ui` to enforce it. The engine returns codes, and ids never show in the UI. Only `src/content/format.ts` formats numbers (MNOK with 1 decimal and a comma, `uke 67`). The engine compares integers, and tests compare text only at the surface.
- **3D (AD-15):** a pure `sceneState(view)` produces `SceneState`, the scene's only input. `View3d` exposes only `update`, `setActive` and `dispose`, with no callbacks, player or walking. `three` 0.186.1 loads lazily. If loading fails or WebGL is missing, the card shows a static illustration plus the text alternative, and the playthrough continues. `describeScene` (in `src/content`) builds the Norwegian text alternative from the same `SceneState`. Keep the v0.5 automatic quality drop.
- **Unparking:** 2.4 brought back `ui/view3d.ts` (rewritten); `scene/world, props, cast` stay parked for their own story. 2.6 brings back `ui/gantt.ts`, adapted to six parts. Remove each one from the commented exclusion block in `tsconfig.json`/`vite.config.ts` when it is unparked.
- **Styles:** `styles.css` holds the `DESIGN.md` colour, type, radius and spacing tokens as CSS custom properties; `styles.test.ts` checks that every token exists. Since 2026-12-07 `DESIGN.md` is the "Filmisk" direction (dark frame, cream content cards, gold, Instrument Serif + Inter, pill buttons); `styles.css` still carries the earlier light Fluent values until story 2.11. One fixed scheme: no `prefers-color-scheme`, no glass or HUD. Controls are hand-built; figures use tabular numerals.
- **Tests:** Vitest in Node for the engine and content. jsdom 31.0.0 is added in 2.2, set per file. The `mountApp` smoke test with fake deps is the base for later DOM flow tests.
- **Target layout:** `ui/{store, dom, frame, adviserWindow, gantt}`, `ui/surfaces/{start, meeting, concept, schedule, risk, present}`, `ui/scene/{view3d, sceneState, world, props, cast}`, `content/{no.ts, terms, describeScene, format}`.

## UX & Interaction Patterns

- **Frame:** a full-width top bar (project, "Stadium 1 av 3: Planlegging", and the key-figure cards *Budsjett (plan / mål)*, *Ferdigstillelse (plan / mål)* and *Risikoeksponering*, each with a 4 px meter, a band badge and a brief highlight on change, plus the warning count and "Beslutningslogg"). Below it: the step rail (220 px), a main grid with a 420 px form column and a flexible 3D card, the consequence card under the form, and an adviser zone (330 px) reserved bottom-right that never covers figures or buttons and has no close or minimise control.
- **Step rail:** Oppdrag · Konsept · Tidsplan · Risiko og reserve · Legg frem. Each step is done, current or upcoming and shows a rough time. Upcoming steps are clickable only once all earlier steps are valid.
- **Meeting:** the client gives the order in 3–4 lines over an empty plot in 3D, then the targets settle into the top bar. "Hopp over" or reaching the end opens Konsept.
- **Controls:**
  - Floors slider: discrete stops, mirrored number field, arrows and Home/End.
  - System radios: arrow keys select and update at once.
  - Duration field: commits on blur or Enter.
  - Milestone rows: 2–3 rows, name picked from the list plus a week, "Fjern" per row and "Legg til milepæl"; "følger planen" / "endret", and a neutral "Før planlagt ferdig (uke N)" for an early edited week (built in 2.7).
  - Risk rows: one radio group per risk, aksepter / reduser / overfør / unngå, each with cost now and effect if it occurs; none preselected; overfør hidden when c = 0. Reserve: weeks 0–999 and MNOK with up to 3 decimals, typed, committed on blur or Enter (built in 2.8).
  - No drag-and-drop anywhere.
- **Consequence table:** on every stage 1 step. Compared values carry a band badge, and an offending row turns red with the limit in brackets.
- **States:**
  - Blocking problem (zoning): a red InfoBar ("Over høydegrensen. 8 etasjer gir 32 m; tomta tillater maks 28 m."), a red row, the red floor above the dashed limit line in 3D with the badge "Over grensen", and "1 varsel" in the top bar. The primary stays disabled with its reason visible ("Velg 7 etasjer eller færre for å gå videre.").
  - Incomplete input: the primary is disabled with a count ("Fyll inn varighet for 2 hoveddeler til."), and no InfoBar shows.
  - Disabled primaries use `aria-disabled` and stay focusable.
  - Yellow InfoBars are non-blocking.
- **Gantt:** before estimates, it shows empty rows with "Fyll inn varighet for å se planen." Planned bars are light with an accent outline. The critical path is marked "kritisk linje". The target week is a dashed line with a text label. Milestones are diamonds. A "Vis som tabell" equivalent is required.
- **Approval dialog:** the only modal. It lists open warnings and says "Planen låses som utgangspunkt for byggingen." The buttons are "Godkjenn planen" and "Gå tilbake", with focus starting on "Gå tilbake". The dialog sits over a scrim (60 % in the Filmisk direction). Legg frem shows concept, Gantt, cost, risk exposure, reserve and milestones against the targets in bands, in the site-office setting.
- **3D look (2.4; story 2.12 adds facades, a city block, people and traffic):** realistic daylight with photo-scanned CC0 materials per structural system, a real sky (HDRI) and soft shadows. three and the textures load only with the card. The `view-*` tokens remain for the card background and the static drawing. Status colours go on the model only to show a problem (the floor above the height limit in bad, the limit line in warning).
- **3D card:** header (title and a live description, e.g. "7 etasjer · stål · fotavtrykk 329 m²"), footer with 2–3 measures, a dashed "grense" line, a skeleton while loading. Example text alternative: "7 etasjer i stål, 28 m høyt, fotavtrykk 329 m² på en tomt på 548 m². Høydegrense 28 m."
- **Term popover:** dotted underline on the first occurrence per surface. It opens on hover or focus and closes with Esc. Its text is the same as the matching chip answer.
- **Accessibility:** tab order follows reading order. A skip link "Gå til Rådgiver" comes first. Changes are announced politely and debounced, and blocking warnings assertively. Status is never shown by colour alone. Focus ring is 2 px with a 2 px offset (gold on the frame, darker accent on cream cards). Respect reduced motion.

## Cross-Story Dependencies

- **Upstream (Epic 1):** 2.1 needs 1.13 (risks, responses, reserve, targets, bands), and through it 1.9–1.12. 2.7 needs rule 1.1 (R31, merged). 2.2 needs only 1.7 (merged), so it can start now, beside the Epic 1 engine stories.
- **Within the epic:** 2.3 ← 2.1 + 2.2. 2.4 ← 2.2. 2.5 ← 2.1, 2.3, 2.4. 2.6 ← 2.5. 2.7 ← 2.6. 2.8 ← 2.6. 2.9 ← 2.5, 2.7, 2.8. 2.10 ← 2.8.
- **Tracks:**
  - State: 2.1.
  - Surfaces: 2.2 → 2.3 → 2.5 → 2.6 → 2.7/2.8 → 2.9.
  - 3D and language: 2.4, then 2.10; 2.12 builds on 2.4.
  - Look: 2.11 restyles what 2.2–2.10 built and changes no behaviour or layout.
- **Downstream:**
  - Epic 3 fills the adviser zone. Story 3.3 waits for 2.9. Adviser warnings (R9 schedule, zero-reserve and overpaying *Varsel*), suggestions and "Bruk forslaget" belong to Epic 3, not here.
  - Epic 4 runs the approved plan. Story 4.9 shows milestone status in stage 2: *Nådd*, *Ikke nådd*, *I fare*, *Planlagt* (R31, checked in that order).
