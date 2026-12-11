---
title: 'Fix: approval dialog below 1024 px, and the term popover gap'
type: 'bugfix'
created: '2026-12-11'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Two faults found in the browser check of 2026-12-11 (`app/docs/manual-test-plan.md`).
1. Story 2.9, row 12: with the approval dialog open, narrowing the window below 1024 px shows the dialog on top of the desktop notice. The cause is in `styles.css`: the media rule that hides `.dialog-layer` (line 607) loses to the later `.dialog-layer { display: grid }` (line 1682), which has the same specificity.
2. Story 2.10, row 2 (WCAG 1.4.13, hoverable): the term popover sits 6 px below its term. A pointer that moves slowly from the term to the box crosses that gap, and the box closes before the pointer reaches it.

**Approach:** Both fixes go in one PR, as the user asked.
1. Give the narrow rule enough specificity to win over the base rule.
2. When the pointer leaves the term or the box, wait a short moment before closing. If the pointer enters the term or the box in that time, the box stays open. Keyboard, Esc, scroll and resize behave as before.

</frozen-after-approval>

## Implementation Notes
- `app/src/styles.css`: the narrow rule now targets `.dialog-layer:not([hidden])`. That is specificity (0,2,0), which beats the later base rule `.dialog-layer { display: grid }` (0,1,0). A closed dialog is hidden by `[hidden]` anyway.
- `app/src/ui/terms.ts`: when the pointer leaves a mark or the box, the box settles after `LEAVE_DELAY` (300 ms), and a `mouseover` on a mark or the box cancels that. Esc, scroll, resize and `focusin` also cancel a pending settle. Without that, a late settle could reopen the box for a focused term after Esc closed it. `focusout` does not cancel it: focus leaving the app must not leave the box open after the pointer has gone.
- Tests:
  - `terms.test.ts`: the hover tests use fake timers. New tests cover crossing the gap and Esc while a close is pending.
  - `app.terms.test.ts`: the hover-then-leave step advances the timer.
  - `styles.test.ts`: asserts the narrow rule.
- Verified: `npm test` passes (1671), and `npm run lint` and `npm run build` are clean. Headless Chromium against `npm run dev`:
  - A pointer moving 1 px at a time from the term to the box keeps the box open.
  - At 1000 px with the dialog open, only the desktop notice shows.
- Review: the Blind Hunter subagent ran afterwards, at the user's request. The fixes from it are in the second commit; see the triage log.

## Review Triage Log

Blind Hunter, 9 findings, 2026-12-11:

| # | Finding | Verdict | Route |
|---|---|---|---|
| 1 | The fix depends on time: crossing the gap in more than 300 ms still closes the box. | medium. Real: a trackpad moving 20 px/s takes 300 ms over 6 px. | patch: a transparent `::before` bridge on the box covers the gap toward the term (`data-side` set in `show`). The delay stays as a backup. Verified: a pointer taking about 0.8 s over the gap keeps the box open. |
| 2 | `split('}\n}')` in `styles.test.ts` breaks on CRLF. | false | `.gitattributes` has `* text=auto eol=lf`, so `styles.css` is LF on every checkout. |
| 3 | `body:has(.dialog-layer:not([hidden])) { overflow: hidden }` still locks scrolling below 1024 px, so the notice cannot scroll. | low | patch: the rule moves into `@media (width >= 1024px)`. |
| 4 | Below 1024 px the focused dialog button is hidden. Back above 1024 px, focus is on `body` inside an inert frame. | medium | defer, see `deferred-work.md`. It needs a resize handler that returns focus to the dialog. |
| 5 | Several cancellations and the `isConnected` guard are not tested. | low | patch: tests for box → term, scroll while a close is pending, a removed root, and `data-side`. |
| 6 | Fake timers can leak in `app.terms.test.ts` if an `expect` fails. | low | patch: a file-level `afterEach(vi.useRealTimers)`. |
| 7 | The manual test plan is not updated. | low | defer: PR #136 changes the same file. It is already an open item in `.logs/elisabeth-sandberg/issues.md`. |
| 8 | The box can stay up to 300 ms after its term is re-rendered away. | low | reject. `markTerms` keeps the existing mark on re-render, and the box closes within 300 ms anyway. |
| 9 | The spec said "self-review only", and "keyboard behaves as before" is not exact. | false | Process, not code; the review has now run. `focusin` already showed or hid the box at once, so cancelling a pending close changes nothing a keyboard user sees. |
