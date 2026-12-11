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
- Review: the Blind Hunter subagent layer was skipped (no subagent run was requested). Self-review only.
