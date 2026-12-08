---
title: 'Story 3.16: Rådgiver knows the game''s intent and terms'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_commit: '789981f70a791770a447827f7133a3aeea0923d7'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/b7-sm5-live-round-2026-12-07.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** In the SM-5 round (F-2), the model got no plain-language terms. It either declined to explain "reduser" against "overfør" (question 13), or it used general knowledge (questions 9 and 20). It also does not know what the game is meant to teach, so it cannot steer the student towards what matters in a step.

**Approach:**
- Every request carries the game's term explanations as facts. The explanations are the same text as story 2.10's popovers and term chips.
- The system prompt names the four learning goals (PRD §4.10) and the trade-off each step is about.
- The prompt also tells the model to explain a term with its "Begrep" fact.

**Decision (Oskar, 2026-12-08):** option B. Rådgiver also gets plain explanations of the four risk responses ("aksepter", "reduser", "overfør", "unngå") and of "milepæl", as facts only. They are written in `content/terms.ts` as `ADVISER_TERMS` and are not marked in the UI. This closes F-2.

## Boundaries & Constraints

**Always:**
- **New `src/ai/termFacts.ts`:** `termFacts(): Fact[]` returns one fact per entry in `TERMS` (`content/terms.ts`).
  - Each fact is `{ id: 'term.<id>', label: 'Begrep: <name>', value: <explanation> }`.
  - The 5 `ADVISER_TERMS` (ids `aksepter`, `reduser`, `overfor`, `unnga`, `milepael`) follow in the same form. Each is one or two sentences, uses "du", has no figures and no new jargon, and matches what the game does: in R11, reduce costs something now and halves the delay and the cost if the risk happens; transfer pays a premium now and moves the cost to others, but the delay still hits you; avoid costs more now and the risk cannot happen; accept costs nothing now, and you carry the full delay and cost if it happens.
  - `factsFor` appends them after the targets, on every step, including `bygging`.
  - All 8 terms go on every step, not only the ones a step's cards mark. A term such as MNOK or reserve shows on several steps, and 8 short facts stay far below the contract's limits (100 facts, 200 characters each).
- **`api/_lib/prompt.js`** gets one paragraph, "What the game teaches":
  - the four learning goals in plain words
  - per step, the trade-off it is about:
    - oppdrag: the order and its targets
    - konsept: floors and system against height, cost and time
    - tidsplan: realistic estimates, the critical line and site overhead per week
    - risiko: paying now to reduce, transfer or avoid, against the expected cost, and the reserve
    - leggFrem: approving with open warnings
    - bygging: delay against overtime or hiring, the overtime caps, the reserve, and weighing Rådgiver's own advice
- **One rule** in "How to answer": "When the student asks what a term means, explain it in the words of its 'Begrep' fact, and use only the term explanations in the facts."
- The eval (`eval/run.js`) keeps sending what the app sends. It calls `factsFor`, so it gets the terms with no change.

**Never:**
- no change to `TERMS` texts or to how terms are marked in the UI
- no change to `contextFactsFor`, `ask.ts` or `ui/adviser.ts` (story 3.14 owns them)
- no new figures: the term facts are text from `content/terms.ts`

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Term question | "Hva betyr rigg og drift?" on risiko | the facts include `Begrep: Rigg og drift` with the popover text | N/A |
| Every step | `factsFor(state, step)` for all 6 topics | 13 `term.*` facts (8 + 5), unique ids | N/A |
| Response question | "Hva er forskjellen på å redusere og overføre?" on risiko | `Begrep: Reduser` and `Begrep: Overfør` are in the facts | N/A |
| Contract | the largest step's facts | `parseRequest` accepts them (≤ 100 facts, each ≤ 200 characters) | N/A |
| Prepared answers | every `PREPARED` answer | renders and passes the guard as before | N/A |
| MNOK digits | the MNOK explanation holds "1 000 000" | the guard allows the model to quote it | N/A |

</frozen-after-approval>

## Code Map

- `src/content/terms.ts` -- `TERMS`, `TERM_IDS` (story 2.10). Add `ADVISER_TERMS` (facts only; `ui/terms.ts` keeps marking `TERMS` alone).
- `src/ai/facts.ts:225` `factsFor` -- append `...termFacts()`. This is one line, so the merge with 3.14's `contextFactsFor` (PR #120) stays small.
- `src/ai/contract.ts` `Fact`, `api/_lib/contract.js` `LIMITS`, `parseRequest` -- the limits the facts must keep.
- `api/_lib/prompt.js` `SYSTEM_PROMPT` -- the paragraph and the rule. `prompt.test.js` checks the pieces it contains.
- `src/ai/facts.test.ts` -- the existing guard and uniqueness tests cover the new facts.

## Tasks & Acceptance

**Execution:**
- [x] `src/ai/termFacts.ts` + `termFacts.test.ts`: one fact per term, the text identical to `TERMS`, within the contract limits
- [x] `src/ai/facts.ts` + `facts.test.ts`: append the term facts on every step; `parseRequest` accepts the largest step
- [x] `api/_lib/prompt.js` + `prompt.test.js`: the learning goals, the per-step trade-offs, the term rule
- [x] `implementering/sprint-status.yaml`: 3-16 `done` in the merging PR (B6); `b7-sm5-live-round-2026-12-07.md` F-2 marks the follow-up as done

**Acceptance Criteria:**
- Given a question about a term the step explains, when the model is asked, then the term explanation is among the facts it gets (the epics AC).
- Given the eval's question 13 ("reduser" vs "overfør"), when the quality test runs live, then the answer explains both without declining. It needs a key, so it is checked in the next live round.

## Verification

**Commands:**
- In `FraTomtTilTak/app`, run `npm test`, `npx tsc --noEmit -p .` and `npx biome check src api`. All should be clean.

## Implementation Notes

- Implemented and reviewed in this session without subagents (Oskar merges his own PRs on 2026-12-08). Claimed first as draft PR #124 (B5). The other sessions were told; the message to session "-cb" expired unread.
- **New `src/ai/termFacts.ts`:** 13 facts, the 8 popover terms and then the 5 `ADVISER_TERMS`. `factsFor` appends them after the targets (one line).
- **Merge with 3.14 (PR #120):** since 3.14 the model gets `contextFactsFor` (the whole plan), so the terms are appended there too, after the targets. Three of 3.14's order tests now expect the targets and then the terms at the end. Its worst-case test (at most 100 facts) still passes with the 13 term facts added.
- **Content:** the response texts follow R11 (`params.ts` `responses`):
  - reduce: the delay and the cost are about halved
  - transfer: the cost moves to others, but the delay still hits you
  - avoid: the risk cannot happen
  - accept: nothing now
- **Prompt:** a "What the game teaches" paragraph (the four goals, and each step's trade-off) and the "Begrep" rule. The prompt still holds no digit, which a test checks.
- **Contract:** `src` may not import `api` (`architecture.test.ts`), so `termFacts.test.ts` restates the server's 100 facts and 200 characters per fact, with a pointer to `LIMITS`.
- Verified:
  - `npm test` passes in full.
  - `tsc` is clean.
  - `biome check src` and the changed `api` files are clean. `npm run lint` on this Windows checkout also reports CRLF in `assets/icons` files this change does not touch; CI runs on LF.
- Not verified: the live answer to question 13. It needs a key, so it goes to the next live round (Elisabeth has the keys).

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | blind | 13 more facts on every request make each call longer and cost a little more. | low: about 13 short lines, far below the 32 kB body and the 100-fact limit. The model needs them on every step, since a term can come up anywhere. | rejected (low) |
| 2 | edge-case | The MNOK explanation holds "1 000 000", so the guard now lets the model write that figure on any step. | low: it is the game's own definition, and it was already sent with the MNOK chip's answer on Oppdrag. | rejected (low) |
| 3 | edge-case | The student could see the term facts as noise in the "Grunnlag" of an answer. | false: `ui/adviserWindow.ts:91` uses the facts only to render a prepared answer; the facts list is never shown. | rejected |
| 4 | verification-gap | Nothing shows that the model now explains "reduser" against "overfør" without declining (question 13). | maybe-false: it needs a live call with a key. Settle it in the next live round of `npm run eval:adviser`. | deferred (medium if true) |
