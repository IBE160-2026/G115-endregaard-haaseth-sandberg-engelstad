---
title: 'Story 1.13: Risks, responses, suggested reserve, targets and bands'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '726f98963e0fb3cf7b46ea43ed4502ea98c5adac'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The engine can price a concept but not its risks, so it cannot suggest responses or a reserve, derive the targets (week 67, 171 MNOK) or judge a result in bands. The risk step, the order and the debrief all need these.

**Approach:** Add `src/engine/risks.ts` (R10 known risks per concept, R11 responses and exposure, R12 suggested responses and reserve) and `src/engine/targets.ts` (R14 targets from the reference plan, R29 bands), with the R11 response factors in `params.ts`. Turn the example (a) step 5–7, example (j) and R14 table answers into tests.

## Boundaries & Constraints

**Always:**
- One function per rule with its id in the doc comment; integer units (AD-3); every number from `params.ts` (AD-5).
- **Decision (R11 factors):** the response factors in R11's table (reduce 20 % of I upfront and half the cost, transfer 125 % × p × c, avoid 50 % of I) are not S-values, so they go into `params.ts` as an `R11` response table with source and flag, next to the R10 risk table. `simulation-rules.md` does not change. The 0.10 in R12's reserve is derived from S24 (its mean), not stored.
- R10: a concept has four risks, E4, E5, E2 and its system's risk, in R10 order; E2's p is S-value per floor × floors.
- R11/R12: expected totals and ties are compared exactly (no rounding before the comparison); a shown amount is rounded once to 1,000 NOK. Ties go to the lower expected delay, then to the order accept, reduce, transfer, avoid. Transfer is not offered when c = 0. A reduced delay is ⌊d ÷ 2⌋.
- R14: targets are derived from the reference plan (7 floors, steel, reference durations, suggested responses and reserve), never stored. Target cost is the plan cost rounded **up** to whole MNOK.
- R29: bands `on`, `slightly`, `clearly` for cost and week; the week limit is rounded up (70.35 → 71). Norwegian labels stay out of the engine.
- The epics file's figures for this story (169 MNOK, 177.451) are from before the fire rule; tests use the document (171, 179.550/179.551).
- `pending` loses R11, R12, R14 and R29 (to 19). R13 (reserve during stage 2) stays pending for Epic 4.

**Never:**
- No stage 2 (events, R13 reserve use, forecasts) and no adviser text.
- No change to `simulation-rules.md` or existing S-values.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Example (a) step 5 | 7 floors, steel | expected totals per cell as in the table; suggested E4 accept, E5 reduce (tie on cost, lower delay), E2 reduce, E3 accept; E3 transfer not offered | N/A |
| Reserve | same | upfront 0.740, expected delay 4.2, expected cost 0.735, reserve 9 weeks and 3.435 | N/A |
| Targets | parameters as they are | week 67, plan cost 170.229, target 171 MNOK | N/A |
| R14 table | all 20 concepts | each plan week and cost, and their band marks ✓ ≈ ✗ | N/A |
| Bands (j) | 171.000/67, 174.354/69, 179.550/71, 179.551/72 | on/on, slightly/slightly, slightly/slightly, clearly/clearly | N/A |
| Tie at p = 25 % | 5 floors: E2 accept 0.125 = reduce 0.125 | reduce (lower delay) | N/A |

</frozen-after-approval>

## Code Map

- `FraTomtTilTak/app/src/engine/data/params.ts` -- `risks` (R10, story 1.9); add the R11 response table (`responses`). Keep S-values.
- `FraTomtTilTak/app/src/engine/concept.ts` (story 1.12) -- `baseCost`, `referenceDurations`, `constructionWeeks`, `totalWeeks`, `planCost`, `planWeek`; reuse, do not change behaviour.
- `FraTomtTilTak/app/src/engine/units.ts` -- `roundDiv`, `floorDiv`, `toThousandNok`, `NOK_STEP`; add a whole-MNOK round-up helper if needed.
- `FraTomtTilTak/app/src/engine/risks.ts`, `risks.test.ts` -- new: R10–R12.
- `FraTomtTilTak/app/src/engine/targets.ts`, `targets.test.ts` -- new: R14 and R29; the R14 table parsed from the document.
- `FraTomtTilTak/app/src/engine/worked-examples.test.ts` -- enable R11, R12, R14 answers of (a), R29 answers of (d), (g), (j), using `actual` + `checkRule` + `built` (story 1.12's pattern).
- `FraTomtTilTak/app/src/engine/rule-coverage.test.ts` -- remove R11, R12, R14, R29 from `pending`; ceiling 19; move R13's comment to Epic 4.
- `FraTomtTilTak/planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md` -- R10–R14, R29, example (a) step 5–7, (j), Appendix A's suggested-response notes. Read only.

## Tasks & Acceptance

**Execution:**
- [x] `params.ts`, `params.test.ts` -- R11 response table with source and flag.
- [x] `risks.ts`, `risks.test.ts` -- R10–R12 and the matrix rows on risks and reserve; the suggested responses of Appendix A for every concept.
- [x] `targets.ts`, `targets.test.ts` -- R14 and R29; the R14 table read from the document.
- [x] `worked-examples.test.ts` -- enable the answers listed in the Code Map.
- [x] `rule-coverage.test.ts` -- pending and ceiling.
- [x] `G115_Changelog.md`, `sprint-status.yaml` -- changelog; 1-13 to `review`.

**Acceptance Criteria:**
- Given 7 floors and steel, when risks and responses run, then step 5 of example (a) passes cell by cell.
- Given the reference plan, when targets are derived, then week 67 and 171 MNOK come out, derived and not stored.
- Given R14's table, when all 20 concepts run with suggested responses and reserve, then each cell and band mark matches.
- Given the whole app, when `npm test`, `npm run build` and `npm run lint` run, then all pass.

## Implementation Notes

- After review: `meanDeviation` is gone (the reserve divides once), reduce cost is exact, `knownRisks`/`exposure`/bands validate input, `targets(reference)` takes the plan, `byR12` is exported, `Exposure` gains `expectedDelayTenths`. 322 tests pass locally (+ the 2 known Windows lint tests), all pass in an LF checkout, lint clean, build OK.
- Implemented directly in the session. New: `engine/risks.ts`, `risks.test.ts`, `engine/targets.ts`, `targets.test.ts`. Changed: `params.ts` (R11 table `responses` with `delayDivisor` so no rule holds a 2; `RESPONSES`, `Response`; `fixed.referenceConcept` for R14), `units.ts` (`NOK_PER_MNOK`, `ceilDiv`), `worked-examples.test.ts` (18 answers of (a), (d), (g), (j) now computed), `rule-coverage.test.ts` (pending 19).
- Exact units: expected values in NOK × 10,000, expected delay in percent-weeks (420 = 4.2), expected cost in NOK × 100. Ties compare these exact values, so example (a)'s E5 tie and the 5-floor E2 tie hold. A shown amount is rounded once to 1,000 NOK (E2 transfer premium 0.0875 → 0.088, total 0.1925 → 0.193).
- All 20 cells of the R14 table and their band marks matched on the first run. Checked by mutation: reduce 20 → 25 % turned 9 risk/target tests red. Verified: LF checkout lint clean, all tests pass, build OK.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | blind, edge | `meanDeviation` rounded S24's mean before the reserve formula | medium | patch | One division: round(Σ S24 × reference + expected delay × n, 100 n); right today only because the mean is exactly 10 |
| 2 | edge | Reduce's half cost was rounded before the expected value | low | patch | Cost if it occurs is carried in NOK × 100, so ½ c stays exact |
| 3 | edge | A non-whole delay in R10 would be rounded silently | low | patch | `delayWeeks` throws unless the tenths are whole weeks |
| 4 | edge, blind | `knownRisks` did not check the concept or that p stays within 0–100 % | medium | patch | `checkConcept` (exported from concept.ts) and a range check; tests for a bad system, 0 floors and 21 floors (E2 105 %) |
| 5 | edge, blind | `exposure` ignored a choice for a risk the concept does not have | medium | patch | Throws; test with E9 for steel |
| 6 | verification-gap | Default accept for a risk with no choice was not pinned | low | patch | `exposure(steel7, {})`: upfront 0, expected delay 5.35 weeks |
| 7 | verification-gap, blind | `expectedTotal` (expected cost incl. site overhead) never asserted | medium | patch | 1.995 for example (a) (0.735 + 0.300 × 4.2) |
| 8 | verification-gap, blind | `costExclReserve` never asserted | medium | patch | 166.794 for the reference plan |
| 9 | blind, verification-gap | "Derived, not stored" could not fail | medium | patch | `targets(reference)` takes the plan; test: 4 floors steel would give week 64 and 221 MNOK |
| 10 | blind | Third R12 tie-break never reached | low | patch | `byR12` exported and tested on a constructed full tie |
| 11 | blind | `meetsTargets` and the bands judge the same limit separately, untested together | low | patch | Test: only 7 floors steel meets both targets of all 20 concepts |
| 12 | edge | Bands accepted NaN or fractions | low | patch | Whole numbers ≥ 0 or a throw; tested |
| 13 | edge | Example bands used the derived targets, not the stated 171/67 | low | patch | `exampleTargets` from the examples; R14 tests that `targets()` gives them |
| 14 | blind | Answers depended on object key order (`Object.values`) | low | patch | Fields picked explicitly |
| 15 | blind | `referenceConcept` and the R11 Accept row / "not offered" clause not checked against the document | low | patch | Text checks in `params.test.ts`; `fixed` comment names R14 |
| 16 | blind | `Plan` cost fields shared one doc comment | low | patch | One comment each |
| 17 | blind | Changelog said Epic 1 is complete while 1.11–1.13 await review | low | patch | Reworded |
| 18 | blind | Public fields mix scales (NOK × 10,000, percent-weeks, NOK) | low | reject | Each field's doc names its unit; consumers get shown values (`upfront`, `expected`, `expectedDelayTenths`) beside the exact ones |
| 19 | edge | Shown per-response upfronts may not add up to the shown total (two 0.088 vs 0.175) | low | reject | R8 rounds the plan once from exact values (§0); the per-row figures are display only |
## Verification

**Commands:**
- `npm test` (in `FraTomtTilTak/app`) -- expected: all pass
- `npm run build` -- expected: success
- `npm run lint` -- expected: no findings (in an LF checkout on this machine)
