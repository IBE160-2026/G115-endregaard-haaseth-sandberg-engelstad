---
title: 'Story 2.10: Term explanations in plain Norwegian'
type: 'feature'
created: '2026-12-06'
status: 'done'
baseline_commit: 'f52f4dcbf714efe9ae82bb88c9c36f57dff6f4a2'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The surfaces use terms a newcomer may not know (MNOK, %BYA, CLT, kritisk linje, reserve, rigg og drift) with no explanation, which breaks NFR-9 and UX-DR17.

**Approach:** `src/content/terms.ts` holds the eight listed terms (BTA, BRA, %BYA, kritisk linje, CLT, reserve, rigg og drift, MNOK), each with its display name, the text forms it is found by, and a short plain-Norwegian explanation (one or two sentences, *du*, no new jargon). The first occurrence of each term on a surface gets a dotted underline and opens a popover with the explanation on hover or keyboard focus; Esc, moving away or blur closes it. A test renders every surface and checks that no listed term appears before its marked first occurrence.

## Decisions (Elisabeth, 2026-12-06)

1. **Automatic marking:** after each render a DOM pass (`markTerms(region)`) finds the first occurrence of each term in the region's text and wraps it; content strings and formatters stay plain.
2. **Each card is its own surface:** top bar, step form, consequence table, Gantt card and dialog each mark their own first occurrence.

## Boundaries & Constraints

**Always:** Explanation text only in `src/content/terms.ts` (AD-16), the same text the adviser's term chips will use in Epic 3. Matching is whole-word and case-insensitive for word terms ("Reserve" and "reserve"; "% BYA" and "%BYA"). The marked term stays readable text with its explanation as its accessible description (`aria-describedby`), so a screen reader gets it without opening anything; it is focusable once per term per surface. Only one popover is open at a time; it never covers the focused term and never takes focus. Inputs, labels' own controls, buttons and the 3D canvas are never wrapped; text inside them is not marked. Marking must not break the inputs-mounted-once rule: outputs that re-render are marked again on each render.

**Never:** No chips or adviser answers (Epic 3), no new terms beyond the eight, no changes to engine or figures, no third-party tooltip library.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Content | `terms.ts` | eight entries, each with a non-empty explanation of at most two sentences | N/A |
| First only | Konsept surface shows "MNOK" several times | the first is marked, the others are plain | N/A |
| Hover | pointer over a marked term | popover with the explanation; leaving closes it | N/A |
| Focus | Tab to a marked term | popover opens; Tab on closes it | N/A |
| Esc | popover open | closes; focus stays on the term | N/A |
| Re-render | Konsept slider moves, consequence rows patched | the first occurrence in each surface is still marked | N/A |
| Case | "Reserve i uker" label before "reserve" in the intro | the earlier occurrence in document order is marked | N/A |
| Scan | every surface rendered in the test | no listed term appears unmarked before its first marked occurrence | test fails with the surface and term |

</frozen-after-approval>

## Code Map

- `app/src/content/terms.ts` (new) + test -- `TERMS: Record<TermId, { name; matches: readonly string[]; explanation }>`.
- `app/src/ui/terms.ts` (new) + test -- marking (`markTerms(container)`, decision 1), popover show/hide, one shared popover element with `role="tooltip"`.
- `app/src/ui/app.ts` -- call `markTerms` after each render of each card (decision 2); one delegated pointer/focus/keydown listener for the popover.
- `app/src/ui/frame.ts` -- a popover element outside `.app-frame`'s grid.
- `app/src/styles.css` -- `.term` dotted underline, `.term-popover`.
- `app/src/ui/app.test.ts` -- the scan over every surface, hover, focus, Esc, re-render.
- `app/docs/manual-test-plan.md` -- term rows.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/content/terms.ts` + test -- the eight terms and explanations.
- [x] `app/src/ui/terms.ts` + test -- marking and popover.
- [x] `app/src/ui/app.ts`, `app/src/ui/frame.ts` -- wiring.
- [x] `app/src/styles.css` -- underline and popover.
- [x] `app/src/ui/app.test.ts` -- scan over all surfaces, I/O rows.
- [x] `app/docs/manual-test-plan.md` -- term rows.

**Acceptance Criteria:**
- Given every surface of every stage 1 step and the dialog, when the scan runs, then each listed term's first occurrence is marked and has its explanation as description.
- Given `npm test`, `npm run build` and `npm run lint` (CI), then all pass.

## Implementation Notes

- Implemented in the session on `feat/2-10-term-explanations` (from `chore/sprint-status-2-9-done`, `f52f4dc`).
- `content/terms.ts`: eight terms with `matches`, `caseSensitive` (abbreviations only in capitals, so "bra" is never BRA) and the explanation.
- `ui/terms.ts`: `markTerms` walks the card's text nodes (skipping controls, SVG, canvas, hidden and aria-hidden text), matches each term as a whole word (Unicode letters and digits as boundaries; longest form first, so "% BYA" wins), and wraps the first in `span.term[tabindex=0][aria-describedby]`. It is idempotent: a mark already first stays, so hover and focus keep their element. Descriptions live in a hidden block; one shared `role="tooltip"` popover follows hover and focus, Esc closes it in the capture phase so an open dialog stays open.
- `app.ts`: `markCards` after every render (top bar figures, form, consequence, Gantt, dialog); the consequence row patcher marks the fresh table first, so unchanged rows still compare equal and are not rewritten. A popover whose term was rewritten away closes.
- Review patches: one text walk per card finds every term; multi-word forms match any white space; the letter boundary applies only on letter sides ("35%BYA"); links, summaries, `.visually-hidden` and the closed part of a `<details>` are skipped (a toggle re-marks). A mark in a `<label>` is not focusable, a click on it does not activate the label, and the label's control carries the description and opens the box on focus. The box stays open while hovered (WCAG 1.4.13), returns to a focused term, closes on scroll, resize and dialog close, and is `aria-hidden` (the description already reaches screen readers). The consequence patcher compares rows without marks (`plainHtml`), and reason texts are written only when changed. "Alle hoveddelene ligger på kritisk linje …" moved from the closed table to a visible line under the Gantt, on Tidsplan and Legg frem. Explanations for kritisk linje, CLT and rigg og drift reworded.
- Biome was still blocked locally; CSS written with double quotes, prettier run only on the changed TS files.

## Spec Change Log

## Review Triage Log

| # | Source | Finding | Decision |
|---|---|---|---|
| 1 | Blind, Edge, Verification | CLT marked inside the system option's label: clicking it selects CLT; extra tab stop | patch: marks in labels are not focusable, clicks on them do nothing, the radio carries the description and opens the box on focus; test |
| 2 | Blind, Edge | Dialog terms unreachable by Tab; mousedown blocked focus | patch: the trap cycles buttons and marks; mousedown allowed on marks; test (Tab to MNOK, Esc closes only the box) |
| 3 | Blind, Edge, Verification | "kritisk linje" marked only in the closed table; SVG label skipped; test passed on hidden text | patch: the note is a visible line under the Gantt (also on Legg frem); closed details skipped; tests check the mark is in that line |
| 4 | Blind, Verification | Box not hoverable (WCAG 1.4.13) | patch: stays open on the box; closes when the pointer leaves both; test |
| 5 | Blind, Edge | Live-region churn: rows differing only by a mark rewritten; reason texts rewritten each render | patch: rows compared with `plainHtml`; `setText` writes only on change; mutation-checked |
| 6 | Blind, Edge | Box placed once; measured with the last left; scroll leaves it floating; can cover the term | patch: measured from the corner, re-placed after each render, closed on scroll/resize, never placed over the term |
| 7 | Blind, Edge | Regex: one ASCII space only; "35%BYA" lost the percent | patch: any white space between words; boundary only on letter sides; tests |
| 8 | Blind, Edge, Verification | Skip list missing links, summary, visually hidden, closed details | patch: added; tests |
| 9 | Blind, Edge | Box closes on mouseout although another term has focus | patch: returns to the focused term; test |
| 10 | Edge | Box not closed with the dialog; shown below 1280 px | patch: closed in `closeDialog`; hidden in the narrow-window rule; test |
| 11 | Blind | `role=tooltip` never referenced | patch: the box is `aria-hidden`; the description is the hidden text the mark points to |
| 12 | Blind | Eight terms x two walks per card per render | patch: one walk per card for all terms |
| 13 | Blind | `normalize()` on the whole parent | patch: only the text beside the mark is joined |
| 14 | Verification | Meeting lines never scanned (MNOK in the budget line) | patch: scan after every meeting line |
| 15 | Verification, Blind | Scan circular (same pattern and skip list) | patch: hand-written checks where the marks are (legend line, reserve row, label, dialog); independent cases in unit tests |
| 16 | Verification, Blind | Explanations: "slakk", "krysslimt", "dekker" jargon; rigg og drift not a definition | patch: reworded; MNOK uses no-break spaces |
| 17 | Verification | Content test does not check a term's name matches its own pattern | patch: test |
| 18 | Blind | Explanations not escaped in HTML | patch: escaped |
| 19 | Verification | BTA and BRA appear nowhere in the UI yet | reject: listed by the story; their texts serve Epic 3 chips and later surfaces |
| 20 | Verification | "massivtre" not marked as CLT | reject: plain Norwegian; the abbreviation is what needs explaining |
| 21 | Edge, Blind | Terms split across elements not found | reject: documented in `ui/terms.ts`; content keeps each term in one text node |
| 22 | Blind, Edge | Esc swallowed while a box is shown by hover | reject: closing the box first is the WCAG 1.4.13 behaviour; a second Esc closes the dialog |
| 23 | Blind, Edge | Document listeners per mount never removed | reject: one mount per page; tests replace the body and the listener checks `isConnected` |
| 24 | Verification | Popover over the dialog vs "modals stack one deep" | reject: the box is not modal and takes no focus |
| 25 | Verification | Breach, InfoBar, opened table and CLT risk states not scanned | defer: the same `markCards` runs after every render; covered by manual rows 1 and 10 |

## Verification

**Commands:** (in `FraTomtTilTak/app`) `npm test`, `npm run build`; lint in CI if Biome is blocked locally -- expected: pass.

**Manual checks:** `?ramme` → each step: hover and Tab to every underlined term, Esc; screen reader reads the explanation.
