---
title: 'Story 4.3: Overtime and hiring'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: '4cda60945d82f5cab4133b7eb0df1aebbdd897cb'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `replay` (4.2) applies effects, but nothing builds the overrun's options. Overtime, heavy overtime and hiring (R20, R21) with the site cap (R32) exist only as rules, so examples (c), (f) and (h) cannot be checked beyond "take the delay".

**Approach:** Add `engine/options.ts` with pure builders that turn a part's work weeks and work mode into options with an `Effect`. The builders are take the delay, overtime (heavy the second time), and hiring `h` workers, with the capacity limit and the R20 cap warning as adviser records. The overrun's option list is built from them. The forecast of each option comes from `replay`.

## Boundaries & Constraints

**Always:**
- **R20.** Overtime: `D = round(W × S26 ÷ (S26 + S31))` (×7/6). The premium is `S27 × S31 × S28 × S29` per overtime week. Heavy overtime, chosen a second time on the same part, uses twice S31 (×4/3, 0.078 per week) and comes with a warning record `{ kind: 'warning', ruleId: 'R20', subject: part, values: { hours: 1250, cap: 1000 } }` (h×100 per week). W is always the part's uncompressed work weeks, and idle weeks are never compressed (R19).
- **Heavy overtime replaces overtime on that part.** Its effect sets `work` to the heavy D, and its `cost` is the heavy premium minus the overtime premium already paid on the part, so the run's total is `D_heavy × 0.078`.
- **R21 (revision 11).** `D = round(W × S27 × 100 ÷ (S27 × 100 + h × S33.output))`. The extra cost is `h × S26 × S28 × (100 − S33.output) %` per week, times D. Money is rounded once, to 1,000 NOK. `h` is in steps of S37 from S32.min, and the default is S32.start (12).
- **R32.** `S27 + h ≤ S36`. A larger `h` is refused, giving no effect and a record `{ kind: 'capacity', ruleId: 'R32', subject: part, values: { h, crew, capacity } }`. `maxHire()` is the largest allowed step (16).
- **Work modes.** `Effect` gets an optional `mode: 'overtime' | 'heavyOvertime' | 'hire'`, so a run shows each part's mode. Overtime and hiring cannot be combined on one part. Hiring is never offered on a part with overtime, and overtime never on a hired part. Heavy overtime is the most a part can get, so overtime is not offered again after it.
- **The overrun's options (FR-20)** come in this order: take the delay `{ cost: 0, idle: 0 }`, overtime (or heavy overtime), then hire at the student's `h`. Each option carries its effect and any record. The AI's ranking at `h = 12` is story 4.5.
- The figures follow the rules document (examples (c), (f), (h)).

**Never:**
- No AI ranking (4.5), risk, change-request or opportunity options (4.4), UI, log entries, or rules-document changes.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| (c) overtime | W 16, no mode | work 14, cost 0.546; replay 168.100, week 63 | N/A |
| (c) hire 12 | W 16, h 12 | work 13, cost 1.901; replay 169.155, week 62 | N/A |
| (f) every h | h 4, 8, 12, 16 | D 15, 14, 13, 12; cost 0.731, 1.365, 1.901, 2.340; forecast 168.585, 168.919, 169.155, 169.294 | N/A |
| Capacity | h 20 | refused, R32 record, no effect; `maxHire()` 16 | N/A |
| Bad step | h 6, 0, or a fraction | throws | RangeError |
| Heavy overtime | W 16, mode overtime (14 paid 0.546) | work 12, cost 12 × 0.078 − 0.546 = 0.390; R20 warning record | N/A |
| No combining | mode overtime or heavy | no hire option; after heavy, no overtime option | N/A |
| Idle weeks | ground with 4 idle weeks (E5), overtime on W 16 | work 14, idle still 4 | N/A |
| (h) visible | week 12, overtime / hire 12 | 165.100, week 53 / 166.155, week 52; each 3.000 and 10 weeks below R24; same order as R24 | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/replay.ts` -- `Effect`, `Run`, `PartRun.work`. Add `mode?` to `Effect`, and keep it in the run's copy of each effect. Add `modeAt(run, part)`, the last mode at a part (or null).
- `app/src/engine/events.ts` `selectEvents(...).actual` -- the uncompressed work weeks W for a part.
- `app/src/engine/data/params.ts` -- S26 (3750 h×100), S27 (24), S28 (650), S29 (40 %), S31 (625 h×100), S32 `{ min, max, start }`, S33 `{ output: 50 }`, S36 (40), S37 (4).
- `app/src/engine/units.ts` -- `roundDiv`, `toThousandNok`.
- `app/src/engine/adviser/record.ts` -- `AdviserRecord`. Widen `Kind` with `'capacity'` (the R32 record), and reuse `deepFreeze`.
- `app/src/engine/worked-examples.test.ts` -- (c) R20, R21 and R24 overtime/hire; (f) R21 ×4 and R32; (h) R34 overtime, hire, "3.000 and 10 weeks below" and ranking (order by cost). R34 then has every answer computed: add R20, R21, R32 and R34 to `built`. R24 stays partial ((g) needs 4.4). R28 (f) stays a todo.
- `app/src/engine/rule-coverage.test.ts` -- remove R20, R21 and R32, and set `PENDING_CEILING` to 7.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/adviser/record.ts` -- add the `'capacity'` kind.
- [x] `app/src/engine/replay.ts` (+ test) -- `Effect.mode`, `modeAt`.
- [x] `app/src/engine/options.ts` -- `overtimeOption(part, W, mode)`, `hireOption(part, W, h, mode)`, `maxHire()`, `overrunOptions(part, W, mode, h = S32.start)`.
- [x] `app/src/engine/options.test.ts` -- one test per I/O row (titles start with R20, R21, R32 or R34).
- [x] `app/src/engine/worked-examples.test.ts`, `rule-coverage.test.ts` -- wire and shrink as in the Code Map.
- [x] `implementering/sprint-status.yaml` -- 4-3 → `in-progress`.

**Acceptance Criteria:**
- Given any part W from 1 to 40 and every allowed h, when options are built, then D ≤ W, heavy D ≤ overtime D, costs are whole thousands of NOK, and no option list both offers hiring and has a part with overtime.

## Implementation Notes

- Implemented and reviewed in this session, without subagents (Oskar working solo, 2026-12-07).
- Heavy overtime's factor (2 × S31) is the rule constant `eventRules.heavyOvertimeMultiple` (AD-5), checked against R20's text in `params.test.ts`.
- `hireOption` returns null on any part with a work mode, so a part is also hired at most once. It never comes up in play, since hiring is offered only at the overrun, which is one event, but it keeps the builder safe for 4.4.
- `AdviserRecord`'s kind now includes `'capacity'` (R32).
- Worked examples: (c) R20, R21 and R24 for overtime and hire; all of (f) except R28; all of (h). R20, R21, R32 and R34 are in `built`. R24 stays partial ((g) needs 4.4).
- Verified: `npm test` 1000 passed, 33 todo (was 46). `tsc --noEmit`, `npm run build` and `biome check src/engine test` are clean.

## Spec Change Log

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | adversarial | `overtimeOption` needs the uncompressed W. A caller passing `PartRun.work` (already compressed) would get the wrong heavy D and the wrong premium already paid. | medium: story 4.4 (R22 option 3) is the first caller with a part already on overtime. | patch: the JSDoc now states that W is `selectEvents(...).actual[part]`, not `PartRun.work`. |
| 2 | edge-case | Hiring was offered again on a part already hired. | low: it cannot happen in play (hiring only at the overrun), but the builder allowed it. | patch: `hireOption` returns null on any mode, and a test covers it. |
| 3 | edge-case | A refused h (over capacity) silently leaves hiring out of `overrunOptions`. | false: the stepper never goes past `maxHire()`, and `hireOption` gives the R32 record for the card (4.7). | rejected |
| 4 | verification-gap | The (f) "against taking the delay" answers are differences of two forecasts, not R21 output alone. | false: the example states them as part of R21's table, and the test computes both forecasts with `replay`. | rejected |

## Design Notes

Heavy overtime's cost is the increment, so that two effects at one part (E1 overtime, then overtime again at E5 through R22 option 3 in story 4.4) add up to the rule's total. `replay` already lets the last `work` win.

## Verification

**Commands:**
- `npm test` (in `FraTomtTilTak/app`) -- expected: all pass, with fewer todos than 46.
- `npx tsc --noEmit -p .`, `npm run build` and `npx biome check src/engine test` -- expected: clean.
