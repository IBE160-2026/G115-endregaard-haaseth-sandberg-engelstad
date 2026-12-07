---
title: 'Story 2.13: Floor calculation with a height premium'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: '53f55a0a86e31cedfd4954fffda745ab04f49f24'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A student asking Rådgiver "is one more floor worth it?" gets "I can't answer that here". The cost model also prices every floor the same, although each floor higher costs more to build (load-bearing, cranes, hoists, transport).

**Approach (Oskar, option B2, 2026-12-07):** add a height premium to R5. Then give Rådgiver a floor calculation in Konsept: one more floor saves plot, but costs more in building, fire class and frame time, so is it worth it? Floor area stays fixed (100 workplaces).

## Boundaries & Constraints

**Always:**
- **S44 height premium:** X = 2 % per floor, range 1–3 %, [ESTIMATE].
  - Floor k ≥ 3 costs (1 + X·(k−2)) × the base cost per m², so the average over n floors is P(n) = X·(n−1)(n−2)/(2n).
  - Calibrated to the reference plan's floors (R14, 7): `work = S12 × BTA × S13 × (1+P(n)) / (1+P(7))`. With X = 2 that is the factor 7(100n+(n−1)(n−2))/(730n).
  - Integer maths (AD-3), rounded once, to 1,000 NOK.
  - The fire class (S19) and lifts stay as they are, so nothing is counted twice.
- **Decision (Oskar, 2026-12-07): no market value or revenue.** The client orders 100 workplaces, so one more floor gives no more offices to sell. The gain is the same area on less plot. When asked about sale, rent or value, Rådgiver explains this and gives the cost calculation.
- **Sources (S44):** Currie & Brown in Building.co.uk 2006; RBA RDP 2020-04 Appendix C; SteelConstruction.info 2025; Picken & Ilozor, CME 2003.
- **Targets:** must stay 171 MNOK and week 67, and every 7-floor figure must stay unchanged.
- **The adviser's calculation is engine data:**
  - Facts come from `concept.ts`/`derive`.
  - The prepared answer has no literal figures and passes the guard.
  - The text is in Norwegian, first person, ends with "Grunnlag: …" and has no exclamation marks.
- **Konsept** keeps 3–5 chips.

**Never:**
- Variable floor area or revenue in the cost model.
- Changing the S11/S12 values.
- A system-specific premium.
- Citing these sources as projects in `references.ts`, which holds projects only.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Reference | 7 floors, steel | buildingCost and planCost unchanged; target 171 MNOK, week 67 | N/A |
| Lower | 3–6 floors, any system | work cost lower than today by the factor | N/A |
| One more floor | floors n < 7 | facts compare n → n+1: plot saved, building cost change, fire-class change, frame weeks × site overhead, net | N/A |
| At the limit | floors 7 or 8 | facts compare 6 → 7 ("the last floor"), and the answer names the height limit | N/A |
| Free text | "koster en etasje 1 million, lønner det seg?" | nearest prepared answer is the floor calculation, not off-topic | guard rejects → prepared answer |

</frozen-after-approval>

## Code Map

- `app/src/engine/data/params.ts`: params S1–S43 (`param(value, unit, source, flag)`). Add S44, and update the "S1–S43" comment.
- `app/src/engine/data/params.test.ts`: checks params against the table in `simulation-rules.md`.
- `app/src/engine/concept.ts`: `buildingCost` (R5) uses `work100 = S12 × BTA × S13`. Apply the factor here. `plotCost` and `referenceDurations` are reused for the facts.
- `app/src/engine/targets.ts`: the R14 reference plan (7 floors, steel). Reuse its floors constant; do not use a literal 7.
- `app/src/ai/facts.ts` `konsept()`: add the floor-calculation facts. `formatNokAsMnok`/`Fine` and the overhead from `derive(state).concept.siteOverheadPerWeek` are reused.
- `app/src/content/prepared.ts`: the PREPARED list has the Konsept entries `konsept-etasjer`, `konsept-system` and the term chips bya, clt and bra. Add `konsept-lonner` and keep 5 chips (see Design Notes).
- `app/src/content/prepared.test.ts`: the CHIPS list per step and the 3–5 check.
- `app/src/content/adviser.ts`: `BASIS` lines. Add one for the floor calculation.
- **Tests with 3–6-floor figures that change:** `engine/concept.test.ts`, `derive.test.ts`, `options.test.ts`, `replay.test.ts`, `run.test.ts`, `worked-examples.test.ts`, `suggest.test.ts`/`closeness.test.ts`, `ui/app.test.ts`. Recompute them from the engine; never hand-tune them.
- `planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md`: Revision 12, S44 row, R5, the R14 puzzle table, and the example (k) closeness table.
- `planlegging/epics.md`, `implementering/sprint-status.yaml`: story 2.13.

## Tasks & Acceptance

**Execution:**
- [x] `simulation-rules.md`: Revision 12; S44 row with sources; R5 formula and why.
- [x] `params.ts`: add S44.
- [x] `concept.ts`: add the premium in `buildingCost`, plus tests titled `R5 …`: the factor per n, 7 floors unchanged, and n = 1–2 at the floor-free base.
- [ ] Recompute the changed test figures and worked examples.
- [x] `simulation-rules.md`: update the R14 puzzle table and example (k) from the engine.
- [x] `ai/facts.ts` with tests: add the floor-calculation facts.
- [x] `content/prepared.ts`, `content/adviser.ts` and tests: the answer and the chip.
- [x] `epics.md` and `sprint-status.yaml`: add story 2.13 and set it `done`.

**Acceptance Criteria:**
- Given 7 floors and steel, when targets are derived, then they are 171 MNOK and week 67.
- Given 5 floors, when the student asks «Lønner det seg med én etasje til?», then the answer shows plot saved, the extra building cost (height premium and fire class), the time cost, the net figure and whether it is worth it, and ends with "Grunnlag: …".
- Given every prepared answer in every state the tests build, when the guard runs, then it passes.

## Design Notes

**Chip:** «Lønner det seg med én etasje til?» replaces the BRA term chip in Konsept.
- The BRA popover stays in the UI.
- Keep the BRA answer for free text if the structure allows it without a new flag. If not, drop it as a chip only.

**The answer covers:**
- The floor area is fixed (100 workplaces), so the gain is less plot.
- Asked about sale, rent or value: the client has ordered 100 workplaces, so one more floor is the same offices on less plot, not more to sell.
- Each floor up costs S44 more.

## Verification

**Commands:**
- `npx vitest run`: all pass.
- `npx biome check --error-on-warnings .`: clean.
- `npx tsc --noEmit`: clean.
- `npm run build`: OK.

## Implementation Notes

- Implemented directly in this session (no implementation subagent), in a worktree on `feat/2-13-floor-calculation-with-height-premium`, because another agent works in the main checkout.
- `heightFactor` is exported from `concept.ts` as an exact fraction; `buildingCost` multiplies through by its denominator and rounds once.
- New figures (engine): 3–6 floors 0.6–2.4 MNOK cheaper; option-A closeness 2.135 / 1.856 / 2.510 / 0.962 / 0.981; example (k) 0.999 / 3.455 / 2.522; example (b) 214.437 and 48.383.
- The BRA term stays answerable by free text through a new `chip: false` flag on `PreparedAnswer`, so Konsept keeps 5 chips.

## Review Triage Log

| # | Layer | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | blind | `app.test.ts` hunk will conflict with PR #87 (B3 split) | medium: #87 is open and moves that block to `app.konsept.test.ts` | handled at merge |
| 2 | blind | answer and fact label read as a flat 2 % per floor | medium: S44 is cumulative | patch (wording, label, unit) |
| 3 | blind/edge | `pays: 'nei'`, `longer: 'nei'` and net = 0 branches unreachable/wrong at 0 | low: unreachable with current params (net ≥ 11 MNOK, extraWeeks ≥ 1) | reject |
| 4 | blind/edge | closing sentence advises a floor the student cannot add at 7/8 floors | low: real wording defect | patch |
| 5 | blind/edge | BRA term removed, "Hva betyr BRA?" routes to %BYA | medium: real | patch (`chip: false`) |
| 6 | blind/edge | broad keywords may steal other Konsept questions | maybe-false: checked, they still route correctly | patch (regression test) |
| 7 | blind/edge | `heightFactor` has no direct test | low: real gap | patch (tests) |
| 8 | blind | old figures in deferred-work / retro | low | patch (note on the open 3.1 entry; retro is history) |
| 9 | blind | no `G115_Dilemmas.md` entry for revision 12 | low: process, not code | reject (Oskar may add) |
| 10 | blind | no story file | false: this spec is the story file | reject |
| 11 | blind | revision 12 omits lifts | low | patch |
| 12 | blind | "Grunnlag" ending and targets not tied to this story | false: `prepared.test.ts` basis check and `targets.test.ts` cover them | reject |
| 13 | edge | `most < 2`, non-integer S44, floors > 250 | false: S9 fixed, `params.test` forces integers, floors are 3–8 | reject |
| 14 | verification-gap | rendered verdict and figures not asserted | medium | patch (render tests) |
| 15 | verification-gap | free-text test filters to Konsept answers only | medium | patch (full `PREPARED`) |
