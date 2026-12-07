---
title: 'Story 3.11: Rådgiver teaches, in a larger window'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: 'b07a017003960c88cea97dd98c7c406c93bfd9a8'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/DESIGN.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** From Oskar's test on 2026-12-07:
- «vil også at rådgivervinduet er mye større. Det står nå i et hjørne i bunn, det må bli større og komme tydeligere frem på skjermen.»
- «rådgiveren svarer også for regelstyrt. Den er der for å lære bort, og gi kunnskap, ikke gi ferdige svar uten begrunnelse.»

**Approach:**
- The adviser window gets the whole width of the right column under the 3D card, a much taller message log and larger text.
- The prepared answers and the model's system prompt follow the teaching pattern of `konsept-lonner` (story 2.13):
  1. Name the principle and why it holds: a law or regulation, building practice or a reference project.
  2. Show the figures from the facts.
  3. Say what the student should weigh. Do not hand over a verdict without its reasons.

## Boundaries & Constraints

**Always:**
- The existing rules still hold:
  - Templates hold no digits; every figure comes from a fact.
  - The guard checks figures.
  - Every answer ends with «Grunnlag: …».
  - Each step has 3–5 chips.
  - Term chips answer with the popover text, word for word.
  - First person, calm, no exclamation marks or praise; results only in the three bands.
- Laws and standards are named in words, with no section numbers (no digits): «plan- og bygningsloven», «byggteknisk forskrift».
- A claim of law or practice must be true and general. If unsure, say «vanlig praksis» rather than inventing a source.
- The window stays non-closable, has the only shadow, and never covers figures or buttons. It works at 1280 × 720 on every surface that uses the main grid.
- DESIGN.md and EXPERIENCE.md describe the new placement. The token values in DESIGN.md front matter equal `styles.css` (`styles.test.ts`).

**Never:**
- No new figures, facts, rules or parameters.
- No reference-project reasons per duration: that is story 3.10.
- No changes to Forslag or Varsel texts, or to the chip lists.
- No changes to the small-screen notice (separate story).
- No minimise or close control.

</frozen-after-approval>

## Code Map

- `app/src/styles.css`
  - Lines 96–103: the `--adviser-width` and `--adviser-inset` tokens.
  - Lines 378–427: `.main-grid` areas (`"form view" "consequence adviser"`) and `.adviser-zone` (`justify-self: end`, 330 px wide).
  - Lines 457–466: `.adviser-messages` (`max-height: 320px`).
  - `.gantt-card` (around line 1229) shares `grid-area: view`.
- `app/src/ui/frame.ts:138-144`: the main grid's markup. No change is expected.
- `app/src/ui/scene/view3d.ts`: already has a ResizeObserver, so the smaller 3D card needs no code.
- `planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/DESIGN.md`
  - Front matter `spacing.adviser-width` and `adviser-inset`, `components.adviser-window`.
  - Layout item 4 (line ~338) and the line after it.
  - Do/Don't row (line ~393).
- `.../EXPERIENCE.md`: line 39 (adviser window, "bottom-right corner") and line 171 ("in the corner").
- `app/src/content/prepared.ts`: the 12 non-term answers. `konsept-lonner` is the model to follow.
  - Facts per step are built in `app/src/ai/facts.ts`.
  - Only existing fact ids may be used.
- `app/src/content/prepared.test.ts`: the digit ban, the basis format and the chip list. Tests that assert answer wording may need updating.
- `app/src/ai/prepared.test.ts`: free-text routing uses keywords, not answer text. It must stay green.
- `app/api/_lib/prompt.js`
  - `SYSTEM_PROMPT`, the "How to answer" section.
  - `prompt.test.js` asserts the rules and that the prompt has no digits.
- `planlegging/epics.md`: Story 3.10 is at line 1258. Add Story 3.11 after it.
- `implementering/sprint-status.yaml`: add `3-11-radgiver-teaches-in-a-larger-window`.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/styles.css` and DESIGN.md front matter
  - The adviser spans the full right column under the view, with no `justify-self: end`.
  - Rows give the adviser about half the height, with a minimum that keeps chips and input visible at 720 px.
  - The message log fills the window.
  - Messages use a larger body size, a new `adviser-body` 15 px type token.
  - Rename or retire `adviser-width` in both files.
- [x] DESIGN.md and EXPERIENCE.md prose: describe the new placement and why (Oskar, 2026-12-07).
- [x] `app/src/content/prepared.ts`: rewrite the 12 non-term answers in the teaching pattern, about 60–130 words each.
  - Keep ids, questions, keywords and basis, unless the basis must name a new kind of source in words.
- [x] `app/api/_lib/prompt.js`: in "How to answer", add the teaching rules.
  - Explain the principle and why.
  - Name a law, practice or reference project only when the facts or general building knowledge support it.
  - When asked what to choose, lay out the trade-off and leave the choice to the student.
  - Raise the word limit to about a hundred and fifty.
  - The prompt still has no digits.
- [x] Tests
  - `prepared.test.ts`: every non-term answer contains a reason marker («fordi» or «derfor») and ends its text with a reflection, a sentence naming what to weigh or a question.
  - `prompt.test.js`: asserts the teaching rules.
  - `styles.test.ts`: asserts the adviser zone has no `justify-self: end` and the log has no 320 px cap.
- [x] `planlegging/epics.md` and `implementering/sprint-status.yaml`: add the Story 3.11 entry and set it to `done` (B6).

**Acceptance Criteria:**
- Given any stage 1 step at 1280 × 720, when the frame renders, then the adviser fills the full width of the column under the 3D card. Its chips and input are visible without scrolling the page.
- Given any non-term chip, when it is answered with no key, then the answer gives a reason for its figures and ends with what the student should weigh, followed by the «Grunnlag: …» line.
- Given a model answer, when the server builds the prompt, then the system prompt asks for reasons and a trade-off, not a bare verdict, and every figure rule is unchanged.

## Implementation Notes

- Built in a separate git worktree on branch `feat/adviser-panel-and-teaching`, because another agent worked in the main checkout.
- Review patch: konsept-lonner (story 2.13 text) is 163–183 words, so its test ceiling is 190, not 150; trimming it would rewrite approved 2.13 wording.
- The frame now fits the window (`height` instead of `min-height`), and the form and consequence cards sit in a new `.form-column` wrapper in `ui/frame.ts` that scrolls by itself; without it the adviser was off screen at 1280 × 720 on every step. The 3D stage minimum dropped to 120 px and the no-WebGL drawing shrinks to fit.
- Orchestrator: the row split went from 3fr/2fr with a 300 px minimum to 1fr/1fr with 340 px, so the log shows more than about 100 px at 720 px high (Oskar asked for a much bigger window).

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Evidence / route |
|---|-------|---------|---------|------------------|
| 1 | blind | epics.md UX-DR2 and Story 3.3 AC still say a 330 px window bottom-right | low | Lines 118 and 1031 contradict DESIGN.md. Patch: mark them superseded by 3.11. |
| 2 | blind | sprint-status says done before review | false | B6 sets done in the same PR. The PR merges only after this review. |
| 3 | blind | Code Map says frame.ts is unchanged | false | Fixing it means editing this spec. The Implementation Notes record the wrapper. |
| 4 | blind | Spec holds a machine-local worktree path | false | Fixing it means editing this spec. The path is removed when the spec is finalised. |
| 5 | blind+edge | Word-count test is 50–135, not 60–130, and konsept-lonner has no ceiling | low | Patch: 60–130, konsept-lonner ≤150. |
| 6 | blind | The «fordi/derfor» check is shallow and the order before Grunnlag is unchecked | false | The basis is a separate field, always rendered after the text by the window. The keyword check is a heuristic by design. |
| 7 | blind+gap | No layout test for 1280 × 720 | medium | styles.test only matches CSS text, and the e2e tests have no viewport check. Patch: e2e/adviser-layout.spec.ts. |
| 8 | blind | Fixed frame height can clip other surfaces | low | The implementer measured the meeting, all steps, the run and the event. The rail is covered by #13. |
| 9 | blind | The prompt lets the model name sources nothing verifies | maybe-false | The guard checks digits only, so a source named in words could be wrong. Deferred; settled by the live round (B7). |
| 10 | blind | «planleggingsfellen» is not an established term | low | The established term is planning fallacy. Patch. |
| 11 | blind | Bæresystem answer says only steel needs fire protection | low | S19 gives CLT 2.5 MNOK against concrete's 1.5 MNOK. Patch. |
| 12 | blind | Reserve source is vague | low | Patch: name statens prosjektmodell. |
| 13 | edge | Step rail has no overflow under a fixed frame height | low | Patch: min-height 0 and overflow-y auto. |
| 14 | edge | View text wrapping can cut the 3D footer at 720 px | maybe-false | Covered by the footer visibility assertion in the e2e test (#7). |
| 15 | blind | prompt.test asserts too few figure rules | low | Patch: assert two more rules. |
| 16 | blind | `as Command` cast in the test | low | Patch if trivial. |
| 17 | gap | konsept-lonner at the height limit is not run through the teaching checks | medium | The only test of that branch checks other text. Patch. |
## Verification

**Commands:**
- `cd FraTomtTilTak/app && npx vitest run` -- expected: all green
- `npx biome check . && npx tsc --noEmit && npm run build` -- expected: clean

**Manual checks:**
- `npm run dev`, then open `/?ramme` at a 1280 × 720 window. The adviser is large under the 3D card in Konsept, Tidsplan (with the Gantt) and stage 2.
