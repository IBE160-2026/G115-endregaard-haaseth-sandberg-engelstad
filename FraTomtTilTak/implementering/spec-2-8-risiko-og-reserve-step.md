---
title: 'Story 2.8: Risiko og reserve step'
type: 'feature'
created: '2026-12-05'
status: 'done'
baseline_commit: '0e90faaad301968ac8fed3de8e967782d1577258'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Risiko og reserve is only a heading. The student cannot respond to the known risks or set a reserve, so the plan never becomes complete, has no risk exposure and cannot be approved (FR-10, FR-11, FR-12).

**Approach:** A Risiko og reserve surface: the concept's four known risks (R10), each with probability, impact and its offered responses (R11) with upfront cost and effect if it occurs, committed by `setResponse`; two reserve fields (weeks, MNOK) committed by `setReserveWeeks`/`setReserveCost`. Risk exposure (expected cost incl. site overhead, expected delay) shows in the consequence table and in the top bar's *Risikoeksponering*; once complete, plan cost and plan week with reserve show with bands. "Neste: Legg frem" is blocked with a count while anything is missing.

## Decisions (Elisabeth, 2026-12-05)

1. **Response control:** per risk a radio group, each offered option a row with its name, cost now and effect if it occurs (e.g. "Reduser · 0,4 MNOK nå · hvis den inntreffer: 0 uker, 0,1 MNOK"). Arrow keys move and choose.
2. **Reserve input:** two typed fields like Tidsplan, committed on blur or Enter: weeks whole 0–999, MNOK with up to 3 decimals (comma or point), 0 allowed.

## Boundaries & Constraints

**Always:** Figures from `derive` (`exposure`, `plan`, `bands`, `missingResponses`, `reserveComplete`); text in `src/content`, numbers via `content/format.ts`. Transfer is not shown where `offered` is false (c = 0). No response is preselected. Reserve weeks are whole 0–999, MNOK up to 3 decimals (comma or point), 0 allowed; invalid input sends no command and the field shows its last value. Inputs mounted once per opening; only outputs re-render. Missing input shows no InfoBar; the disabled primary uses `aria-disabled` with its reason. A step after Risiko og reserve stays shut on the rail while anything is missing. Nothing is logged per choice, only on leaving the step.

**Never:** No zero-reserve or overpaying *Varsel* (FR-36, Epic 3), no "Bruk Rådgivers forslag" (3.4), no Legg frem surface (2.9), no changes to `reduce` or the risk rules.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Opens, 5 cast | estimates done, nothing chosen | E4, E5, E2 (25 %), E9 with p, delay, cost; 4 options each; none chosen; Neste blocked "Velg tiltak for 4 risikoer og fyll inn reserve." | N/A |
| Steel | 7 steel | E3 shows accept, reduce, avoid only (no transfer) | N/A |
| Choose | reduce on E2 | `setResponse`; exposure rows and top bar *Risikoeksponering* update; count drops | N/A |
| Reserve | 2 weeks, "4,5" MNOK | `setReserveWeeks` 2, `setReserveCost` 4 500 000 | N/A |
| Zero | 0 and 0 | accepted, counts as filled | N/A |
| Invalid | "-1", "2,5" weeks; "abc", "1,2345" MNOK | no command; field shows last value or empty | Ignored |
| Complete | all four chosen and both reserve fields | plan cost and plan week incl. reserve with bands in the table and top bar; Neste enabled | N/A |
| Concept changed | back to Konsept, cast → CLT | E9 choice dropped (reduce does it); E10 unanswered; count back to 1 | N/A |
| Neste | complete | `leaveStep` risiko logged; Legg frem placeholder opens; reopening keeps choices and reserve | N/A |
| Rail skip | Legg frem done, then a reserve field cleared | Legg frem does not open from the rail | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/risks.ts` -- `knownRisks(concept)` (R10 order, `p` incl. E2's 5 % × floors), `responseOutcomes(cr)` (`offered`, `upfront`, `delay`, `cost`, `expected`), `exposure`. Read only.
- `app/src/engine/derive.ts` -- `exposure` (`expectedTotal`, `expectedDelayTenths`, `upfront`), `missingResponses`, `reserveComplete`, `plan`, `bands`. Add nothing unless a figure is missing.
- `app/src/engine/playthrough.ts` -- `setResponse`, `setReserveWeeks`, `setReserveCost` (multiple of `NOK_STEP` = 1 000, max 1 000 000 000); `keepKnown` drops answers on a concept change. Reuse `parseWeeks` pattern; reserve weeks allow 0, so add a sibling parser (or a `min` argument).
- `app/src/content/risk.ts` (new) -- risk names (R10: Arkeologiske funn, Forurenset grunn, Vind stopper kranløft, Frost og vinterstøp, Streik hos utenlandsk leverandør, Fukt i massivtre), response names (Aksepter, Reduser, Overfør, Unngå), option and effect texts, reserve labels, consequence rows, missing reason. `formatMnok`/`formatNokAsMnok`; a tenths-of-a-week format.
- `app/src/ui/surfaces/risk.ts` (new) -- form and outputs, `placeholderHtml` stays for leggFrem only.
- `app/src/ui/frame.ts` `frameView` -- *Risikoeksponering* "x,y MNOK · z,z uker" from when Risiko og reserve has opened (current or left), else "–".
- `app/src/ui/app.ts` -- surface, consequence, handlers (`riskNext`, `response`, `reserveWeeks`, `reserveCost`), rail guard after `risiko`. The right column shows the 3D card.
- `app/src/styles.css`, `app/src/ui/app.test.ts`, `app/docs/manual-test-plan.md`.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/content/risk.ts` + test -- texts and formats.
- [x] `app/src/engine/playthrough.ts` + test -- reserve parsers (weeks ≥ 0, MNOK → NOK).
- [x] `app/src/ui/surfaces/risk.ts` -- form and outputs.
- [x] `app/src/ui/frame.ts` + test -- *Risikoeksponering* figure.
- [x] `app/src/ui/app.ts` -- wiring, Neste, rail guard.
- [x] `app/src/styles.css` -- risk rows, reserve fields.
- [x] `app/src/ui/app.test.ts` -- jsdom cases for every I/O matrix row.
- [x] `app/docs/manual-test-plan.md` -- Risiko og reserve rows.

**Acceptance Criteria:**
- Given any choices, when shown, then every option's cost and effect and the exposure equal `responseOutcomes` and `exposure` for the concept.
- Given `npm test`, `npm run build` and `npm run lint` (CI), then all pass.

## Implementation Notes

- Implemented in the session on `feat/2-8-risiko-og-reserve` (from `chore/sprint-status-2-7-done`, `0e90faa`).
- Engine: `parseWeeks(text, min)` now takes 0 for reserve weeks; new `parseMnok` (comma or point, up to 3 decimals, whole thousands of NOK, max 1 000 MNOK). `reduce` unchanged.
- Content: `content/risk.ts` (names, options, reason, rows, `exposureText`); `format.ts` gains `formatNokAsMnokFine` (1–3 decimals, so a 63 000 NOK premium is not shown as 0,1 MNOK), `formatWeeksTenths`, `formatWeeks`, `formatMnokField`.
- Surface `ui/surfaces/risk.ts`; the impact in a risk's facts is the accept outcome (whole weeks, as R11 uses). The consequence table reuses the row patching; plan rows carry band badges once complete.
- *Risikoeksponering* in the top bar: expected cost incl. site overhead and expected delay, from when the step is open or has been left.
- The 3D card stays in the right column on this step.

## Spec Change Log

## Review Triage Log

| # | Source | Finding | Decision |
|---|---|---|---|
| 1 | Verification, Blind, Edge | Top-bar exposure after leaving the step untested; no `frameView` unit test | patch: app test on Legg frem and back on Konsept; `frame.test.ts` case for open, left and before |
| 2 | Blind | AC "every option equals `responseOutcomes`" not tested | patch: test compares every offered option of every risk with `optionText(responseOutcomes)` |
| 3 | Edge | "1 5" accepted as 15 MNOK | patch: only the ends are trimmed; test |
| 4 | Edge | ",5" refused | patch: a leading separator is accepted; tests |
| 5 | Edge, Blind | Small nonzero exposure shown as "0,0 MNOK"; mixed decimals in one table | patch: exposure uses `formatNokAsMnokFine` in the table and top bar |
| 6 | Edge, Blind | Reserve weeks had `inputmode=decimal` | patch: numeric for weeks, decimal for MNOK; test |
| 7 | Blind | Reserve unit hidden from screen readers | patch: unit linked by `aria-describedby`; test |
| 8 | Edge | An unknown or unoffered response value would throw in the handler | patch: ignored unless offered for the concept's risk |
| 9 | Blind | Effect costs exclude site overhead, so they do not add up to the exposure | patch: intro says each week of delay also costs the site overhead per week |
| 10 | Blind | `parseWeeks` doc outdated; duplicate import | patch |
| 11 | Blind | Tests: steel at 7 floors, reduce on E2, invalid first entry | patch: tests |
| 12 | Blind | Epic context risk row not updated | patch: risk and reserve line in `epic-2-context.md` |
| 13 | Blind | Manual plan lacks top bar and rail rows | patch: rows 10–11 |
| 14 | Blind | "til" used in one reason and not the other | reject: the combined text is the frozen I/O matrix wording |
| 15 | Blind | Silent revert of invalid input has no message | reject: frozen matrix says ignored, as on Tidsplan |
| 16 | Blind | Sprint status in-progress while spec in review | patch: set to review at hand-off |
| 17 | Blind | Possible double focus ring on radios | reject: `:focus-visible` on the row replaces the browser ring only visually; checked in the manual plan row 2 |
| 18 | Verification | `leggFrem` clause in `riskShown` redundant | reject: harmless, and keeps the figure if Legg frem is ever reached without a logged leave |

## Verification

**Commands:** (in `FraTomtTilTak/app`) `npm test`, `npm run build`, `npx biome check --error-on-warnings <changed files>` -- expected: pass.

**Manual checks:** `?ramme` → Risiko og reserve by keyboard only: choose a response per risk, set the reserve, watch *Risikoeksponering* and the bands; go back to Konsept, change system, return.
