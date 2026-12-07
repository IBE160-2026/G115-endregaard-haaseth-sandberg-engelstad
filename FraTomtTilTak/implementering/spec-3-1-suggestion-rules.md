---
title: 'Story 3.1: Suggestion rules'
type: 'feature'
created: '2026-12-01'
status: 'done'
baseline_commit: '9b74f04f8efd9308bb94ff6190a1231808ceb423'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Rådgiver must give one reasoned *Forslag* on each stage 1 step (FR-14, FR-9), but there is no adviser code yet: `src/engine/adviser/` does not exist. The R12 numbers exist in `risks.ts`/`targets.ts`, and R30's stage 1 closeness check (S42) is not built.

**Approach:** A pure `engine/adviser/suggest.ts` that, given a playthrough and a step, returns suggestion records `{ kind: 'suggestion', ruleId, subject, values }` with no text (AD-10), built from the existing R12 functions, plus an R30 `closeness` function that says whether two plans differ by less than S42 of the target cost and fall in the same week band.

## Decision (Hedda, 2026-12-01) — a proposal for the group

**Option A, the student's floors and the best system.** Reason (Hedda): the adviser then fits its advice to the student's own choice. It is built **in code only, as a proposal**: the existing rules stay as they are (Hedda, at approval), so `simulation-rules.md` and example (k) are not edited. The group confirms or changes the pair under epic 1 retro action A8; until then the code comment and the record mark it as a proposal.

- At the student's floor count, rank the four systems by their suggested plan (R12): best week band (R29) first, then lowest plan cost, then lower plan week, then R10's system order (cast, precast, steel, CLT). The first is the suggestion; closeness (R30) compares it with the second.
- At 8 floors (not allowed, R4) the suggestion is made at 7 floors, the highest allowed, and says so in its values.
- With today's parameters this gives, by floor count: 3 cast vs precast 2.228; 4 cast vs precast 1.928; 5 precast vs steel 2.534; 6 steel vs CLT 0.981; 7 steel vs CLT 0.981. **All are close**, so the Konsept *Forslag* says "both work" at every allowed height and never recommends one system firmly. The group should see this when it decides.
- Example (k)'s closeness rows stay and are tested as pairwise checks with `closeness` (they hold for the pairs they name). Under A, the 5- and 6-floor Konsept suggestions compare other pairs than (k) shows.
- The epics' AC "7 floors, steel and CLT → recommends one firmly" contradicts example (k) (0.981 → both work). The rules win (epic 1 context: current figures live in `simulation-rules.md`); the test follows example (k).
- **For the group to settle** (Hedda, at approval), each written to `deferred-work.md` and the PR description: (1) confirm or change option A (A8); (2) the conflicting AC in `epics.md` story 3.1; (3) S42 = 2 % is larger than the gap between the two best systems at every allowed height, so the Konsept adviser never recommends firmly.

## Boundaries & Constraints

**Always:**
- Steps and records: **Konsept** → one record with the suggested system, the runner-up, the floors used, the difference in NOK and `close` (Decision above); **Tidsplan** → one record per main part with the R6 reference duration, in R6 order (FR-9); **Risiko og reserve** → one record per known risk with the R12 response, in R10 order, then one reserve record (weeks, NOK). **Oppdrag** and **Legg frem** return `[]` (the meeting greeting and the *Vurdering* are story 3.3).
- Values are integers in the engine's units (NOK, weeks); ids are engine ids (`steel`, `reduce`, `E5`, `ground`). Same input, same output; the purity scan (AD-1) covers the new folder.
- Closeness: `close` when `|costA − costB| < S42 % × target cost` **and** `weekBand(a) === weekBand(b)` (R29); the record carries the difference in NOK. The S42 limit is computed exactly, never from the rounded 3.420.
- Tests start their titles with the rule id (`R12 …`, `R30 …`). R30 leaves `pending` in `rule-coverage.test.ts` (ceiling 19 → 18), and its debrief ranking stays an `it.todo` in `worked-examples.test.ts` for story 5.3.
- Code and comments in English.

**Never:**
- No Norwegian text, no `content` or `ui` changes, no command issued by adviser code, no `LogEntry.recommendation` change (stories 3.3, 3.4).
- No warning rules (R9, zero reserve, overpaying: story 3.2), no citations.
- No new parameter and no edit to `simulation-rules.md`, `epics.md` or other planning documents.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Close, same band | 4 floors: precast 219.300 (wk 65) vs steel 220.334 (wk 64) | `close: true`, difference 1.034 MNOK | N/A |
| Close, same band | 7 floors: steel 170.229 (wk 67) vs CLT 171.210 (wk 65) | `close: true`, 0.981 | N/A |
| Over threshold | 5 floors: precast 196.545 vs CLT 200.060 | `close: false`, 3.515 ≥ 3.420 | N/A |
| Bands differ | 6 floors: precast 179.530 (wk 68, slightly) vs steel 182.064 (wk 66, on) | `close: false`, 2.534 | N/A |
| Konsept | 7 floors, any system | suggests steel, runner-up CLT, 0.981, `close: true` | N/A |
| Konsept | 5 floors | suggests precast, runner-up steel, 2.534, `close: true` | N/A |
| Konsept | 8 floors | made at 7 floors: steel vs CLT | N/A |
| Tidsplan | 7 floors, steel | six records, durations as R6 for that concept | N/A |
| Risiko | 7 floors, steel | E4 accept, E5 reduce, E2 reduce, E3 accept; reserve 9 wk, 3.435 MNOK (example (a)) | N/A |
| Unknown step | a step id not in `STEP_ORDER` | — | throws (programmer error) |

</frozen-after-approval>

## Code Map

- `app/src/engine/risks.ts` -- reuse `knownRisks`, `suggestedResponse(s)`, `suggestedReserve`; R12 order already in `byR12`.
- `app/src/engine/targets.ts` -- reuse `suggestedPlan(concept)` (cost, week per concept), `targets()`, `weekBand`; `Plan`, `Targets`.
- `app/src/engine/concept.ts` -- `PARTS`, `referenceDurations`, `zoningBreaches` (8 floors is never suggested).
- `app/src/engine/playthrough.ts` -- `Playthrough`, `Step`, `STEP_ORDER`; read `state.draft.concept`. Do not change `LogEntry`.
- `app/src/engine/data/params.ts` -- `params.S42` (2 %).
- `app/src/engine/rule-coverage.test.ts` -- remove `'R30'`, `PENDING_CEILING` 18.
- `app/src/engine/worked-examples.test.ts` -- example (k) closeness answers (l. 579–590) become computed; add `'R30'` closeness to the computed set without marking the ranking built (l. 679 `built` lists whole rules — keep R30 out, compute only the closeness answers).
- `app/src/architecture.test.ts`, `engine/purity.test.ts` -- already treat `src/engine/**` as engine; check `engine/adviser` passes unchanged.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/adviser/closeness.ts` + test -- R30 stage 1 closeness of two plans against the targets -- I/O rows 1–4.
- [x] `app/src/engine/adviser/suggest.ts` + test -- `suggest(state, step)` records per step -- I/O rows 5–7, determinism (deep-equal on two runs, frozen output).
- [x] `app/src/engine/worked-examples.test.ts`, `rule-coverage.test.ts` -- example (k) closeness computed; R30 off pending.
- [x] `FraTomtTilTak/implementering/deferred-work.md` -- three new entries, one per point for the group to settle (Decision above); old entries untouched.

**Acceptance Criteria:**
- Given any stage 1 step, when `suggest` runs, then it returns records with `kind`, `ruleId`, `subject` and `values`, and no string outside ids.
- Given the same input, when it runs twice, then the output is identical.
- Given `npm test`, `npm run build`, `npm run lint` in `FraTomtTilTak/app`, then all pass.

## Implementation Notes

- Built on `feat/3-1-suggestion-rules` from `main` (`9b74f04`). Depends on 1.5 and 1.13, both merged.
- New: `engine/adviser/closeness.ts` and `suggest.ts` with tests. The Konsept record uses `ruleId 'R30'` (the others `'R12'`) and value keys `system`, `runnerUp`, `floors`, `requestedFloors`, `difference`, `close`. At 8 floors the suggestion steps down to the highest floor count with no zoning breach (7).
- Example (k)'s three closeness answers are computed; the ranking rows stay `it.todo` for story 5.3. R30 is off `pending` (ceiling 18).
- `epic-3-context.md` is new from this run (compiled by a subagent) and updated after review to say option A is built as a proposal.
- Verified 2026-12-01: `npm test` 423 passed, 58 todo (32 files); `npm run build` and `npm run lint` clean.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | verification-gap, blind | Example (k)'s `'precast'`/`'firmly'` tokens come from a test helper, not engine code | low | patch | True: `closeness` returns only `close` and `difference`. The tokens are wording for story 3.3; the helper comment now says they are the test's mapping. |
| 2 | blind | `epic-3-context.md` says closeness must wait for the group and gives a stale 4-floor example | low | patch | True (l. 30–31, 116). Updated to say option A is built as a proposal pending A8. |
| 3 | edge, blind | `suggest`'s `default` branch hides a new step | low | patch | True; explicit cases plus a `never` check. |
| 4 | edge, blind | Test title says "difference never negative" but only checks symmetry | low | patch | True; assertion added. |
| 5 | edge, blind | `allowedFloors` steps down on footprint breaches too and stops at 1, not `FLOORS.min` | low | reject | Unreachable: the reducer allows 3–8 floors, and at 3 floors the plot is 1,278 m² of 2,000 (no footprint breach). The fix adds guards for a state not shown reachable. |
| 6 | edge | `SYSTEM_ORDER` is a hand-copied list; an unknown system gets index −1 | low | reject | `System` is a closed type in `params.ts` with no runtime list to derive from; a new system is a type change that the tests would catch. |
| 7 | edge | Tidsplan/Risiko suggest for an 8-floor concept | low | reject | Unreachable in the flow: at 8 floors "Neste: Tidsplan" is disabled (epic 2 context). |
| 8 | edge | Suggestions still come after approval | low | reject | The caller decides when to ask (story 3.3); stage 1 is read-only after approval. |
| 9 | edge | `closeness` does not validate costs or the target | low | reject | Inputs are engine plans and `targets()`, whole NOK by construction; guards for undemonstrated states. |
| 10 | edge | Test helper names system a on an exact cost tie | low | reject | No tie exists in example (k); test-only. |
| 11 | blind | The Konsept record ignores the student's system | low | reject | Matches the decision: option A fits the advice to the student's floors. Whether to add the student's own system vs the best is a point for story 3.3. |
| 12 | blind | The Konsept record lacks plan costs, weeks and bands for "Grunnlag" | low | reject | The record follows the spec; story 3.3 can read `suggestedPlan` from the engine for the wording. Noted for 3.3. |
| 13 | blind | AD-10 test uses a hand-written id list | low | reject | A new id makes the test fail loudly, which is correct. |
| 14 | blind | Sprint status `in-progress` vs spec `in-review` | false | reject | Sprint status is synced to `review` when the story is presented. |
| 15 | blind | Risiko order: spec says R10 order but Code Map mentions `byR12` | false | reject | `knownRisks` returns R10's table order (E4, E5, E2, system risk); `byR12` orders responses, as the Code Map says. |
| 16 | blind | Story 3.7 still `backlog` in sprint status | low | reject | Pre-existing, already tracked as retro action A4; outside this story. |
| 17 | blind | The Verification section records no result | false | reject | The fix would edit the spec; results are recorded when the story is presented. |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test && npm run build && npm run lint` -- expected: all pass; `rule-coverage.test.ts` has R30 covered and 18 pending.
