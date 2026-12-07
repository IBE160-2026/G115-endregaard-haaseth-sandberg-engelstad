---
title: 'Story 4.4: Risk, change-request and opportunity options'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: '1e92a3910bf90bbc2ed56b165dc67e93941ee20d'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Only the overrun has options (4.3). A known risk, the change request and an opportunity cannot be decided, so examples (d) and (g) cannot be played, and no event can show what each choice does now and later.

**Approach:** Extend `engine/options.ts` with the options for an external risk (R22, with the stage 1 response from R11), the change request (R23) and an opportunity (R33), plus one `eventOptions` entry point for any event. Add `forecastOptions`, which gives each option's full (R24) and visible (R34) forecast from the student's state by `replay`. This is the "later" half of each option. The effect is the "now" half.

## Boundaries & Constraints

**Always:**
- **R22, a known risk** that fires, in order:
  1. `impact`: the delay and cost of the student's stage 1 response from `responseOutcomes` (R11), with the delay as idle weeks.
  2. `alternative`: the R10 alternative applied to the delay after the response. `halved` means ⌊delay ÷ 2⌋ and `zero` means 0. The cost is the response's cost plus the alternative's cost. Example (d): E5 accepted gives 2 weeks and 2.000 + 0.500.
  3. Overtime on the part (R20, heavy if the part already has overtime): the impact still applies as idle weeks and cost, and overtime compresses only the part's work weeks, with its premium added. It is left out when the part is hired.
- An avoided risk never fires (already in 4.1). A transferred risk's impact is its delay at 0 cost.
- **R23, the change request:** `now` is S34.now (+2.000, +2 idle weeks at its part), and `later` is S34.later (+3.000, no weeks).
- **R33, an opportunity:** `take` is S39 or S40 (the saving as a negative cost, plus 1 idle week), and `decline` is no change.
- **`eventOptions(event, context)`.** The context is the plan's concept and choices, the part's uncompressed work weeks W (`selectEvents(...).actual[part]`), the part's work mode (`modeAt`) and the student's `h`. It returns 2–4 options in the order above. E1 reuses `overrunOptions`.
- **`forecastOptions(plan, draws, decisions, index, options, visibleAt)`.** `decisions` holds the effects of the events before `index`. Each option is forecast with no further events (R24), both in full and visible at `visibleAt` (R34).
- Options are data in whole NOK and weeks, frozen. Money from the S-values and the R10 table, never literals (AD-5).

**Never:**
- No AI ranking or reliability (4.5), no UI or log entries (4.7), no rules-document change.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| (d) E5 accepted | after E1 taken as the delay | impact 4 weeks, 2.000; alternative 2 weeks, 2.500, forecast 171.254 (week 67) against impact 171.354 (week 69); overtime option present | N/A |
| (d) E8 | after E1 delay and E5 impact | now 173.954 (week 71), later 174.354 (week 69) | N/A |
| (g) O1 | after E1 delay and E5 impact | take 170.454 (week 70), decline 171.354 (week 69) | N/A |
| Reduced risk | E5 reduce | impact ⌊4 ÷ 2⌋ = 2 weeks and 1.000; alternative 1 week and 1.500 | N/A |
| Transferred risk | E5 transfer | impact 4 weeks and 0; alternative 2 weeks and 0.500 | N/A |
| E2 alternative `zero` | E2 accepted | alternative 0 weeks, 0.200 + 0.400 | N/A |
| Hired part | risk at a part with mode `hire` | impact and alternative only (2 options) | N/A |
| Overtime part | risk at a part with overtime | its overtime option is heavy, with the R20 warning | N/A |
| Every event | any seed and plan | 2–4 options, each with a frozen effect | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/options.ts` -- `Option`, `OptionId` (add `impact`, `alternative`, `now`, `later`, `take`, `decline`), `overtimeOption`, `overrunOptions`. Add `riskOptions`, `changeRequestOptions`, `opportunityOptions`, `eventOptions`, `forecastOptions`.
- `app/src/engine/risks.ts:65` `responseOutcomes({ risk, p })` -- `.delay` and `.cost` per response. `knownRisks(concept)` gives the `ConceptRisk`.
- `app/src/engine/data/params.ts` -- `risks[].alternative` `{ delay: 'halved' | 'zero', cost }`, S34 `{ now, later }` (delay in weeks×10), S39 and S40 (weeks×10), and `responses.reduce.delayDivisor` (2) for "halved".
- `app/src/engine/replay.ts` -- `replay`, `Policy`, `Effect`, `modeAt`. `app/src/engine/events.ts` -- `GameEvent`, `selectEvents`.
- `app/src/engine/worked-examples.test.ts` -- wire (d) R22 and R23, and (g) R33 is already done. Wire (g) R24 take/decline, so R24 has every answer: add R22, R23 and R24 to `built`. R25 (g) "the AI recommends taking it" stays a todo (4.5).
- `app/src/engine/rule-coverage.test.ts` -- remove R22 and R23, and set `PENDING_CEILING` to 5.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/options.ts` -- the builders above.
- [x] `app/src/engine/options.test.ts` -- one test per I/O row (titles R22, R23, R33, R11 or R24), plus a many-seeds test over `eventOptions`.
- [x] `app/src/engine/worked-examples.test.ts`, `rule-coverage.test.ts` -- wire and shrink.
- [x] `implementering/sprint-status.yaml` -- 4-4 → `in-progress`.

**Acceptance Criteria:**
- Given 300 seeds and plans with mixed responses, when every event's options are built and each option is forecast, then every event has 2–4 options, no avoided risk appears, and every forecast equals a `replay` with that option's effect.

## Implementation Notes

- Implemented and reviewed in this session, without subagents (Oskar working solo, 2026-12-07).
- R22's halving has its own rule constant, `eventRules.halvedDivisor` (checked against R22's text), not R11's reduce divisor.
- A risk with no response in `choices` is treated as accepted. Approved plans have a response for every risk, so this only matters for test fixtures.
- Worked examples: (d) R22 and R23, and (g) R24 take/decline. R22, R23 and R24 are in `built`. `pending` goes from 7 to 5 (R25–R28 and R31 are left).
- Verified: `npm test` 1012 passed, 29 todo (was 33). `tsc --noEmit`, `npm run build` and `biome check src/engine test` are clean.

## Spec Change Log

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | adversarial | The R22 alternative's ⌊delay ÷ 2⌋ reused R11's `responses.reduce.delayDivisor`, so changing reduce would silently change every alternative. | medium: the group can tune R11 in the data file (AD-5) and would not expect R22 to move. | patch: `eventRules.halvedDivisor` with a test against the R22 text. |
| 2 | edge-case | A missing response in `choices` falls back to accept instead of failing. | low: an approved plan always has every response (story 2.8 blocks Next without them). | rejected (low) |
| 3 | edge-case | `forecastOptions` ignores decisions past `index`. | false: forecasts are "no further events" (R24), so later decisions must not apply. A shorter list throws. | rejected |
| 4 | verification-gap | The overtime option on a risk could lose the R20 warning when it is merged with the impact. | false: `combine` spreads the overtime option, which keeps `warning`. The test "on a part with overtime it is heavy, with the cap warning" asserts it. | rejected |

## Design Notes

R22's third option keeps the risk's impact and adds overtime on the part. Overtime cannot remove a contamination delay, only win back work weeks. This is the only reading that fits R19 ("risk delays are idle weeks; overtime compresses only work weeks").

## Verification

**Commands:**
- `npm test` (in `FraTomtTilTak/app`) -- expected: all pass, with fewer todos than 33.
- `npx tsc --noEmit -p .`, `npm run build` and `npx biome check src/engine test` -- expected: clean.
