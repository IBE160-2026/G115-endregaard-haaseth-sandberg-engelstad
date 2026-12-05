---
title: 'Story 1.11: Worked examples as tests'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '2fda0a9031164c5e26c14ed4beb41b7ec0d76e39'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The eleven worked examples in `simulation-rules.md` §4 are the group's hand-checked truth, but no test holds them, and nothing shows which of the 34 rules still lack a test.

**Approach:** Copy every example's inputs, injected draws and answers into fixtures in `src/engine/worked-examples.test.ts`. Run what the engine can already do (example (i), R15), and mark the rest `it.todo`, titled by rule id, for stories 1.12, 1.13 and Epics 2–5 to enable. Add a coverage test that reads the rules and fails for any R id with no real test, except ids on a `pending` list that only shrinks.

## Boundaries & Constraints

**Always:**
- Fixtures keep the document's numbers visible: money is written as the document's MNOK string and converted to whole NOK by a helper (`mnok('168.154')` → 168_154_000, string-parsed so floats never touch it); weeks are whole weeks and converted to tenths where the engine uses tenths. Each fixture names its example and the rule ids it checks.
- Every heading `### Example (x)` in §4 has a fixture, and a test fails if one is added to the document without a fixture (or a fixture has no heading).
- Example (i) runs now: `drawAll(115)` against its 17 values, and the slot groups against its table. Its R16/R17/R25/R33 results are `it.todo`.
- Every other checkable answer is an `it.todo` whose title starts with its rule id (e.g. `R24 example (c): overtime forecast 168.100, week 63`).
- Coverage: R ids are the `**R<n>.` rule headings in §3 (R1–R34 today). A rule counts as covered when some test title in `src/**/*.test.ts` or `api/**/*.test.js` starts with its id followed by a space or colon. `it.todo` does not count. The test fails for an uncovered id that is not in `pending`, for an id in `pending` that is now covered (so the list shrinks), and for an id in `pending` that is not a rule.
- Stories 1.9 and 1.10 are merged, so this branch also sets them to `done` in `sprint-status.yaml`.

**Never:**
- No rule functions (R1–R14 are story 1.12, R10–R14 and risks story 1.13).
- No change to `simulation-rules.md`. A number that looks wrong in the document is logged in `deferred-work.md`, never "fixed" in a fixture (the 1.5 note on example (k)'s closeness table stays as written).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Money helper | `mnok('168.154')`, `mnok('-7.646')`, `mnok('0.0875')` | 168_154_000, −7_646_000, 87_500 | throws on more than 4 decimals or a non-number |
| New example in doc | a heading `### Example (l)` with no fixture | fixture test fails naming (l) | test fails |
| New rule in doc | `**R35.` with no test and not pending | coverage test fails naming R35 | test fails |
| Stale pending | R15 covered but still in `pending` | coverage test fails naming R15 | test fails |

</frozen-after-approval>

## Code Map

- `FraTomtTilTak/planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md` §4 (line ~519–876) -- the eleven examples (a)–(k); §3 rule headings `**R<n>.`. Read only.
- `FraTomtTilTak/app/src/engine/draws.ts` -- `drawAll`, `slots`, `SLOTS` (story 1.10), used by example (i).
- `FraTomtTilTak/app/src/engine/data/params.test.ts` -- pattern for reading the rules with `?raw` and a `section()` helper with heading guards.
- `FraTomtTilTak/app/src/architecture.test.ts` -- pattern for globbing test files with `?raw`.
- `FraTomtTilTak/app/src/engine/units.ts` -- not used for `mnok`, which parses a string exactly.
- `FraTomtTilTak/implementering/deferred-work.md` -- 1.5 notes that R20, R22, R23 are worked in (c)/(d) but not named; name them in the fixtures' rule lists.

## Tasks & Acceptance

**Execution:**
- [x] `FraTomtTilTak/app/src/engine/worked-examples.test.ts` -- helpers (`mnok`, `weeks`), fixtures (a)–(k), the heading-match test, example (i) tests, and `it.todo` per checkable answer.
- [x] `FraTomtTilTak/app/src/engine/rule-coverage.test.ts` -- R ids from §3, test titles from all test files, the `pending` list, and the three failure checks, each also tested on planted input.
- [x] `FraTomtTilTak/G115_Changelog.md`, `FraTomtTilTak/implementering/sprint-status.yaml` -- changelog entry; 1-9 and 1-10 `done`, 1-11 `review`.

**Acceptance Criteria:**
- Given the rules today, when the tests run, then example (i) and the coverage test pass, every other example answer shows as a todo with its rule id, and `pending` lists exactly the uncovered rules.
- Given the whole app, when `npm test`, `npm run build` and `npm run lint` run, then all pass.

## Implementation Notes

- Implemented directly in the session. New: `src/engine/worked-examples.test.ts` (fixtures (a)–(k), 8 tests, 102 todos) and `src/engine/rule-coverage.test.ts` (6 tests).
- After review, covered today: R10 (the risk table) and R15 (draws). R1, R3, R5 and R11 went back on `pending`: their tests checked parameters and `floorDiv`, so those titles no longer start with a rule id. `pending` holds 32, grouped by the story or epic that builds them. Both failure paths were checked by mutation: dropping R2 from `pending` and adding R15 to it each turned the test red.
- Fixtures pick the checkable answers of each example, not every table cell; inputs that later stories need (estimates, actual durations, responses, reserve) are shared constants (`planC`, `actualC`). R20, R22 and R23, which the document works but does not name (1.5 note), are listed on (c) and (d).
- Convention for later stories: a test title starts with a rule id only when the test runs that rule. Fixture-driven tests need a literal title per rule (a template title is not seen by the coverage scan).

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | verification-gap, blind, edge | `.skip` (and `skipIf`) titles counted as coverage | medium | patch | Only `it`/`test` (plus `.only`, `.concurrent`, `.each`) count now; planted `it.skip`, `describe.skip`, `test.skipIf` cases are not covered |
| 2 | blind, verification-gap | A `describe('Rn …')` holding only todos covered a rule | medium | patch | `describe` titles no longer count; R10's tests now carry `R10` in their `it` titles |
| 3 | blind, edge, verification-gap | Comments and the checker's own planted strings counted as coverage | medium | patch | Comments are stripped before matching, and `rule-coverage.test.ts` is left out of the scan |
| 4 | verification-gap, blind | R1, R3, R5, R11 counted as covered by parameter and `floorDiv` tests | medium | patch | Back on `pending`; those titles no longer start with a rule id (the id moved into the text). Pending is 32 |
| 5 | blind | `pending` could grow without failing | low | patch | `PENDING_CEILING = 32` and a test that the list never exceeds it |
| 6 | blind | Fixture numbers never checked against the document | medium | patch | Every `mnok('…')` in a fixture must appear in its example's §4 text, and the injected draws too; a planted typo (168.010) turns it red. All current amounts pass |
| 7 | blind, edge | Example (i) R15 test passes with zero slots if the fixture's draws go missing | low | patch | Asserts the fixture exists with 17 draws |
| 8 | blind, edge | Draw-slot check let negative or fractional keys through | low | patch | Slot keys must be integers ≥ 0 |
| 9 | edge | Slot-group test did not pin starts and counts | low | patch | Pins `SLOTS` against example (i)'s table |
| 10 | edge | `wk(NaN)` or `wk(Infinity)` passed silently | low | patch | `wk` throws on a non-finite number |
| 11 | blind | Example (i) R16 answer in raw tenths, unlike the rest | low | patch | Written with `wk()` |
| 12 | blind | Choice tokens ('overtime', 'firmly', …) are not document wording | low | patch | File header says they are provisional, mapped by the story that builds the rule |
| 13 | blind | The api test glob was never confirmed to match | low | patch | Asserts at least one api test file |
| 14 | edge | Any curried call `f(x)('R5 …')` counted as an `.each` title | low | patch | The `.each` pattern is anchored to `it`/`test` |
| 15 | verification-gap | Fixture-driven todos turned into template titles (`${a.rule} …`) will not be seen | low | defer | The story that enables them must use a literal title or keep a literal one per rule; logged in `deferred-work.md` |
| 16 | edge | Tagged-template `.each` titles not matched | low | reject | Not used anywhere; a literal-title convention covers it |
| 17 | blind | Spec wording differs (helper `weeks` vs `wk`, R10–R14 overlap) | low | reject | Fix is a spec edit |
| 18 | blind | Changelog's "102 answers" count read as 103 | low | patch | Reworded |
## Verification

**Commands:**
- `npm test` (in `FraTomtTilTak/app`) -- expected: all pass; todos listed
- `npm run build` -- expected: success
- `npm run lint` -- expected: no findings (in an LF checkout until this machine is re-checked out after PR #23)
