---
title: 'Story 2.5: Konsept step'
type: 'feature'
created: '2026-12-05'
status: 'done'
baseline_commit: 'bc45e255afdffc1b3bf3dbf163c2fddfe7ac336a'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The Konsept step is only a heading. The student cannot choose floors or structural system, sees no consequences, and the 3D card always shows the empty plot, so the trade-off between land and time (FR-3–FR-6) is invisible.

**Approach:** A Konsept surface with a plot card, a floors slider with a mirrored number field, and four system radios. Every change dispatches `setFloors`/`setSystem`, and only the output regions re-render: the consequence table, the InfoBar, the primary button's state, the top-bar warning count and the 3D card. All figures come from `derive`. A zoning breach blocks "Neste: Tidsplan" and shows the reason.

## Boundaries & Constraints

**Always:** Figures come from `derive(state)`, never from the UI. `derive` gains a `concept` block (footprint, plot area, plot cost, building cost, reference finish week, site overhead per week) built from `engine/concept.ts` and `params`. Input controls are mounted once per step opening, so inputs keep focus and caret. Student-facing text lives in `src/content`, numbers are formatted by `content/format.ts`, and status is never shown by colour alone. Disabled primaries use `aria-disabled`, stay focusable and show their reason as visible text linked with `aria-describedby`. A slider tick logs nothing; only leaving the step logs (existing `leaveStep`).

**Never:** No adviser messages or *Varsel* (Epic 3), no term popovers (2.10), no Tidsplan content or Gantt (2.6), no changes to `reduce` semantics, no drag-and-drop, no storage.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Default | Konsept opens (5 floors, cast) | Plot card "140 000 kr/m² · maks 60 % BYA · maks 28 m"; table rows Tomteareal, Tomtekostnad, Byggekostnad, Høyde, Ferdig (uke + band badge), Rigg og drift per uke; 3D shows 5 floors | N/A |
| Slider/keys | ArrowRight / Home / End on slider | One stop / 3 / 8; number field mirrors; table and 3D update; focus stays on slider | N/A |
| Typed floors | number field "7" | Same as slider 7; slider mirrors | Outside 3–8 or not whole: no command; on blur the field returns to the current floors |
| System | Arrow keys in radio group | Selects and updates at once | N/A |
| 8 floors | slider to 8 | Red InfoBar "Over høydegrensen. 8 etasjer gir 32 m; tomta tillater maks 28 m."; Høyde row red with "(maks 28 m)"; 3D top floor red; top bar "1 varsel"; "Neste: Tidsplan" aria-disabled with "Velg 7 etasjer eller færre for å gå videre." | Click/Enter on it does nothing |
| Back within limit | 8 → 7 | InfoBar, red row, count and reason disappear; Neste enabled | N/A |
| Neste | valid concept, Neste | `leaveStep` konsept logged; Tidsplan opens as a heading placeholder (2.6 fills it); Konsept shows done in the rail | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/derive.ts` -- add `concept: ConceptFigures` to `Derived` using `footprint`, `plotArea`, `plotCost`, `buildingCost().total`, `totalWeeks(referenceDurations())`, `params.S14`; week band via `weekBand` from `targets.ts`.
- `app/src/engine/concept.ts` -- read only; all rules exist (R2–R8).
- `app/src/engine/playthrough.ts` -- `setFloors` (3–8), `setSystem`, `leaveStep`; unchanged.
- `app/src/ui/app.ts` `runPlaythrough` -- `render()` mounts the form surface when `ui.step` changes and otherwise updates output regions; the else branch currently maps every non-oppdrag step to `conceptHtml()`. Keep the card's `update` from `mountViewCard` (currently discarded in `mountFrame`) and feed `sceneState(null)` on Oppdrag, the concept facts on later steps.
- `app/src/ui/dom.ts` -- add a delegated `onInput(root, handlers)` for `input`/`change` events keyed by `data-input`, next to `onAction`.
- `app/src/ui/surfaces/concept.ts` -- replace the placeholder; pure HTML builders for the form (mounted once) and for the output parts.
- `app/src/ui/frame.ts` -- `data-region="warnings"` exists in the top bar; fill it from `derive().warnings.length`.
- `app/src/ui/scene/card.ts` `mountViewCard` returns `{ update, dispose }`; `ui/scene/sceneState.ts` takes `ConceptFacts`.
- `app/src/content/scene.ts` `SYSTEM_WORD` -- reuse for radio labels; `content/format.ts` -- `formatInt`, `formatNokAsMnok`, `formatWeek`.
- `app/src/styles.css` -- `.badge`, `.badge-bad`, `.button[aria-disabled]`, `.form-card`, `.consequence-card` exist; add slider, number field, radio list, plot card, table, InfoBar per DESIGN.md Components.
- `app/src/ui/text.test.ts` -- scans `src/ui` for Norwegian strings; new text must live in content.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/derive.ts` + `derive.test.ts` -- add `concept` block; test that it equals the concept.ts rules for every floors × system.
- [x] `app/src/content/concept.ts` (+ `frame.ts` for the warning count) -- intro line "Velg høyde og bæresystem. Tallene oppdateres med en gang.", labels, plot card, table rows, InfoBar lead and sentence per breach (height; footprint for completeness), blocked reason, "Neste: Tidsplan", "1 varsel"/"n varsler".
- [x] `app/src/ui/dom.ts` + test -- `onInput`.
- [x] `app/src/ui/surfaces/concept.ts` + `ui/surfaces/schedule.ts` (heading placeholder) -- surfaces.
- [x] `app/src/ui/app.ts` -- wire inputs, mirroring, output updates, Neste with its guard, warning count and 3D updates.
- [x] `app/src/styles.css` -- control, table and InfoBar styles.
- [x] `app/src/ui/app.test.ts` -- jsdom cases for every I/O matrix row, including focus kept after input and the fake 3D factory receiving `floorsOverLimit: 1`.
- [x] `app/docs/manual-test-plan.md` -- Konsept rows (mouse, keyboard only, 8 floors, screen reader announcement of the InfoBar).

**Acceptance Criteria:**
- Given any floors (3–8) and system, when the student changes them by mouse or keyboard, then every table value equals the formatted `derive(state).concept` and the changed input keeps focus.
- Given a blocking breach, when the InfoBar appears, then it is in an assertive live region and the table's live updates are polite.
- Given `npm test`, `npm run build` and `npm run lint`, then all pass.

## Implementation Notes

- Implemented directly in the session on `feat/2-5-konsept-step` (from main `bc45e25`). New: `content/concept.ts`, `ui/surfaces/schedule.ts`; `derive` gains `concept: ConceptFigures`; `content/frame.ts` gains `BAND_NAME` and `warningCount`; `dom.ts` gains `onInput`; `mountFrame` now returns the card so `runPlaythrough` can update it (only when the facts change).
- The reference finish week is below the target week (the target also holds the suggested reserve weeks), so 7 floors steel shows "På mål", not the mock's "uke 67". The Design Note's "the mock's Ferdig uke 67 row" refers to the row, not the number.
- Found while testing: the step rail let a done Tidsplan reopen while Konsept was blocked. A step after Konsept now stays shut while the concept breaks a zoning limit; tested.
- Keyboard: the slider and radios are native controls (range 3–8 step 1, one radio group), so arrows and Home/End are the browser's; jsdom cannot press those keys, so a test pins the native attributes and manual rows 2 and 4 cover the keys.
- `npm run lint` cannot run on this machine: Smart App Control blocks `biome.exe` (retro A7; `lint.test.ts` skips). Changed TS files were formatted with Prettier using the Biome settings (width 120, single quotes, trailing commas, arrow parens as needed, LF); the removed-lines diff shows no unrelated reformatting. CI runs Biome on the PR.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | verification-gap | Table rows only checked against `conceptRows` itself | medium | patch | `content/concept.test.ts` pins labels, values and order; an app case pins the 5-floor cast rows and the `badge-ok`/`data-band` |
| 2 | verification-gap | 3D update on a system change unchecked | medium | patch | 3D test now picks steel and asserts `system` and `footprintM2` |
| 3 | verification-gap, blind | Footprint branches of `breachInfo`/`blockedReason` untested | low | patch | Covered in `content/concept.test.ts` |
| 4 | blind | Whole table re-announced in the polite region on every stop | medium | patch | Table mounted once per opening; later only changed rows are replaced (tested: unchanged cells keep their nodes) |
| 5 | blind | `aria-live` on the frame's consequence region for every step | low | patch | Moved into Konsept's own `consequence-live` wrapper; gone on Tidsplan (tested) |
| 6 | edge | Reopening Konsept at 8 floors: next input rewrote and re-announced the InfoBar | low | patch | `renderConcept` runs right after mounting, so `setHtml` knows the InfoBar; tested |
| 7 | blind, edge | Slider dispatched `setFloors` again on `change` | low | patch | `floors` handler ignores `change`; tested |
| 8 | blind | Number field had the slider's accessible name | low | patch | Own label "Antall etasjer, skriv et tall fra 3 til 8"; tested |
| 9 | blind | `getContext` spy could leak if an assertion failed | low | patch | `try/finally` |
| 10 | edge, blind | Risiko/Legg frem would mount the Tidsplan heading; stale "until 2.8" comment | low | patch | `placeholderHtml(step)` shows each step's own heading; comment fixed |
| 11 | blind | Footprint breach row red without naming its limit | low | reject | Unreachable with 3–8 floors (`derive.test.ts`); the InfoBar names it |
| 12 | blind | Reason uses `MAX_FLOORS_WITHIN` instead of `b.max` | false | reject | S4 and S9 are fixed params, not per playthrough |
| 13 | blind | `derive` runs 6–7 times per input | low | reject | Pure and small; tests run all flows in ms; refactor adds parameters |
| 14 | blind | Heights and %BYA not formatted via `format.ts` | false | reject | Whole integers (params tests); nothing to format |
| 15 | blind | No feedback for invalid typed floors; "07" accepted | low | reject | Field restores on blur; UX specifies no message; "07" is 7 |
| 16 | edge | "07" shown while focused | low | reject | Cosmetic, normalised on blur |
| 17 | blind | No focus/invalid/checked CSS states | false | reject | `.app-frame :focus-visible` covers focus; radios use native checked with `accent-color` |
| 18 | blind | epic-2-context edits outside the story | false | reject | Required cache refresh (DESIGN.md changed in 2.4), noted at step 1 |
| 19 | blind | No story bookkeeping | false | reject | Spec holds Implementation Notes and this log |
| 20 | blind | Unsorted imports trip lint | false | reject | `assist` (import sorting) is off in `biome.jsonc` |
| 21 | edge | Radio value not a valid System throws | false | reject | Values come only from `SYSTEM_LABEL` keys in our own HTML |

## Design Notes

The finish week on Konsept is the reference schedule's total (R6) compared with the target by `weekBand`, which is the mock's "Ferdig uke 67" row. The plan week (estimates + reserve) appears only from Tidsplan on, so the top-bar key figures stay "–" here. Footprint breach cannot occur with 3–8 floors on 2,000 m², but the InfoBar handles any `Breach` generically.

## Verification

**Commands:** (in `FraTomtTilTak/app`)
- `npm test` -- expected: all pass
- `npm run build` -- expected: success, `three` still a lazy chunk
- `npm run lint` -- expected: no findings

**Manual checks:** `npm run dev` with `?ramme`: keyboard only through the meeting into Konsept; slide 3 → 8 and back; the 3D building grows and the top floor turns red at 8.
