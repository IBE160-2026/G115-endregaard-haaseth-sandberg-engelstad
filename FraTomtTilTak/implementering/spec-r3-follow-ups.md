---
title: 'R3 follow-ups: adviser answers, plan so far, walk button (F13–F15)'
type: 'bugfix'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'a2661004052b7c79ef9a0c938faf28dd0753c2b6'
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Manual test round 3 (Trond, 2026-12-14, local build without an API key) left three follow-ups. F13: Rådgiver could not say which load-bearing system is cheapest, or which risks to accept or reduce. F14: on Risiko og reserve the student cannot see what the budget becomes while choosing. F15: the «Gå rundt på byggeplassen» button was gone at the events in stage 2.

**Approach:** Give the prepared answers the two missing comparisons, built from engine facts. Show the plan so far in a strip that stays in view on Risiko og reserve. On the low quality step, show the walk button disabled with the reason. Let the live model answer general building questions from well-established knowledge.

**Decisions (Trond, 2026-12-14):** F15: walking stays off on the low step, but the button shows disabled with a line that says why. F13: besides the prepared answers, the live model may answer general building questions beyond the game's facts; FR-17 in the PRD is changed to say so, and a new adviser evaluation run follows.

## Boundaries & Constraints

**Always:** every figure in an answer comes from a fact built by the engine (AD-11, AD-16); a prepared answer teaches and leaves the choice to the student (story 3.11); the engine stays pure and the plan rules R8 and R11–R12 are unchanged; text is Norwegian bokmål; new UI meets WCAG 2.2 AA and is not announced on every input.

**Never:** change `derive().plan`, the top bar's dash, or `canApprove`; add chips (Konsept keeps 5); let the adviser change the plan; edit `02. Arkiv/`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Cheapest system | Konsept, no key, «hva er billigst» | Prepared answer naming the cheapest system and the fastest frame at the current floors, with each system's cost and frame weeks | N/A |
| Cheapest, tie | Two systems share the lowest cost | Both are named | N/A |
| Which responses | Risiko, no key, «hva bør jeg akseptere eller redusere» | Prepared answer naming, per known risk, the response with the lowest expected cost, its cost now and its expected cost against accepting | N/A |
| Plan so far, nothing chosen | Risiko, estimates complete, no response, empty reserve | Strip shows the base cost and finish week against the targets, marked as without reserve | N/A |
| Plan so far, choices made | A response or a reserve field changes | Strip updates at once and stays in view while the form scrolls | N/A |
| Plan so far, estimates missing | An estimate is empty | Strip shows the dash | N/A |
| Walk, low step | Stage 2, site open, quality low | Both walk buttons show disabled (`aria-disabled`), with a visible line that walking is off because the machine draws the 3D view too slowly; a click does nothing | N/A |
| Walk, site closed | Stage 1, the permit phase, stage 3 | No walk button, as before | N/A |
| General building question | Live model, «hvorfor trenger stål brannsikring» | The prompt lets the model answer from well-established building knowledge, say that it is general knowledge, and tie it to the step | Unsure: it says so |

</frozen-after-approval>

## Code Map

- `app/src/ai/facts.ts` -- `konsept()` has `cost.<system>` and `frame.<system>`; `risiko()` has totals only. Add the facts here.
- `app/src/content/prepared.ts` -- `PREPARED`; `chip: false` keeps an answer off the chips. Model: `konsept-system`.
- `app/src/content/adviser.ts` -- `BASIS` lines.
- `app/src/engine/risks.ts` -- `knownRisks`, `responseOutcomes`, `suggestedResponse` (R12). Reuse; do not change.
- `app/src/engine/derive.ts` -- `computeDerived`; `plan` stays null until complete. Add `planSoFar` beside it.
- `app/src/ui/surfaces/risk.ts`, `app/src/content/risk.ts` -- the form (mounted once) and its text.
- `app/src/ui/app.ts` -- `renderRisk(form)` (about line 466) rewrites the outputs on each change.
- `app/src/styles.css` -- `.form-column` is the scroller.
- `app/src/ui/scene/sceneState.ts:267` -- `walkable(state, siteMotion)`; `view3d.ts:287` `canWalk`, `:650` ends the walk on low, `:847`.
- `app/src/ui/scene/card.ts:217` -- hides the buttons when `canWalk()` is false. Reproduced 2026-12-14: with `?kvalitet=lav` both buttons are hidden at the first event; with `middels` they show at 1920×1080, 1536×730, 1280×600 and 1536×420.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/ai/facts.ts` -- add `cheapest` and `fastest` (system names; ties joined) to `konsept()`, and per known risk `risk.<id>.name`, `.suggested`, `.suggestedNow`, `.suggestedExpected`, `.acceptExpected` to `risiko()` -- the answers and the live model get the comparison as facts.
- [x] `app/src/content/prepared.ts`, `app/src/content/adviser.ts` -- add `konsept-billigst` and `risiko-tiltak` (`chip: false`), with keywords and a basis line -- F13.
- [x] `app/src/engine/derive.ts` -- add `planSoFar: { cost, week, reserveSet } | null`: null while an estimate is missing; a missing response counts as accept, an empty reserve field as 0 -- F14.
- [x] `app/src/content/risk.ts`, `app/src/ui/surfaces/risk.ts`, `app/src/ui/app.ts`, `app/src/styles.css` -- a strip in the form, sticky at the bottom of the form column, with plan so far against the targets; rewritten only when its text changes -- F14.
- [x] `app/src/ui/scene/sceneState.ts`, `view3d.ts`, `card.ts`, `app/src/content/scene.ts`, `app/src/styles.css` -- the view also reports that walking is off only because of the low step; the card then shows both buttons disabled with the reason -- F15.
- [x] `app/api/_lib/prompt.js` (+ test), `planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/prd.md` -- the prompt allows general building knowledge beyond the facts; FR-17 gets a revision note and a consequence for it -- F13.
- [x] Tests beside each file (`facts.test.ts`, `prepared.test.ts`, `derive.test.ts`, `app.risiko.test.ts`, `sceneState.test.ts` or `card.test.ts`) -- cover the matrix.
- [x] `app/docs/manual-test-plan.md`, `G115_Changelog.md` -- note what handles F13–F15 (the R3 rows arrive with branch `docs/manuell-test-r3`).

**Acceptance Criteria:**
- Given no API key, when the student asks either question from R3, then the reply is a prepared answer with a «Grunnlag» line, not the steer.
- Given the Risiko step scrolled to the reserve fields, when a response changes, then the plan so far is visible without scrolling and has changed.
- Given the 3D card on the low step in stage 2 with the site open, then both walk buttons are visible, disabled, and explained.
- Given the existing suites, when they run, then they pass.

## Implementation Notes

- F13 facts: one prose fact per known risk, id `advice.<riskId>` (`ADVICE_FACT_PREFIX`), instead of the five ids per risk the task named. One fact keeps the request under the fact limit and lets the prepared answer list them. Konsept gets `cheapest` and `fastest`.
- The six new facts take the whole plan in stage 3 to 104 facts, so the server limit `LIMITS.facts` went from 100 to 120. `api/_lib/contract.test.js` passes a real stage 3 fact list through `parseRequest`.
- F14: `derive().planSoFar` holds `reserveFields` (0, 1 or 2) and `unanswered`, not the boolean the task named, so the strip can say that the reserve is partly filled in and that risks without a response count as accepted. The strip uses the top bar's «plan / mål» form.
- F15: `walkBlockedByQuality` in `sceneState.ts`, `walkBlocked()` on the view, and the card shows both buttons `aria-disabled` with the line `WALK.blocked`. `e2e/walk.spec.ts` checks it on the real view at `?kvalitet=lav`.
- Reproduced before the fix (Chromium, software WebGL): with `?kvalitet=lav` both buttons were hidden at the first event; with `middels` they showed at every window size tried. So the cause in round 3 was most likely the automatic drop to the low step (below 32 frames a second). Not confirmed on Trond's machine.
- Verification: `npm test` 1992 passed; `npm run lint`, `npm run build`, `npm run check:bundle` clean; `npx playwright test --project=desktop` 19 passed. Not run: `npm run eval:adviser` (needs the key on Production).
- Subagents: the user approved the three review subagents; the implementation was done in the main session.

## Spec Change Log

## Review Triage Log

Review pass 1 (2026-12-14): Blind Hunter, Edge Case Hunter, Verification Gap. No intent_gap or bad_spec; the rest were patched or deferred.

| # | Finding | Verdict | Evidence | Route |
|---|---------|---------|----------|-------|
| 1 | Keywords «bør», «lønner», «pris» re-route reserve questions and pass off-topic ones (all three layers) | high | «Bør jeg ha en reserve?» went to `risiko-tiltak`; «Bør jeg spise pizza?» was answered | patch: keywords narrowed, questions reworded, routing and off-topic tests added |
| 2 | `konsept-billigst` took «Hvilket bæresystem …» questions | medium | its question shared «bæresystem» and «hvilket» | patch: question is «Hva er billigst?»; test added |
| 3 | The advice fact presents a tie as a saving («1,28 MNOK, mot 1,28 MNOK») | high | R12 picks reduce on shorter expected delay when the cost ties | patch: a tie is worded as a tie with the shorter delay; label «Foreslått tiltak»; tests |
| 4 | `adviceFact` re-implements `suggestedResponse` and assumes accept is first | low | positional lookup | patch: uses `suggestedResponse` and finds accept by name |
| 5 | «dyrest» as a keyword for an answer that never names the dearest | low | keyword list | patch: removed |
| 6 | The comparison answers only work on their own step («hva er billigst» on Risiko) | medium | nearest was `konsept-billigst`, which cannot render there | patch: «billigst» also matches `risiko-tiltak`; test |
| 7 | The strip looks final with the reserve set and risks unanswered | medium | note tracked the reserve only | patch: `unanswered` in the note; test |
| 8 | One reserve field filled, note says the reserve is not filled in | low | boolean `reserveSet` | patch: «reserven er delvis fylt inn» |
| 9 | «av» reads as progress; equal figures flagged «over målet» | low | 171,04 against 171,0 | patch: «plan / mål» form; flagged only when the figures differ |
| 10 | The strip is rewritten on every input (innerHTML compare fails on no-break spaces) | medium | `formatNokAsMnok` emits U+00A0, serialised as `&nbsp;` | patch: `setHtml`; test that the node stays |
| 11 | Fixed `scroll-padding-bottom` can leave a focused field under a taller strip | low | strip wraps at narrow columns | patch: raised to the strip's tallest case; no measuring |
| 12 | `WALK.blocked` states a cause that is false under `?kvalitet=lav` | low | the URL can force the step | patch: the line names the quality step |
| 13 | Reason given three times (line, description, title); cleanup removed attributes wholesale | low | `title` duplicated the visible line | patch: `title` dropped |
| 14 | The prompt's «without figures» conflicts with «show the figures», and says nothing about `basis` | medium | read of `prompt.js` | patch: general part in words, facts allowed when tying to the step, `basis` wording; test |
| 15 | `walkBlocked` only tested against hand-built views | medium | deleting it from the view passed every test | patch: e2e case at `?kvalitet=lav` |
| 16 | The fact limit 120 only checked against copies of the number | medium | setting it back to 100 failed no test | patch: `contract.test.js` with a real fact list |
| 17 | Advice figures (now, against accepting) not asserted | medium | swapping the figures passed | patch: assertions added |
| 18 | Stale test title («twelve answers») | low | asserts 22 | patch |
| 19 | Test plan says the R3 rows are under "Test rounds"; they are on another branch | low | this branch has R1 and R2 only | patch: reworded |
| 20 | `namesOfLowest` with no rows | false | only called with the four systems; an empty list cannot occur | rejected |
| 21 | The spec's five fact ids per risk do not exist | false | a deviation in the task list, recorded in Implementation Notes; nothing reads those ids | rejected (edits the spec) |
| 22 | A general building question has no honest fallback without a key | medium | `preparedReply` steers or matches a keyword | defer: needs a decision on what the keyless adviser says |
| 23 | Adviser evaluation not re-run; no eval case for a general question | medium | needs the key on Production | defer |
| 24 | `G115_FinalPrompt.md` still says answers stay within the approved facts | low | pre-existing text, old model name too | defer |
| 25 | 32 KB body limit against a full history of two-byte letters | maybe-false | pre-existing limits; six facts add about 1 KB | defer: measure the largest real request |
| 26 | Changelog entry names no PR | low | the PR does not exist yet | patch after the PR is opened |
| 27 | `aria-pressed="false"` stays on the disabled toggle | low | harmless: it is not pressed | rejected |
| 28 | `names` in `facts.ts` copies `list` in `content/prepared.ts` | low | `list` is not exported; three lines | rejected |

## Design Notes

The figure check (`src/ai/guard.ts`) is not changed: a general answer may still hold no figure outside the facts, so the model explains general knowledge in words. Lifting the check would let any invented number through, which FR-17 exists to stop. This is the agent's choice within Trond's decision; it is stated in the PRD text.

The adviser evaluation (`npm run eval:adviser`) needs the key on Production and is not run here.

## Verification

**Commands:**
- `npm test` (in `FraTomtTilTak/app`) -- expected: all pass
- `npm run lint` and `npm run build` -- expected: clean
- `npm run check:bundle` -- expected: pass
- `npx playwright test e2e/walk.spec.ts e2e/stage2.spec.ts --project=desktop` -- expected: pass

**Manual checks (if no CLI):**
- Screenshots of the Risiko step scrolled down at 1536×730 and 1280×600: the strip is in view and covers no control.
