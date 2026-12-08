---
title: 'Story 3.14: Rådgiver sees the whole plan'
type: 'feature'
created: '2026-12-08'
status: 'in-progress'
route: 'dispatch'
review_loop_iteration: 0
context: []
baseline_commit: 'b45addfc2a89012ba0323447dc510777d8bdd3d0'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The live adviser gets only the facts of the step the student is on (plus the targets, story 3.12), so it cannot connect the concept, the schedule and the risks, and a figure from another step fails the guard. In stage 2 it gets the run's figures but not the approved plan. Oskar chose (2026-12-08, decision 2a) that the model sees the whole plan.

**Approach:** The model and the guard get context facts: the topic's own facts first, then every other stage 1 step's, then the targets, each id once; in stage 2 the run's facts, then the approved plan. Prepared answers keep their own step's facts. The quality test (story 3.13) gains stage 2 questions, measured before the change (Oskar, 2026-12-08: «legg til stadium 2-spørsmål i 3.14»).

## Boundaries & Constraints

**Always:** the guard checks a model reply against exactly the facts sent; ids unique, at most `LIMITS.facts` (100); questions 1–28 of the test unchanged; the "before" report is made from this branch's eval against Production before any facts or prompt change.

**Never:** change the guard's number rule, prepared answers, chips, rule messages or the engine; calculations (story 3.15).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Stage 1 | question on Risiko | request facts: Risiko's, then Oppdrag, Konsept, Tidsplan, Legg frem, then targets; no duplicate id | N/A |
| Cross-step figure | model reply on Konsept names a Tidsplan duration | guard passes | N/A |
| Unknown figure | reply with a figure in no step | guard fails, prepared answer as today | N/A |
| Fallback | model unavailable on Konsept | prepared answer rendered from Konsept's own facts, same text as before | N/A |
| Stage 2 | question on "bygging" | run facts first, then the plan's steps, then targets | N/A |

</frozen-after-approval>

## Code Map

- `app/src/ai/facts.ts:207` `factsFor(state, topic, week)`, `stepFacts`, `targetFacts` -- add `contextFactsFor(state, topic, week)`; keep `factsFor` as is (prepared answers, chips).
- `app/src/ai/ask.ts` `Question`, `ask` (body at ~158, guard at ~185), `preparedAnswer` -- add optional `contextFacts`; POST and guard use `contextFacts ?? facts`; fallback uses `facts`.
- `app/src/ui/adviser.ts:73-84,117-128` -- `askModel` passes `contextFacts: contextFactsFor(store.get(), step, week)`.
- `app/api/_lib/prompt.js:11` -- the scenario line says the facts belong to the step; say they hold the whole plan, the student's step (or the run) first.
- `app/eval/run.js` `requestFor`, `shownText`; `eval/questions.js`; `eval/report.js` -- the eval sends what `createAdviser` sends (parity test in `run.test.js`).
- State for stage 2 questions: `planned()` in `src/ai/facts.test.ts:26` (suggested plan), then `approvePlan`, `startRun`, `decideEvent` on `pendingEvent(state)` with its first option; ask at that event's week.

## Tasks & Acceptance

**Execution (in this order):**
- [x] `app/eval/questions.js` -- rows 29–32, step `bygging`, kind `stage2`: forecast against the targets, reserve left, how to weigh an event that comes, one across plan and run.
- [x] `app/eval/run.js` + `adviser.eval.js` -- a run state (seed 115, medium, suggested plan, one event decided) for `bygging` rows, asked at that week.
- [x] `app/eval/report.js` + tests -- totals split into stage 1 and stage 2.
- [x] Before: `ADVISER_URL=https://g115-endregaard-haaseth-sandberg-en.vercel.app npm run eval:adviser`, commit the report.
- [x] `app/src/ai/facts.ts` + `facts.test.ts` -- `contextFactsFor`; tests for order, unique ids, ≤100 on every step and in stage 2, and the cross-step guard row.
- [x] `app/src/ai/ask.ts` + `ask.test.ts`, `app/src/ui/adviser.ts` + its test -- `contextFacts` for POST and guard; fallback on own facts.
- [x] `app/api/_lib/prompt.js` + `prompt.test.js` -- the scenario line.
- [x] `app/eval/run.js` -- `requestFor` sends `contextFactsFor`, parity test still passes.

**Acceptance Criteria:**
- Given the quality test, when it runs, then rows 29–32 are asked in a running build and the totals show stage 2 as its own group.
- Given any topic, when a live question is sent, then the request's facts are `contextFactsFor` for it.

## Verification

**Commands:**
- `npx vitest run`, `npx biome check --error-on-warnings .`, `npx tsc --noEmit -p .`, `npm run build` -- clean.

## Implementation Notes

- The "before" report is `implementering/adviser-eval/2026-12-08-1705.md`, run from commit `397e8a1` (the eval with rows 29–32, before any facts or prompt change) against Production: 31 of 32 answered, 0 guard discards, one 504 (25). Stage 2 rows are asked at week 12.
- `contextFactsFor` gives 59 facts on every stage 1 step and 66 in stage 2 for seed 115 (about 5–6 kB of JSON), under `LIMITS.facts`.
- The eval keeps the step's own facts on each row (`stepFacts`) so `shownText` renders the fallback as the app does; the judge gets the facts sent.
- The prompt's stage two line now says "Its own facts" so it does not contradict the whole-plan line.
- No "after" run was made: that needs a deploy of this branch.
