---
title: 'Story 3.5: Suggested questions and prepared answers'
type: 'feature'
created: '2026-12-06'
status: 'done'
baseline_commit: 'ba48a172251126e6723eb607e6514a74250afa94'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Rådgiver can suggest and warn (3.3) but cannot answer. The window has no chips, and `ai/prepared.ts` (`nearestPrepared`) has no prepared answers to choose from. The game should always answer the typical questions, without a key or a network (FR-16, NFR-1).

**Approach:** Add 3–5 chips per stage 1 step under the message list. Each chip maps to one prepared answer in `src/content`, a template filled from approved facts built from the engine. Pressing a chip appends the question and a *Svar* that ends in "Grunnlag: …". Term chips answer with the term's popover text.

## Decision (Elisabeth, 2026-12-06)

- The spec is kept whole (about 1800 tokens), because chips, answers and facts are tested together. The chip list below is approved as written.

## Boundaries & Constraints

**Always:**
- Chips per step (the question text is the chip label; *term* = answer is `TERMS[id].explanation`):
  - **Oppdrag:** «Hva er målene?» · «Hva skal jeg gjøre i stage 1?» · term `mnok` («Hva betyr MNOK?»)
  - **Konsept:** «Hvorfor maks 7 etasjer?» · «Hva skiller bæresystemene?» · term `bya` · term `clt` · term `bra`
  - **Tidsplan:** «Hvor kommer referansevarighetene fra?» · «Når advarer du om et anslag?» · «Hva koster en uke ekstra?» · term `kritiskLinje`
  - **Risiko og reserve:** «Hvordan regnes forventet kostnad?» · «Hvor stor reserve foreslår du?» · term `reserve` · term `riggOgDrift`
  - **Legg frem:** «Hva betyr båndene?» · «Hvilke varsler er åpne?» · «Hva skjer når jeg godkjenner?»
- **Facts:** `factsFor(state, step)` in `src/ai/facts.ts` returns `Fact[]` (`ai/contract.ts`) with the figures each step's answers need, formatted by `content/format.ts` from `derive`, `suggest`, `warn`, `targets` and `params`. These are the "approved facts" that story 3.6 and story 3.9 send and guard.
- **Prepared answers:** they live in `src/content/prepared.ts` as data: `id`, `step`, `question`, `keywords` and `render(facts)`. Templates never contain a digit. Every figure comes from a fact by id, and a missing fact throws in tests. `ai/prepared.ts` uses this list unchanged.
- **Pressing a chip:**
  - The window appends a student line (the question) and then a *Svar* (label «Svar»). The Svar is the rendered answer plus a Grunnlag line (a reference or rule in plain words, never a rule id). The answer is not sent to `ai/ask` and needs no network.
  - Messages stay record data in `UiState` (AD-8): `{ kind: 'question', text }` and `{ kind: 'svar', answerId, facts }`. Facts are captured at press time, so an old answer never changes.
- **Chips region:**
  - It is written when the step opens and only then, never on input. It is a `<div role="group">` with an aria-label, placed after the message log.
  - Chips are 12 px buttons with `accent-strong` text and a 4 px radius (DESIGN.md). They follow the primary action in tab order.
  - Focus stays on the pressed chip, and the new messages are announced politely.
- Chips also work after approval. Questions never change the plan, and adviser code dispatches no command.

**Never:**
- No free-text input and no "Send" (3.6). No off-topic steering (3.6). No model call (3.9).
- No new engine rule or parameter. No edit to `terms.ts` text, `simulation-rules.md` or `epics.md`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Chips per step | each stage 1 step opens | 3–5 chips, the set listed above; a new set on step change | N/A |
| Chip, no network | Tidsplan, «Hvor kommer referansevarighetene fra?», `fetch` rejects | question + Svar with this concept's six reference weeks, ends «Grunnlag: …»; `fetch` never called | N/A |
| Term chip | Konsept, CLT chip | Svar text === `TERMS.clt.explanation` | N/A |
| Figures from facts | every answer × every step, 3 and 7 floors | `guard([text], facts)` is true; template source has no digit | N/A |
| Old answer stable | ask, then change floors, ask again | first Svar unchanged; second shows new figures | N/A |
| Input change | slider tick on Konsept | chips region not rewritten (same nodes) | N/A |
| After approval | Legg frem approved, «Hvilke varsler er åpne?» | answers with the open count; no command dispatched | N/A |

</frozen-after-approval>

## Code Map

- `app/src/ai/prepared.ts` -- `PreparedAnswer { id, step, question, keywords?, render(facts) }` and `nearestPrepared`. Content may not import from `ai` (`architecture.test.ts` arrows: content → content, engine). Move the answer *shape* into `content/prepared.ts` and have `ai/prepared.ts` import it, or keep it structural. `step` is a stage 1 `Step` id (`oppdrag|konsept|tidsplan|risiko|leggFrem`), not the old 'estimate'/'risk' used in the test fixtures.
- `app/src/ai/contract.ts` -- `Fact { id, label, value }` (value is a formatted string). `app/src/ai/guard.ts` -- `guard(texts, facts)`.
- `app/src/content/terms.ts` -- `TERMS`, `TermId`. The popover text is `TERMS[id].explanation` (`ui/terms.ts` renders it through `escapeHtml`).
- `app/src/content/adviser.ts` -- `MESSAGE_LABEL`, `AdviserText`, the `BASIS` lines and the formatters. Add the chip group label, «Svar», and the Grunnlag line per answer.
- `app/src/ui/store.ts` -- `AdviserMessage` union. Add `question` and `svar`.
- `app/src/ui/adviserWindow.ts` -- `adviserWindowHtml` (header + log) and `adviserMessageHtml` (switch on kind). Add the chips region after the log, and a `chipsHtml(step)`.
- `app/src/ui/app.ts` -- `renderAdviser` (~l. 405, append-only), `goTo` (~l. 447, where entry messages are posted on a step change), the action handlers (`onAction`, `data-action`). Add a `chip` action with `data-answer`. On step open, rewrite only the chips region.
- Figures to reuse: `derive(state)` (targets, concept, plan, bands, `concept.siteOverheadPerWeek`), `referenceDurations` (`engine/concept.ts`), `suggest(state, 'risiko')` (reserve), `warn(state)`, `knownRisks`/`responseOutcomes` (`engine/risks.ts`), `params.S25` (20 %), zoning limits from `zoningBreaches`/params, and R29 band limits in `engine/targets.ts`.
- `app/src/styles.css` -- `.adviser-*` (~l. 391). Add `.adviser-chips` and `.adviser-chip`.
- Tests: `ui/app.test.ts` "Rådgiver" blocks (DOM through `mountApp`), `ai/prepared.test.ts`, the new `content/prepared.test.ts` and `ai/facts.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/content/prepared.ts` + test -- the answers for every chip listed above (term chips included), templates without digits, and a Grunnlag per answer.
- [x] `app/src/ai/facts.ts` + test -- `factsFor(state, step)`; every answer renders with its step's facts, and `guard` passes at 3 and 7 floors.
- [x] `app/src/ai/prepared.ts` (+ test fixtures) -- use the content list and the shared shape.
- [x] `app/src/ui/store.ts`, `ui/adviserWindow.ts`, `ui/app.ts` -- the chips region, the `chip` action, and the `question`/`svar` messages.
- [x] `app/src/content/adviser.ts`, `app/src/styles.css` -- labels and chip styles.
- [x] `app/src/ui/app.test.ts` -- one DOM test per I/O row.

**Acceptance Criteria:**
- Given any Svar, then its last line starts «Grunnlag:» and it shows no rule id.
- Given `npm test`, `npm run build` and `npm run lint` in `FraTomtTilTak/app`, then all pass (lint locally may fail only on the known CRLF working copies).

## Implementation Notes

- Built on `feat/3-5-chips-and-prepared-answers` from main (`ba48a17`).
- The answer shape lives in `content/prepared.ts` (content may not import ai); `ai/prepared.ts` re-exports it and `PREPARED`. Each answer has `basis`. `factValue` throws on a missing fact.
- `ai/facts.ts` builds `Fact[]` per step; fact labels are Norwegian there (sent to the model in 3.6/3.9, never shown to the student). The `mnok` fact sits on Oppdrag so the MNOK term text (which has digits) passes guard.
- Term-chip questions chosen by the implementer: «Hva betyr %BYA?», «Hva er CLT?», «Hva betyr BRA?», «Hva er kritisk linje?», «Hva er en reserve?», «Hva er rigg og drift?».
- The «site office» test now checks that the window's only buttons are chips.
- After review: `ask()` renders a cross-step pick only when its facts are there, else the current step's nearest answer, else the fixed line; the student's question carries a hidden «Du spurte:»; the week target is picked by id; tests pin the plan-status wording, «1 åpent varsel» and the 7 in the max-floors chip.
- Not done: the manual `npm run dev` and screen-reader check.
- Verified 2026-12-06: `npm test` 844 passed, 58 todo (49 files); `npm run build`, `check:bundle` and `biome check src` clean.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | verification-gap | `ask()` fallback renders a cross-step answer with the current step's facts; `factValue` throws, so `ask` rejects | medium | patch | `nearestPrepared` picks across steps by design; tidsplan + «Hvor stor reserve?» → risiko-reserve needs `reserveWeeks`. Fallback to the current step's answers, with a test. |
| 2 | verification-gap | Plan-status wording in «Hva skjer når jeg godkjenner?» untested | low | patch | Reversing the ternary passes every test. |
| 3 | verification-gap | Singular «1 åpent varsel» untested | low | patch | Only 0 and >1 are tested. |
| 4 | blind, edge | Chip label «Hvorfor maks 7 etasjer?» hardcodes 7 | low | patch | Nothing ties it to the `maxFloors` fact; a test now does. |
| 5 | blind | The student's question has no accessible label | low | patch | Same polite log; only the Svar is labelled. Hidden «Du spurte:» from content. |
| 6 | blind | `targetFacts(state)[1]` picks the week target by index | low | patch | Reordering would pass a wrong fact silently. By id. |
| 7 | blind | `reserveShare` recomputes the engine's reserve share | low | defer | A second copy of `suggestedReserve`'s average; needs an engine export. In deferred-work. |
| 8 | blind, edge | `maxFloors`/`quietRange` loops have no upper bound; 1 floor never checked | low | reject | Unreachable with today's params (S4, S9 fixed and tested); the fix adds guards. |
| 9 | blind, edge | A Svar with an unknown `answerId` renders nothing | low | reject | The `chip` handler checks `preparedById` before posting; messages are not persisted. |
| 10 | blind | Two `escapeHtml` helpers; basis not escaped | low | reject | All text is from content today; model replies (3.9) own their escaping. |
| 11 | blind | Chip focus and active styles | maybe-false | reject | `.app-frame :focus-visible` applies; the manual check covers visibility. Would be low. |
| 12 | blind | Spec status vs sprint status; imports unsorted | false | reject | Sprint status syncs at presentation; `biome check src` is clean. |
| 13 | blind | System order in three places | low | reject | All read `SYSTEM_LABEL`'s insertion order or match it; no named divergence. |
| 14 | blind | No test for revisiting a step or tab order on every step | low | reject | Chips are written on every step open (one code path, tested per step); tab order follows DOM order. |
| 15 | blind | `nearestPrepared` takes `step: string` | low | reject | Story 3.6 owns the free-text call site and its types. |
| 16 | edge | Units composed in `ai/facts.ts`, not content | low | reject | Fact values go to guard and the model, never straight to the student. |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test && npm run build` -- expected: all pass. Run `npx biome check --error-on-warnings src` as well.

**Manual checks:**
- `npm run dev`, `?ramme`: press every chip on every step. The answers read naturally, the figures match the screen, and the screen reader announces the new messages without moving focus.
