---
title: 'Story 1.9: Units, parameter file and references'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: 'fdc5021b5d38e220e6a5e731db4a82524c04741a'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The engine has no base yet. There is no shared rounding, the estimates S1–S43 and the risk table R10 live only in `simulation-rules.md`, and the projects the adviser may cite live only in the addendum. Stories 1.10–1.13 need all three as code.

**Approach:** Add `src/engine/units.ts` (integer rounding helpers), `src/engine/data/params.ts` (every S-value plus R10, each with its source and flag) and `src/engine/data/references.ts` (the six addendum §2 projects), with tests that check them against the documents.

## Boundaries & Constraints

**Always:**
- Integer units (AD-3): money in whole NOK, probability and shares in whole percent, durations in tenths of a week, hours in hundredths, area in whole m², height in whole m. Each param states its unit.
- `roundDiv(a, b)` rounds half away from zero, as a calculator does and as `src/content/format.ts` does (−8.5 → −9). `floorDiv(a, b)` is the mathematical floor. Both take integers and throw on `b = 0` or a non-integer argument (programmer error).
- Every S-id in the parameter table of `simulation-rules.md` §2.1 (S1–S43 today) is a key in `params`, with `value`, `unit`, `source` (the rules' Source column, shortened) and `flag`: `sourced`, `estimate`, `design` or `derived`.
- Derived values (S2, S7, S12) are stored as numbers and a test checks they equal their formula.
- R10 holds E4, E5, E2, E9, E3, E10 with p (E2 as 5 % per floor), part, delay, cost, which systems it applies to, and the R22 alternative (delay `halved` or `zero`, extra cost).
- `references.ts` holds exactly the six projects in addendum §2, each with name, place, the figures the addendum gives, whether a duration is reported or planned, source publisher and year from research [R2] §A and its appendix. A figure that is unknown there stays absent (HasleTre has no duration).
- The engine files import nothing outside `src/engine`.

**Never:**
- No rule functions, `Draws`, purity scan or worked-example tests (stories 1.10–1.11).
- No change to `simulation-rules.md`, the addendum or any planning document. A mismatch found there goes into `deferred-work.md`.
- No MNOK decimals in the engine; formatting stays in `src/content/format.ts`.
- No UI, and no edits to parked files.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Half up | `roundDiv(85, 10)` | 9 | N/A |
| Below half | `roundDiv(84, 10)` | 8 | N/A |
| Area | `roundDiv(54762, 100)` | 548 | N/A |
| Negative half | `roundDiv(-85, 10)` | −9 | N/A |
| Halved delay | `floorDiv(25, 10)` | 2 | N/A |
| Bad divisor | `roundDiv(1, 0)` or `roundDiv(1.5, 2)` | throws | programmer error |

</frozen-after-approval>

## Code Map

- `FraTomtTilTak/app/src/engine/` -- new; nothing exists yet. Layout per spine: `engine/units.ts`, `engine/data/{params,references}.ts`.
- `FraTomtTilTak/planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md` -- §0 units (line ~49), §2.1 parameter table (S1–S43, line ~108), R10 risk table (search `**R10.`). Source of truth; read, do not edit.
- `FraTomtTilTak/planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/addendum.md` §2 -- the six citable projects.
- `FraTomtTilTak/planlegging/research/research-referanseprosjekter-2026-10-31/research.md` §A1 and source appendix -- publisher and year per project ([9] Byggeindustrien 2025, [10] Byggeindustrien 2025, [1] TU 2018, [4] v2com 2023, [8] Veidekke 2025, [11] Norsk Byggedata 2025).
- `FraTomtTilTak/app/src/content/format.ts` -- `roundMnok` rounds half away from zero; match its behaviour, do not import it.
- `FraTomtTilTak/app/src/node.d.ts`, `src/lint.test.ts` -- pattern for tests that read files with `node:fs` and `?raw` imports.
- `FraTomtTilTak/app/vite.config.ts` -- tests run from `src/**/*.test.ts`; nothing to change.

## Tasks & Acceptance

**Execution:**
- [x] `FraTomtTilTak/app/src/engine/units.ts` -- `roundDiv`, `floorDiv` with a doc comment citing rules §0 and AD-3 -- one rounding place for every rule.
- [x] `FraTomtTilTak/app/src/engine/units.test.ts` -- the I/O matrix rows -- AC 1.
- [x] `FraTomtTilTak/app/src/engine/data/params.ts` -- `Param` type, `params` keyed S1–S43, `risks` (R10) -- one data file (AD-5).
- [x] `FraTomtTilTak/app/src/engine/data/params.test.ts` -- parse the S-ids from §2.1 of `simulation-rules.md` and require each in `params` (and no extra ones); every entry has a non-empty `source` and a valid `flag`; R10 has the six risks; derived values match their formulas -- AC 2.
- [x] `FraTomtTilTak/app/src/engine/data/references.ts` -- the six projects -- AD-5, adviser citations later.
- [x] `FraTomtTilTak/app/src/engine/data/references.test.ts` -- exactly the six names in addendum §2 (read from the file), each with a figure, source and year -- AC 3.
- [x] `FraTomtTilTak/G115_Changelog.md`, `FraTomtTilTak/implementering/sprint-status.yaml` -- changelog entry; 1-9 to `review` -- house conventions from stories 1.1–1.8.

**Acceptance Criteria:**
- Given `simulation-rules.md` gains a new S-id, when the tests run, then `params.test.ts` fails and names the missing id.
- Given the whole app, when `npm run lint`, `npm test` and `npm run build` run in `FraTomtTilTak/app`, then all pass.

## Implementation Notes

- Implemented directly in the session (no subagent). Files: `src/engine/units.ts`, `src/engine/data/{params,references}.ts` and a test beside each; changelog entry, two `deferred-work.md` entries, 1-9 → `review`.
- Units in `params.ts`: weeks in tenths (S20 = 120), hours in hundredths (S26 = 3_750), shares and factors in percent (S13 cast = 96). Composite rows are objects (S13, S19, S23 by system; S30, S32, S34, S43 by field). `fixed.workplaces` (rules §1.2) is added so the S2 formula has its input.
- S12 is checked as (S11 × S2 − S14 × 44) ÷ S2 rounded to whole thousands, as R5 explains. S31 is checked against S30 ÷ 4. Flags follow the rules: `[SOURCED] range, midpoint [ESTIMATE]` and mixed rows (S13, S19) are `estimate`.
- References: Elvebredden and Statens hus map to `steel` (steel + hollow-core); Youngs gate has no floors or system in the sources. Valle Wood cites TU 2018, which holds its size and overrun.
- Windows: `npm run lint` and `src/lint.test.ts` fail on this machine before and after the change (CRLF checkout, and backslashes in Biome paths). In an LF checkout lint is clean and only the two path-separator tests fail; CI on Linux passes both. Logged in `deferred-work.md`, not fixed here.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | verification-gap, blind | R10 values and S-values are only checked by id, not by value | medium | patch (R10) / defer (§2.1, references) | A dropped zero in E5's cost passed. Now each R10 row is parsed and compared; the mutation fails. §2.1 Value cells are prose; story 1.11 pins them |
| 2 | blind | S2 and S12 flagged `derived`, rules say [SOURCED] / [ESTIMATE] | low | patch | Flags now follow the rules' Flag column; formula tests kept for S2, S7, S12, S31 |
| 3 | blind | S13 mixed CLT [SOURCED] / others [ESTIMATE] as one `estimate` | low | reject | One flag per row; `estimate` is the conservative reading and the source text names the CLT source |
| 4 | blind | Valle Wood duration cites TU 2018, before completion | low | patch | Source is now NCC 2019 (completion); TU 2018 noted in a comment |
| 5 | blind | Elvebredden frame figure lacks its 1,400 m² floor size | low | defer | Scaling a citation is adviser work (research §D rule 3); no consumer yet |
| 6 | blind | `areaM2` mixes BRA and gross | low | defer | Same adviser-citation story; the doc comment states it |
| 7 | blind | Unexplained 44 in the S12 test | low | patch | Named `r5ConstructionWeeks` with R5 as its source |
| 8 | blind, edge | Unsafe integers accepted by `roundDiv`/`floorDiv` | low | patch | `Number.isSafeInteger`; test with 2^60 |
| 9 | edge | Float quotient can round up near 2^53, quotient off by one | low | patch | `floorNonNegative` corrects q; tests at MAX_SAFE_INTEGER ÷ 2 |
| 10 | edge, blind | Section parsers lack end-heading guards | low | patch | `section()` helper asserts both headings; references test asserts §3 |
| 11 | edge | S-row regex misses other spacing | low | patch | Rows are now split on `\|` and trimmed |
| 12 | edge | `fixed` not in the integer check | low | patch | Integer check covers `{ ...params, ...fixed }` |
| 13 | edge | Reference figures not checked as integers | low | patch | New test over area, floors, months, frame weeks, year |
| 14 | edge | Table separator written as `\| --- \|` would count as a project | low | reject | Unlikely; addendum uses `\|---`, and the fix adds parsing complexity |
| 15 | blind, edge, verification-gap | Test files import planning docs, against "engine imports nothing outside src/engine" | low | defer | Intended for tests; story 1.10's purity scan must skip `*.test.ts` |
| 16 | blind | `fixed` holds only workplaces though §1.2 is a section | false | reject | §1.2's only numeric input is workplaces; site is §2.2 and targets are derived by R14 |
## Verification

**Commands:**
- `npm run lint` (in `FraTomtTilTak/app`) -- expected: no findings
- `npm test` -- expected: all pass, including the three new test files
- `npm run build` -- expected: success
