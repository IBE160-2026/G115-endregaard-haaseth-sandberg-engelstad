---
title: 'Story 3.6: Free text without a server'
type: 'feature'
created: '2026-12-06'
status: 'done'
baseline_commit: 'fd02eb3f56a03b1e1841df9861e2efeece18e452'
route: 'dispatch'
review_loop_iteration: 1
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The adviser window (3.3) has chips with prepared answers (3.5), but the student cannot type a question. `src/ai` already finds the nearest prepared answer and guards figures, but nothing in the UI uses it, off-topic questions are not steered back, and nothing proves `src/ai` cannot change the playthrough.

**Approach:** A free-text field and "Send" in the adviser window. A question is answered at once, with no network call, by the nearest prepared answer for the current step, captioned "Forberedt svar". A question that matches no prepared answer gets the off-topic steer back to the current step and its chips. Wiring the server (`createAdviser`, status route, model replies, "Rådgiver skriver …") stays in story 3.9.

## Boundaries & Constraints

**Always:**
- **Input:** a labelled text field and a "Send" button under the chips; always enabled (also after approval, like the chips); Enter in the field sends; an empty or whitespace-only question does nothing; at most `CLIENT_LIMITS` characters (500), longer input is cut, not refused. After sending, the field is cleared and keeps focus.
- **Answer:** the question is posted as a *Du spurte* message and the answer as a *Svar* in the same update, using the same prepared-answer path as `createAdviser`'s offline answer (`nearestPrepared` → render with `factsFor(state, step)` → `guard`; falls back to the step's answers, then `NO_PREPARED_ANSWER`). Export that path from `ai/ask.ts` and reuse it, do not copy it. Every *Svar* from free text shows the caption "Forberedt svar" and ends "Grunnlag: …". No error text ever shows.
- **Off-topic** (amended by Hedda, 2026-12-06, after review): common question and filler words (a short fixed list: hva, hvor, hvordan, hvorfor, hvem, når, hvilke, jeg, du, det, som, for, skal, kan, med, ikke, …) do not count; a question whose remaining words (over 2 letters) match no prepared question or keyword gets the steer from EXPERIENCE.md, worded for the current step ("Det kan jeg ikke svare på her. I dette steget handler det om … – vil du vite …?"), pointing to the chips already shown.
- **Header:** the window header shows the caption "Forberedte svar" (no key yet).
- **No network:** sending a question calls no `fetch`.
- **Only UiState:** a question and its answer change only `UiState.messages`; the playthrough state (draft, log) is the same object before and after.
- **Scan:** a test fails if any file in `src/ai` imports `reduce`, `dispatch`, `Store` or `createStore` (by import specifier or named import), or mentions `dispatch(` / `setUi(` in code; `Array.prototype.reduce` (`facts.ts:128`) must not trip it.
- Text only in `src/content`; same voice as 3.3; messages appended, polite live region, focus never moved into the list.

**Never:**
- No `createAdviser`, status route, model call or typing indicator (3.9); no server or `api/` change.
- No new prepared answers or chips (3.5); no change to `guard` or to `nearestPrepared`'s matching (the stopword list applies only to the off-topic check).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| On-topic | Tidsplan, "hvor lang tid tar råbygget?" | *Du spurte* + *Svar* from the nearest prepared answer, caption "Forberedt svar", "Grunnlag: …" | N/A |
| Off-topic | Konsept, "hvem vant fotballkampen?" and "Hva er klokka?" | steer text naming Konsept; chips unchanged | N/A |
| Empty | "   " + Send | nothing posted | N/A |
| Long | 800 characters | cut to 500, answered | N/A |
| Enter | type + Enter | same as Send; field cleared, focus stays | N/A |
| No figure leak | any free-text answer | passes `guard` with `factsFor(state, step)` | falls back as `createAdviser` does |
| No network | any question | `fetch` not called | N/A |
| State untouched | any question | `store.get()` is the same object; log unchanged | N/A |

</frozen-after-approval>

## Code Map

- `ai/ask.ts:84` `createAdviser`; offline path `prepared(q, reason)` :101-123 (nearest → step-only → `NO_PREPARED_ANSWER`) -- export it as a pure function and call it from both `createAdviser` and the UI.
- `ai/prepared.ts:23` `nearestPrepared(question, step, answers)` -- word overlap; returns the step's first chip on no overlap, so off-topic needs its own check (export the overlap count or an `isOffTopic` helper beside it).
- `ai/facts.ts:160` `factsFor(state, step)`; `ai/guard.ts:24` `guard(texts[], facts)`; `ai/contract.ts:34-41` `CLIENT_LIMITS`.
- `content/adviser.ts` -- `PREPARED_CAPTION` :18, `NO_PREPARED_ANSWER` :30, `MESSAGE_LABEL.svar`, `QUESTION_PREFIX` :59, `BASIS` :70; add input label, placeholder, Send, header caption, off-topic steer per step.
- `ui/store.ts:16-24` `AdviserMessage` -- `svar {answerId, facts}` cannot carry the caption or the steer: add the fields or a kind (e.g. `svar` with `caption`, or `steer {step}`).
- `ui/adviserWindow.ts:29-37` shell (header, `role="log"` list, chips group) -- add the form; :70-83 message HTML (escape question text).
- `ui/app.ts` -- chip handler :623-634 is the pattern (question + svar via `setUi`, no dispatch, no fetch); `renderAdviser` :422-430; Enter handling :792-800 is for number fields only.
- `architecture.test.ts`, `test/scan.ts` (`codeOnly`, `specifiers`) -- base for the new scan.
- Existing: `ai/facts.test.ts:64-71` and `app.test.ts:2629` already run `guard` over every prepared answer (AC "all prepared answers pass").

## Tasks & Acceptance

**Execution:**
- [x] `ai/ask.ts`, `ai/prepared.ts` + tests -- export the offline answer path and an off-topic check.
- [x] `content/adviser.ts` + test -- input texts, header caption, steer per step.
- [x] `ui/store.ts`, `ui/adviserWindow.ts`, `ui/app.ts`, `styles.css` -- form, send handler, messages.
- [x] `ai/scan.test.ts` (new) -- no `dispatch`/`reduce`/store access in `src/ai`.
- [x] `ui/app.test.ts` -- one flow per I/O row.
- [x] `implementering/sprint-status.yaml` -- 3.4 → `done` (PR #59 merged).

**Acceptance Criteria:**
- Given no server and no key, when a question is sent, then a prepared answer captioned "Forberedt svar" shows and no error appears.
- Given `npm test`, `npm run build`, `npm run lint`, then all pass.

## Implementation Notes

- Built on `feat/3-6-free-text` from `main` (`fd02eb3`).
- `ai/ask.ts`: the offline path is the exported pure `preparedAnswer(q, answers, reason)`, used by `createAdviser` and the UI. It now also runs `guard([text, basis], facts)` on the rendered answer, so `createAdviser`'s offline fallback skips a figure-leaking answer (it did not before). Answers without a `basis` (an old `api/` test) are guarded on the text only.
- `ai/prepared.ts`: `isOffTopic` with a fixed list of question and filler words (amended rule); `nearestPrepared` unchanged. In the UI a free-text answer is shown only when it shares a word (fillers excluded) with the question; otherwise the steer.
- `content/prepared.ts` (story 3.5 content): keywords `tid`, `råbygg`, `råbygget` added to `tidsplan-referanse`, so the frozen on-topic example "hvor lang tid tar råbygget?" stays answered after the amendment. No answer or chip added; flagged for Elisabeth in the PR.
- UI: `#adviser-question` with a hidden label, `maxlength` 500, "Send" (`data-action="ask"`); Enter sends (not during IME composition); field cleared, focus kept; works after approval. Header caption "Forberedte svar". New message kind `steer {step}`; `svar` may have `answerId: null` and `prepared: true`.
- `ai/scan.test.ts`: flags named or namespace imports and `export *` of `engine/playthrough`, the store or `ui/*`, and `dispatch(`/`setUi(` in code; `Array.prototype.reduce` passes.
- Sprint status: 3.4 → `done` (PR #59), 3.6 → `review`.
- Not done: the manual `npm run dev` check.
- Verified 2026-12-06: `npm test` 916 passed, 58 todo (51 files); `npm run build` and `npm run lint` clean.

## Spec Change Log

- 2026-12-06, review loop 1. **Trigger:** all three review layers found that the off-topic rule ("shares no word over 2 letters") almost never fires, because question words like "hva", "hvor", "hvordan" appear in many prepared questions ("Hva er klokka?" got an unrelated prepared answer). **Amended (frozen block, by Hedda):** the off-topic check ignores a short list of common question and filler words; `nearestPrepared` is unchanged; the I/O row adds "Hva er klokka?". **Avoids:** a steer that real off-topic questions never reach. **KEEP:** the rest of the implementation (input, Enter, 500-character cut, `preparedAnswer` shared with `createAdviser`, `steer` message kind, header caption, `ai/scan.test.ts`, the I/O flows); only the off-topic check and its tests change, so the code is patched, not reverted.

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | blind, edge, verification-gap | The off-topic rule almost never fires: "hva", "hvor", "hvordan" match many prepared questions | medium | intent_gap → resolved | Checked against `PREPARED`: "Hva er klokka?" got a prepared answer. Root cause in the frozen rule; Hedda chose a stopword list for the off-topic check (Spec Change Log); code patched, not reverted (KEEP). |
| 2 | blind, edge | A question matching only another step's answer that cannot render gets the step's first chip with zero overlap | low | patch | True via the step-only fallback; the free-text path shows the steer instead. |
| 3 | blind, edge | Namespace import or `export *` of `engine/playthrough` passes the AD-11 scan | low | patch | True: `importedNames` drops `* as x`. Both now flagged. |
| 4 | verification-gap, blind | The `answerId: null` answer is never rendered in a test | low | patch | True: dropping the branch would show a question without answer. Unit test added. |
| 5 | verification-gap, blind | `createAdviser`'s offline path now runs `guard`, tested only through `preparedAnswer` | low | patch | True; the figure-leak case now also goes through `createAdviser`. |
| 6 | blind, edge | Enter during IME composition sends | low | patch | True and a one-line check (`isComposing`). |
| 7 | edge | A bracket call `store['dispatch']()` passes the scan | low | reject | Contrived; `src/ai` has no store import, which the scan already blocks. |
| 8 | edge | Cutting at 500 UTF-16 units can split an emoji | low | reject | Rare; the question text is only echoed back to the student. |
| 9 | blind | Chip answers are captioned "Svar", free-text answers "Svar · Forberedt svar" | low | reject | The chip is the question the student picked; "Forberedt svar" marks a free-text answer that was not written for that wording (EXPERIENCE.md "No key"). |
| 10 | blind | Sprint status: 3.5 still `review` though merged | low | reject | Story 3.5 is Elisabeth's; not changed here. 3.6 syncs to `review` at presentation. |
| 11 | blind | The steer adds the step name and a chip hint to the frozen example | false | reject | The frozen text gives a template with "…"; naming the step and pointing to the chips fills it (EXPERIENCE.md). |
| 12 | blind | The chip-question loop in `ask.test.ts` checks little | low | reject | Every chip is also asserted through the UI, with `guard`, in `app.test.ts` and `facts.test.ts`. |
| 13 | blind | Input padding not a token, no own focus style, Send after approval only via Enter | low | reject | The global focus ring covers inputs; the after-approval test exercises the same handler. |
| 14 | edge | `nearestPrepared` searches every step first, so another step's answer can come back | low | reject | Inherited from `createAdviser` (stories 3.5/3.7) and kept unchanged by the spec. |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test && npm run build && npm run lint` -- expected: all pass.

**Manual checks:**
- `npm run dev`: ask an on-topic and an off-topic question in two steps, press Enter and Send; check caption, steer text, focus and that no request appears in the network tab.
