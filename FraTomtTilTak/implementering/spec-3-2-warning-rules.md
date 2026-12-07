---
title: 'Story 3.2: Warning rules (without citations)'
type: 'feature'
created: '2026-12-01'
status: 'done'
baseline_commit: '7e45d5b3a3b7021cd88fb4b5215bde94827dac4e'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Rådgiver must warn when a plan breaks a rule (FR-13, FR-15, FR-36, R4, R9), as data the UI can word (AD-10). The engine has the checks (`estimateWarning`, `zoningBreaches`, R11 outcomes, `targets`), but no adviser warning records.

**Approach:** A pure `engine/adviser/warn.ts` with `warn(state)` that returns every open warning as a record `{ kind: 'warning', ruleId, subject, values }`, with no text, in the same shape as story 3.1's suggestions.

## Decision (Hedda, 2026-12-01): split

The schedule-warning **citations** are left out of this story. The rules do not say which project and figure each main part cites per system (precast is not named), the cast-in-place source (TU 2015) is not in `references.ts`, and Elvebredden lacks its floor size and BRA/gross flag. That becomes its own follow-up once the group decides the mapping. The two AC "steel or CLT cites a project" and "cast-in-place: generic reference with its source" are therefore **not** met here.

## Boundaries & Constraints

**Always:**
- Records, in this order (each group in the engine's own order):
  1. **R4**, one per zoning breach: `subject` `height` or `footprint`, values `value`, `max` (metres or m²).
  2. **R9**, one per main part with a filled estimate that warns (`estimateWarning`, S25, strictly greater), in R6 order: values `estimate`, `reference` (the concept's R6 reference duration).
  3. **FR-36 reserve**, once, when the reserve is filled and its weeks or its cost is 0: values `weeks`, `cost`.
  4. **FR-36 response**, one per known risk (R10 order) whose chosen response is `reduce` or `transfer` and whose upfront cost is strictly above the risk's expected cost `p × I` (the accept outcome's expected total), compared exactly: values `response`, `upfront`, `expectedCost` (both NOK, shown rounding).
  5. **FR-13**, only when the plan is complete (as `derive` defines it): `subject` `cost` and/or `week` when over the target, values `plan`, `target`, `band` (R29 band id).
- `ruleId` is `R4`, `R9`, `FR-36` or `FR-13`. Values are engine ids, whole numbers or booleans. Same input, same deeply frozen output. Unfilled fields (`null`) never warn.
- Story 3.1's record shape is shared, not copied: one record type for suggestions and warnings in `engine/adviser`.
- Test titles start with the rule id (`R9 …`, `FR-36 …`).

**Never:**
- No citation field, no change to `references.ts` (the follow-up).
- No text, no `content`/`ui` change, no change to `derive`'s `WarningCode` or the log (story 3.3).
- No edit to `simulation-rules.md` or `epics.md`; no new parameter.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| R9 within band | reference 10, estimate 8 or 12 | no R9 record | N/A |
| R9 warns | reference 10, estimate 7 | R9 record, `estimate` 7, `reference` 10 | N/A |
| R4 height | 8 floors | R4 `height`, `value` 32, `max` 28 | N/A |
| Zero reserve | reserve weeks 0 (cost filled) | one FR-36 `reserve` record | N/A |
| Overpaying | 3 floors, E2 reduce (p 15 %) | FR-36 record for E2: upfront above `p × I` | N/A |
| Not overpaying | 7 floors, the R12 suggested responses | no FR-36 response record | N/A |
| Missed target | complete plan over 171 MNOK or week 67 | FR-13 `cost`/`week` with band | N/A |
| Empty draft | fresh playthrough, nothing filled | only R4 records if the concept breaks zoning | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/adviser/suggest.ts` (story 3.1) -- `Suggestion`, `SuggestionValue`, `deepFreeze`; move the shared shape and `deepFreeze` to a new `adviser/record.ts` and import it in both files. Keep `suggest`'s output unchanged.
- `app/src/engine/concept.ts` -- `estimateWarning(estimate, reference)` (R9, l. 176), `referenceDurations`, `PARTS`, `zoningBreaches` → `Breach { limit, value, max }`.
- `app/src/engine/risks.ts` -- `knownRisks`, `responseOutcomes` (`upfrontExact`, `expectedExact`, shown `upfront`, `expected`); the accept outcome's `expectedExact` is `p × I`.
- `app/src/engine/derive.ts` -- `derive(state).plan` and `.bands` (complete plan and its R29 bands), `.targets`. Read only; do not change.
- `app/src/engine/playthrough.ts` -- `Playthrough.draft` (`estimates`, `choices`, `reserve` with `null` = unfilled); `reduce` commands for test setup.
- Overpaying, today's figures: transfer never exceeds `p × I` for E2–E10; reduce does when p < 20 % (E2 at 3 floors, 15 %).

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/adviser/record.ts` -- shared record type and `deepFreeze`, moved from `suggest.ts`.
- [x] `app/src/engine/adviser/warn.ts` + test -- `warn(state)` per the Boundaries -- every I/O row, order, determinism, frozen output.
- [x] `FraTomtTilTak/implementering/deferred-work.md` -- one entry: the citation follow-up (mapping per part and system incl. precast, TU 2015 as a generic source, Elvebredden floor size and BRA/gross), linking this spec.

**Acceptance Criteria:**
- Given any draft, when `warn` runs, then it returns records with `kind`, `ruleId`, `subject` and `values`, and no string outside ids.
- Given `npm test`, `npm run build`, `npm run lint` in `FraTomtTilTak/app`, then all pass.

## Implementation Notes

- Built on `feat/3-2-warning-rules`, branched from `feat/3-1-suggestion-rules` (Hedda's choice): the PR targets that branch and merges after PR #36.
- New: `adviser/record.ts` (shared `AdviserRecord`, `RecordValue`, `deepFreeze`, moved from `suggest.ts`), `adviser/warn.ts` and `warn.test.ts`. `suggest`'s output is unchanged.
- A reserve warns only when both fields are filled (as `derive`'s `reserveComplete`); 0 weeks with the cost empty gives nothing yet. FR-13 reads `derived.warnings`, so the adviser and the approval gate cannot disagree.
- With today's figures only E2 at 3 floors overpays (reduce, p 15 %); transfer never does, and no concept breaks the footprint limit.
- The citation follow-up is in `deferred-work.md`; it has no story key in sprint status yet.
- Verified 2026-12-01: `npm test` 446 passed, 58 todo (33 files); `npm run build` and `npm run lint` clean.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | verification-gap, blind | The ordering test never holds an FR-36 response record | low | patch | True: E2 reduce does not overpay at 8 floors. A second ordering test at 3 floors pins R9, reserve, E2, FR-13. |
| 2 | verification-gap | "FR-36 response warnings come in R10 order" cannot observe an order | low | patch | True: only E2 can overpay with today's figures. Retitled. |
| 3 | blind | AD-10 shape tests are titled `R4`/`R9`, counting as rule coverage | low | patch | True; retitled `AD-10`. |
| 4 | blind | Header claims FR-15, no record has that id | low | patch | True; the comment says R9 is the FR-15 schedule warning. |
| 5 | blind | FR-13 repeats `derive`'s target comparison | low | patch | True: two copies could drift from the approval gate. FR-13 now reads `derived.warnings`. |
| 6 | edge, blind | Exact upfront above p × I while the shown values round equal | low | reject | Unreachable today: only E2 at 3 floors overpays (100,000 vs 75,000). The fix adds a guard; story 3.3 words the record. |
| 7 | blind | FR-36 "no reserve set" and a half-filled reserve do not warn | low | reject | Unfilled input is incomplete, not a warning (UX: incomplete input shows no InfoBar), and approval is blocked until both fields are filled; the warning shows as soon as they are. Matches the matrix row "weeks 0 (cost filled)". |
| 8 | blind | Logging of warnings (FR-15) has no hand-off | false | reject | Epics story 3.3's AC owns it ("logged once"); the spec's Never names 3.3. |
| 9 | blind | No test at exactly week 67 / 171 MNOK | low | reject | Week 67 is covered by the R12 plan test (week 67, 170.229, no warning); FR-13 now reuses `derive`'s comparison. |
| 10 | blind | R4 footprint never tested | low | reject | Unreachable: 3 floors needs 1,278 m² of 2,000. Handled through `derive.breaches`. |
| 11 | blind | No test that `warn` leaves the input unchanged; `suggest` freeze after the move | low | reject | `suggest.test.ts` still asserts deep freezing; the engine's purity scan covers side effects. |
| 12 | blind | Sprint status vs spec status; the citation follow-up has no story key | low | reject | Status syncs to `review` at presentation. The follow-up is in `deferred-work.md` and is raised with Hedda for the group. |
| 13 | blind | Id allow-list in the test is hand-written | low | reject | A new id fails the test loudly; same call as story 3.1 (#13). |
| 14 | verification-gap | Transfer branch never shown to warn | low | reject | Unreachable with today's data (`0.25c ≤ 0.3d` for every risk); a test would need fake parameters. |
| 15 | verification-gap | `playthrough.ts` keeps its own `deepFreeze` | low | reject | Outside the spec, which moves only the copy in `suggest.ts`. |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test && npm run build && npm run lint` -- expected: all pass.
