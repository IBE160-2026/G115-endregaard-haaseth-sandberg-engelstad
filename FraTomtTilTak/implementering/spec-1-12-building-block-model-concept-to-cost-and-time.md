---
title: 'Story 1.12: Building-block model: concept to cost and time'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: 'ff1198e56a27598559c5209fb197f68a771dbb26'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The engine has parameters and draws but cannot yet turn a concept (floors, structural system) into plot, building cost and durations, so no figure on screen can be computed.

**Approach:** Add `src/engine/concept.ts` with R1–R9 as pure functions over `params`, and turn the example (a), (b), (c) and Appendix A answers in `worked-examples.test.ts` into real tests. R1–R9 leave `pending`.

## Boundaries & Constraints

**Always:**
- One function per rule, each with a doc comment starting with its id (`/** R5: … */`). All numbers come from `params.ts` (AD-5); the only literals are 0, 1 and 100.
- Integer units (AD-3): money in whole NOK, rounded once at the end of each rule to the nearest 1,000 NOK (§0: 3 decimals of MNOK). Durations are whole weeks at rule outputs, tenths inside. The rounding helpers for this (`toWholeWeeks`, `toThousandNok`) are added to `units.ts`, built on `roundDiv`.
- R4 returns a breach as data (`{ limit: 'height' | 'footprint', value, max }`), never throws; 8 floors gives the height breach (32 m > 28 m). An unknown system throws (programmer error).
- R8 covers base cost from reference durations, and the plan sums (`planCost`, `planWeek`, `meetsTargets`) with upfront cost, reserve and targets passed in as numbers (R11, R12, R14 are story 1.13).
- R9 warns when `|estimate − reference| > S25 % × reference`, strictly greater, in integers.
- **Decision (weeks in fixtures):** AD-3 says durations leave a rule as whole weeks, so the fixture helper `wk()` in `worked-examples.test.ts` becomes whole weeks (`wk(46)` = 46), and the two fractional values (expected delay 4.2 in (a), the week limit 70.35 in (j)) use a new `tenths()` helper. Story 1.11's fixture values do not change.
- The epics file's numbers for this story (building cost 73.734, base cost 164.254) are from before the fire rule; the tests use the document's current numbers (75.534, 166.054).

**Never:**
- No risks, responses, reserve, targets or bands (story 1.13), and no stage 2 rules.
- No change to `simulation-rules.md` or `params.ts` values.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Reference plan | 7 floors, steel | plot 548 m², plot cost 76.720, building cost 75.534, construction 46, total 58, base cost 166.054 | N/A |
| Fewer floors | 4 floors, steel | plot 958 m², 134.120, lifts 1.200, fire 0, base 216.254, total 55 | N/A |
| Height breach | 8 floors | `{ limit: 'height', value: 32, max: 28 }`, figures still computed | data, not an error |
| Half up | 7 floors precast: frame 10.5 | 11 weeks | N/A |
| R9 edge | reference 10: estimates 8, 12, 7 | no, no, warn | N/A |
| Bad system | `'wood'` | throws | programmer error |

</frozen-after-approval>

## Code Map

- `FraTomtTilTak/app/src/engine/data/params.ts` -- S1–S25, `fixed.workplaces`, `System`, `Part`. Read; do not change values.
- `FraTomtTilTak/app/src/engine/units.ts` -- add `toWholeWeeks(tenths)` and `toThousandNok(nok)`; keep `roundDiv`/`floorDiv` unchanged.
- `FraTomtTilTak/app/src/engine/concept.ts` -- new: `Concept`, `grossArea` (R1), `footprint`/`plotArea` (R2), `plotCost` (R3), `zoningBreaches` (R4), `buildingCost` with parts (R5), `referenceDurations` (R6), `siteOverhead` (R7), `baseCost`/`planCost`/`planWeek`/`meetsTargets` (R8), `estimateWarning` (R9).
- `FraTomtTilTak/app/src/engine/worked-examples.test.ts` -- (story 1.11) turn the R1–R9 todos of examples (a), (b), (c) into tests with literal titles; switch `wk` to whole weeks, add `tenths`.
- `FraTomtTilTak/app/src/engine/concept.test.ts` -- new: Appendix A (all 20 allowed concepts and the 8-floor row), plot cost falls with floors, the I/O matrix.
- `FraTomtTilTak/app/src/engine/rule-coverage.test.ts` -- remove R1–R9 from `pending`, lower `PENDING_CEILING` to 23.
- `FraTomtTilTak/planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md` -- R1–R9 and Appendix A. Read only.

## Tasks & Acceptance

**Execution:**
- [x] `FraTomtTilTak/app/src/engine/units.ts`, `units.test.ts` -- the two helpers and their tests.
- [x] `FraTomtTilTak/app/src/engine/concept.ts` -- R1–R9.
- [x] `FraTomtTilTak/app/src/engine/concept.test.ts` -- Appendix A and the matrix.
- [x] `FraTomtTilTak/app/src/engine/worked-examples.test.ts` -- enable the R1–R9 answers; the week helpers.
- [x] `FraTomtTilTak/app/src/engine/rule-coverage.test.ts` -- pending and ceiling.
- [x] `FraTomtTilTak/G115_Changelog.md`, `FraTomtTilTak/implementering/sprint-status.yaml` -- changelog; 1-12 to `review`.

**Acceptance Criteria:**
- Given 7 floors and steel, when the model runs, then steps 1–4 of example (a) pass with the document's current figures.
- Given example (b), when 4 floors run against 7, then the answers pass, and 8 floors gives the height breach as data.
- Given Appendix A, when all 20 allowed concepts run, then each cell matches, and fewer floors always cost more plot.
- Given the whole app, when `npm test`, `npm run build` and `npm run lint` run, then all pass, and the purity and arrow scans stay green.

## Implementation Notes

- After review: input checks on all R6–R9 plan functions, R5 rounds once, and the fixture week constants are whole weeks now (12, 13, …; they were tenths). 70.35 (example (j)) is not a fixture value: (j) uses week 71, and `tenths(70.35)` only appears as a helper test that throws. Verified: 290 tests pass and 79 todo in an LF checkout, lint clean, build OK.
- Implemented directly in the session. New: `src/engine/concept.ts`, `concept.test.ts` (Appendix A parsed from the document: 20 base costs and weeks, plot area and cost per floor count, lift cost, the 8-floor breach). Changed: `units.ts` (`TENTHS_PER_WEEK`, `NOK_STEP`, `toWholeWeeks`, `toThousandNok`), `worked-examples.test.ts`, `rule-coverage.test.ts`.
- Fixtures: `wk()` is now whole weeks and `tenths()` takes the fractional ones; the shared week constants are whole weeks. Answers gain an optional `actual()`; R2–R9 each have one test with a literal title that checks every built answer, and a test fails if a built rule still has an answer without `actual`. The R4 answers became the breach data (`[]` for 7 floors, the height breach for 8).
- `buildingCost` rounds work, lifts and fire separately for display and the total once from the exact sum (R5 rounds once). `baseCost` takes construction weeks so the plan (estimates) and the concept step (reference) share it.
- Checked by mutation: changing S13 steel from 102 to 103 % turned 7 tests red. A 1-floor concept is used to show the footprint breach (3,833 m² > 2,000 m²), though the app offers 3–8 floors.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | blind, edge, verification-gap | `system in S13` let inherited names (`'toString'`) through | low | patch | `Object.hasOwn`; test with `'toString'` |
| 2 | verification-gap | `planCost` never ran with a non-zero upfront | medium | patch | Test with example (a)'s 166.054 + 0.740 + 3.435 = 170.229 |
| 3 | edge | No input checks on weeks, estimates, reserve or costs (negative, fractional, NaN, reference 0) | medium | patch | `checkWhole`/`checkDurations` in R6–R9 plan functions; tests for each |
| 4 | blind | Appendix A's fire-class column not checked per system | low | patch | Direct test: 0 at 3–4 floors; 1.500, 1.500, 3.300, 2.500 at 5 |
| 5 | blind | 8 floors: "figures still computed" not shown | low | patch | Test: 2 lifts, lift cost, frame 10, base cost a whole number |
| 6 | blind | R7 answers used literal weeks, not R6's output | low | patch | `siteOverhead(constructionWeeks(referenceDurations(…)))` |
| 7 | edge | R5 rounded twice (NOK, then 1,000) | low | patch | Work and total now rounded once from the exact ×100 value |
| 8 | blind | `built` listed R1, which has no worked-example answer | low | patch | R1 dropped from `built`; it is tested in `concept.test.ts`; changelog says R2–R9 |
| 9 | blind | Stale comment on how to enable todos | low | patch | Points to `actual` + `checkRule` + `built` |
| 10 | blind | Local `Part` type duplicated `params.ts` | low | patch | Imported from `data/params` |
| 11 | blind | R3 monotonicity looped over systems though plot ignores the system | low | patch | Runs once and asserts every system pays the same |
| 12 | edge | Appendix money parse and slice too loose | low | patch | 3-decimal check; slice stops at the next `## ` |
| 13 | blind, edge | Spec says 70.35 uses `tenths()` and fixture values do not change | low | reject | Fix is a spec edit; Implementation Notes record the real change |
| 14 | blind | Spec `in-review` vs sprint `review` | false | reject | Two vocabularies by design (spec template vs sprint status) |
## Verification

**Commands:**
- `npm test` (in `FraTomtTilTak/app`) -- expected: all pass
- `npm run build` -- expected: success
- `npm run lint` -- expected: no findings (in an LF checkout on this machine)
