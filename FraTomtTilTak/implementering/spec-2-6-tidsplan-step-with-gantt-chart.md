---
title: 'Story 2.6: Tidsplan step with Gantt chart'
type: 'feature'
created: '2026-12-05'
status: 'done'
baseline_commit: '1e7a4efa8e01b7dd89754aaa82a06495b3068080'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Tidsplan is only a heading. The student cannot estimate the six main parts, sees no schedule and no finish week against the target, so the estimate that stage 2 later tests is never made (FR-7, FR-8).

**Approach:** A Tidsplan surface with six whole-week fields in fixed order, committed on blur or Enter via `setDuration`. A rewritten `ui/gantt.ts` draws the six parts in sequence, all marked as critical ("kritisk linje"), with the target week as a labelled dashed line and a "Vis som tabell" equivalent. Finish week = sum of estimates (reserve comes in 2.8), compared with the target in a band. "Neste: Risiko og reserve" is blocked with a count while fields are empty.

## Decisions (Elisabeth, 2026-12-05)

1. **Gantt placement:** on Tidsplan the Gantt chart takes the right column in place of the 3D card (wide and readable). The 3D card is hidden, not unmounted, so it keeps its loaded view and shows again on the other steps.

## Boundaries & Constraints

**Always:** Figures from `derive`. Fields are mounted once per opening and never re-rendered while open; only output regions update. Text in `src/content`, numbers via `content/format.ts`. Status never by colour alone. Disabled primary uses `aria-disabled`, stays focusable, shows its reason linked by `aria-describedby`. Missing input shows no InfoBar. Nothing is logged per field; only leaving the step logs. The Gantt is an SVG with `role="img"` and an accessible name, not draggable.

**Never:** No R9 estimate warnings, *Varsel* or reference shares/"Bruk forslaget" (Epic 3), no milestones (2.7), no reserve or risk content (2.8), no actual/late bars (Epic 4), no changes to `reduce`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Opens empty | Tidsplan, no estimates | Six empty fields (Prosjektering og tillatelse, Grunnarbeid, Råbygg, Tett bygg, Teknikk og innredning, Overlevering); Gantt rows empty with "Fyll inn varighet for å se planen."; Neste aria-disabled "Fyll inn varighet for 6 hoveddeler til." | N/A |
| Commit | type 12 in Prosjektering, Enter or blur | `setDuration`; bar drawn weeks 0–12; count "5 hoveddeler til"; focus stays in the field | N/A |
| Partial | parts 1–2 filled, 3 empty, 4 filled | Bars for parts 1–2 only; later rows empty until the gap is filled | N/A |
| All six | every field filled | All bars, each marked "kritisk linje"; finish week = sum, with band vs target; Neste enabled, no reason | N/A |
| Invalid | "0", "-3", "2,5", "abc", "1000" | No command; on change the field shows the last accepted value (or empty) | Ignored |
| Cleared | empty a filled field, blur | `setDuration` null; bar and finish week disappear; count rises | N/A |
| One missing | five filled | "Fyll inn varighet for 1 hoveddel til." | Neste click does nothing |
| Neste | all six filled | `leaveStep` tidsplan logged; Risiko og reserve opens (heading placeholder); reopening Tidsplan shows the values | N/A |
| Rail skip | Tidsplan done, then a field cleared | A done step after Tidsplan does not open while parts are missing | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/derive.ts` -- add `schedule: { estimatedWeek: number | null; weekBand: Band | null; siteOverhead: number | null }` (sum of estimates via `totalWeeks`, `weekBand` vs target, `siteOverhead(constructionWeeks)`), null until all six are filled; `missingParts` already exists.
- `app/src/engine/concept.ts` `PARTS`, `totalWeeks`, `constructionWeeks`, `siteOverhead` -- read only.
- `app/src/engine/playthrough.ts` `setDuration` (whole 1–999 or null) -- unchanged.
- `app/src/ui/gantt.ts` (parked v0.5, built on removed `scenario`/`simulate`) -- rewrite as `ganttHtml(view)` for six parts: week axis, plan bars (`gantt-bar-plan`), critical marker (`gantt-critical`) with text, target line, empty state, and a `<details>` "Vis som tabell" (Hoveddel, Fra uke, Til uke, Uker). Unpark: remove it from `vite.config.ts` `parked`, `tsconfig.json` `exclude`, `biome.jsonc` negations; switch `architecture.test.ts`'s parked example to `'./scene/world'`.
- `app/src/ui/surfaces/schedule.ts` -- `placeholderHtml(step)` stays for risiko/leggFrem; add `scheduleHtml(state)` (fields, mounted once) and output builders (reason, consequence rows).
- `app/src/ui/app.ts` `runPlaythrough` -- reuse the 2.5 patterns: `surface()`, `renderConsequence` (row patching in a polite region), `renderConcept`-style output update, `onInput`; add `scheduleNext` handler; extend the rail guard (a step after Tidsplan stays shut while `missingParts` is non-empty).
- `app/src/content/schedule.ts` (new) -- part names (from `landing.ts` STEPS titles), labels, intro, missing-count text with singular/plural, Gantt texts ("kritisk linje", "mål uke 67", "Vis som tabell", empty text, aria name).
- `app/src/content/concept.ts` -- source of row/badge patterns; `BAND_NAME` in `content/frame.ts`.
- `app/src/styles.css` -- duration rows, Gantt per DESIGN.md `gantt-bar-plan`, `gantt-critical`.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/derive.ts` + test -- `schedule` block.
- [x] `app/src/content/schedule.ts` + test -- texts with fixed-value tests.
- [x] `app/src/ui/gantt.ts` + `gantt.test.ts`; parked lists and `architecture.test.ts` -- rewrite and unpark.
- [x] `app/src/ui/surfaces/schedule.ts` -- form and outputs.
- [x] `app/src/ui/app.ts` -- wiring, Neste, rail guard, Gantt region in the view column, 3D card hidden on Tidsplan.
- [x] `app/src/styles.css` -- styles.
- [x] `app/src/ui/app.test.ts` -- jsdom cases for every I/O matrix row.
- [x] `app/docs/manual-test-plan.md` -- Tidsplan rows.

**Acceptance Criteria:**
- Given any filled estimates, when shown, then the finish week and every bar's start and end equal the running sums of the estimates in R6 order.
- Given `npm test`, `npm run build` and `npm run lint` (CI), then all pass.

## Implementation Notes

- Implemented in the session on `feat/2-6-tidsplan-step` (from `chore/sprint-status-2-5-done`, `1e7a4ef`). New: `content/schedule.ts`, `ui/gantt.ts` (rewritten, unparked), tests for both; `derive` gains `schedule`; `surfaces/schedule.ts` holds the form, outputs and the placeholder for later steps; the frame gets a hidden `data-region="gantt"` card in the view column.
- Gantt split into a shell (mounted when Tidsplan opens) and two updated parts (`gantt-chart`, `gantt-rows`), so an opened "Vis som tabell" stays open.
- Fields are `type="text"` with `inputmode="numeric"`, so "2,5" and "abc" reach the app and are refused instead of being blanked by a number input. Enter commits through a keydown listener as well as the browser's change event.
- The consequence row patching from 2.5 now serves both steps (`consequenceFor`). The rail guard also keeps steps after Tidsplan shut while a part is missing.
- Biome now starts on this machine: `lint.test.ts` runs (not skipped). Its parked-file example moved from `gantt.ts` to `scene/world.ts`. The full `npm run lint` locally reports CRLF in files checked out by Git on Windows; the changed files pass `biome check --error-on-warnings`.

## Spec Change Log

## Review Triage Log

| # | Source | Finding | Decision |
|---|---|---|---|
| 1 | Blind, Edge | "0", "1000", "0000" reached `setDuration`; only `reduce` refused them | patch: `commitDuration` checks 1–999 itself; test asserts state unchanged |
| 2 | Blind, Edge | Enter commits, then the browser change commits the same value again | patch: no command when the value equals the estimate; test |
| 3 | Verification | No test that Risiko og reserve shows no consequence table | patch: assertion in the Neste test |
| 4 | Blind, Edge | Last axis label and "mål uke N" clipped at the right edge | patch: right margin in the viewBox, target label anchored at its end near the edge; tests |
| 5 | Edge | Very long estimates draw hundreds of axis labels; tiny bars vanish | patch: axis step from 10/20/50/…, max 12 labels; bars at least 2 units; test |
| 6 | Edge | Table showed weeks for a part the chart has not placed | patch: "–" until placed; test |
| 7 | Blind | Chart shrinks below readable size in a narrow column | patch: `min-width: 600px`, the card scrolls |
| 8 | Blind | Unit "uker" hidden from screen readers | patch: unit "hele uker" linked by `aria-describedby` |
| 9 | Blind | Two "Tidsplan" h2 headings | patch: Gantt title "Gantt-diagram" |
| 10 | Blind | Intro "går videre" reads as Neste | patch: "går ut av feltet" |
| 11 | Blind | `BAND_CLASS` copied from concept surface | patch: exported from `surfaces/concept.ts` and imported |
| 12 | Blind | `derive` runs several times per render | defer: cheap pure function; revisit if profiling shows cost |
| 13 | Blind | `PART_NAME` repeats the landing page names | defer: one shared source when the landing page is reworked (2.9) |
| 14 | Blind | Refused input gives no message | reject: spec I/O row "Invalid" says ignored; the intro and unit say whole weeks |
| 15 | Blind | Finish week not drawn on the chart | reject: in the aria name, table and consequence row; milestones come in 2.7 |
| 16 | Blind | Sprint status in-progress, manual plan gaps | patch: status set to review at hand-off; manual rows 10–13 |

## Design Notes

All six parts run in sequence (R6), so every part is on the critical path; the chart says so in text on each bar row, not only by outline. The finish week here leaves out reserve: the top-bar "Ferdigstillelse" keeps showing the full plan week, which needs reserve and responses (2.8), so it stays "–" on this step.

## Verification

**Commands:** (in `FraTomtTilTak/app`) `npm test`, `npm run build` -- expected: pass. Lint runs in CI; the changed files pass `biome check --error-on-warnings` locally.

**Manual checks:** `?ramme` → Konsept → Neste: type six estimates by keyboard only, check the Gantt, the target line and "Vis som tabell".
