---
title: 'Rådgiver has its own chips in the debrief (stage 3)'
type: 'feature'
created: '2026-12-11'
status: 'done'
baseline_commit: 'fee40a4f72442952c9aef2614ead633e13f8a921'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** In the debrief, Rådgiver still offers the building chips from stage 2 ("Hva betyr prognosen?", "Hva er reserven til?", "Hva gjør jeg når en hendelse kommer?"). The run is over by then, so they no longer fit (Oskar's issues.md, 2026-12-08).

**Approach:** Add a `'debrief'` adviser topic with three prepared answers, each filled from approved facts of the finished run. The adviser and the free-text matching use that topic when the stage is `debrief`. Questions:

1. «Hvorfor endte jeg der jeg endte?» — final cost and week against the targets, and the largest causes in the budget bridge (R26).
2. «Hva betydde mest?» — the decision with the largest impact (R30), in the debrief's own words.
3. «Hvor godt fulgte jeg rådene dine?» — how often the student followed Rådgiver, and how often that was right (R27).

## Boundaries & Constraints

**Always:** Answers follow the house rules of the other prepared answers: every figure comes from a fact (`factValue`), never a literal; a "Grunnlag: …" line; no rule id; Norwegian, "du", no exclamation marks. The facts come from the same engine results the debrief shows (`debriefView`), so chip and page always agree. The live model gets the same facts for the topic (`factsFor` / `contextFactsFor`).

**Never:** No change to the stage 1 or stage 2 chips or answers. No new engine calculation: only read what the debrief already computes.

## I/O & Edge-Case Matrix

| Scenario | Input | Expected |
|---|---|---|
| Debrief opens | stage `debrief` | Three chips, the questions above, in that order; none of the stage 2 chips |
| Over target | final cost above target | Answer 1 names final and target cost and the largest bridge causes, in MNOK |
| No events followed or none recommended | trust has no decisions | Answer 3 says so plainly instead of a percentage |
| Free text in the debrief | "hva betydde mest" | Matches answer 2 |
| Stage 2 | stage `run` | The stage 2 chips, as today |

</frozen-after-approval>

## Code Map

- `app/src/content/prepared.ts:20` -- `AdviserTopic = Step | 'bygging'`; add `'debrief'`. Lines 308-356: the stage 2 answers and `chipsFor`; add the three debrief answers after them, with `keywords`.
- `app/src/ai/facts.ts:212-260` -- `bygging(state, week)` and `factsFor`/`contextFactsFor`; add a `debrief(state)` case with the facts the three answers need.
- `app/src/ui/adviser.ts:60` -- `topic()` returns `'bygging'` outside plan; return `'debrief'` when the stage is debrief.
- `app/src/ui/app.ts:610` -- `adviser.showChips('bygging')` on every stage change; pass the stage's topic. `debriefView()` (line 550) holds what the debrief shows.
- `app/src/engine/debrief/` -- `bridge.ts`, `impact.ts`, `trust.ts`: read their results, do not change them. Wording to reuse: `content/debrief*.ts`.
- Tests: `content/prepared.test.ts` (house rules over every answer), `ai/facts.test.ts`, `ui/app.adviser.test.ts` (chips per stage).

## Tasks & Acceptance

**Execution:**
- [x] `content/prepared.ts` + test -- the `'debrief'` topic and three answers.
- [x] `ai/facts.ts` + test -- the debrief facts.
- [x] `ui/adviser.ts`, `ui/app.ts` + `ui/app.adviser.test.ts` -- chips and topic follow the stage.

**Acceptance Criteria:**
- Given the debrief, when Rådgiver's chips show, then they are the three debrief questions, and each answer's figures equal the figures on the debrief page.
- Given a playthrough, when it goes from stage 2 to stage 3, then the chips change from the stage 2 set to the debrief set.

## Implementation Notes

- One view for page and chips: `ai/facts.ts` exports `debriefOf(state)`, a per-state `WeakMap` cache over `deriveDebrief`. `ui/app.ts`'s `debriefView()` now reads it too (its own cache is gone), so the chip facts and the page come from the same computation. No engine change.
- Debrief facts: final cost/week and bands, the two bridge causes with the largest absolute change (ties keep R26 order) with the bridge's labels and signed values, the reserve budget and use, the first ranked impact row as `decisionName` + `impactWording`, the four trust counts and S25. Branch flags `impact.any`, `trust.any`, `trust.anyFollowed` are `ja`/`nei` facts, as `floorCalc.pays`, so templates hold no digits.
- Answer 3 gives counts ("Av 9 anbefalinger fulgte du 7. Jeg hadde rett i 7 av dem, ...") rather than a percentage, because the AI-tillit section shows counts only and the acceptance criterion asks for the page's figures. With no advice, or none followed, it says so in words.
- `adviserTopic(stage, step)` in `ui/adviser.ts` maps plan → step, run → `bygging`, debrief → `debrief`; `app.ts` passes it to `showChips` when the stage opens. `content/adviser.ts` got the steer text ("Evaluering") and three `BASIS` lines.
- Tests: `test/finish.ts` plays an approved playthrough to stage 3 in the engine. The stage 2 → 3 chip test and the page-equality check are in `ui/app.run.test.ts` (it holds the run helpers); `ui/app.adviser.test.ts` checks that a live question in stage 3 sends `step: 'debrief'` with `contextFactsFor(state, 'debrief')`.
- Not done: `api/_lib/prompt.js` does not yet describe a "debrief" step to the model; it still gets the facts and the step tag.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Evidence | Route |
|---|---|---|---|---|---|
| 1 | inline (main session) | New debrief keywords can make a stage 1/2 free-text question land on a debrief answer | false | `preparedAnswer` (ai/ask.ts:143-154) re-matches within the current step when the nearest answer lacks its facts | reject |
| 2 | inline (main session) | The server may reject step "debrief" | false | `api/_lib/contract.js:77` accepts any step string | reject |
| 3 | inline (main session) | Answer 3 gives counts, not a percentage | low | the AI-tillit section shows counts, and the AC requires the page figures; the matrix row is about the "none" case | reject |
| 4 | inline (main session) | `api/_lib/prompt.js` does not describe the debrief step to the live model | low | the model gets the facts; describing stage 3 is a small follow-up | defer |

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npx tsc --noEmit` (in `FraTomtTilTak/app`) -- all pass
