---
title: 'R1 F2: Space pauses the run from where a keyboard or mouse user is'
type: 'bugfix'
created: '2026-12-11'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Manual test round 1 (story 6.3, Trond, Production at `b8f2bdd`) step 7: after "Start byggingen", Space did not pause the run (`app/docs/manual-test-plan.md`, R1 follow-up F2). UX-DR23 and EXPERIENCE.md say Space pauses and resumes stage 2 whenever focus is not in a text field.

**Approach:** Keep the document-level Space handler in `app.ts` (story 4.6), but stop it from refusing focus targets where Space has no meaning of its own. Today it bails out on any dotted term mark (`.term`), a focusable `<span tabindex="0">` in the top bar, the key figures and the cards: a student who Tabs to or clicks "MNOK" or "Reserve" while the run plays gets nothing from Space. A held Space also flips pause and play on every auto-repeat. Buttons, fields, radios and the walking stage keep their behaviour.

Decisions (approved in advance by Trond, 2026-12-11; the recommended option taken at each checkpoint):
- The happy path (Space right after "Start byggingen", focus on the step title or the body) already works on `origin/main`; this was checked in Chromium by Playwright with the mouse and with the keyboard. The fix targets the focus positions where it does not, and the R1 retest confirms.
- Buttons keep native Space (it presses them), as story 4.6 decided (review finding 4): pausing there would make one key do two things.

</frozen-after-approval>

## Implementation Notes

- `FraTomtTilTak/app/src/ui/app.ts`, `onSpace` (story 4.6 handler): drop `.term` from the skip list; on `e.repeat` prevent the default (no page scroll) but do not toggle again.
- `FraTomtTilTak/app/src/ui/app.run.test.ts`: tests that fail before the fix: Space on a focused term mark in the top bar pauses; a held Space (repeat) toggles once. Existing tests keep: adviser field and "Hopp til neste hendelse" do not pause; Space does nothing while comparing.
- Not changed: the walking stage (`scene/card.ts` leaves Space to the app, covered by `card.test.ts`), the call-out wait (the run is already stopped there, `togglePlay` returns), the separate `byggeplass.html` walk page.
- Review patch: Space inside the open dialog layer (`[data-region="dialog"]`; the decision log can open during the run) leaves the run alone, because `.term` no longer guarded the terms `openDialog` marks there. The test covers this and also checks that focus stays on the term after the pause.
- Verified: `npm test` (96 files, 1702 tests) passes, as do `npm run lint`, `tsc --noEmit` and `e2e/stage2.spec.ts` (desktop). The new test fails on `origin/main`.
- Source of F2: `app/docs/manual-test-plan.md` on branch `docs/6-3-runde-1-trond` (not yet on main).

## Review Triage Log

- medium, patch: once `.term` was off the skip list, Space on a term inside the decision log dialog toggled the inert run behind it. Fixed with a guard for the dialog layer, plus a test.
- maybe-false, deferred to the R1 retest: the R1 focus position was never reproduced. In Chromium the happy path works on main with both mouse and keyboard. Retesting step 7 settles it.
- false: "sources not in repo". The test plan with R1 and F2 is on branch `docs/6-3-runde-1-trond`, and `b8f2bdd` is an ancestor of main. This note now says where to find them.
- low, patch: the spec said key figures while the test uses the top bar. Same kind of mark; the wording is corrected.
- low, patch: the test did not check focus after the pause. Assertion added.
- low, rejected: Space on the adviser message list (`ol[tabindex=0]`) pauses rather than scrolling. This predates the change, since the list was never on the skip list, and it matches UX-DR23 ("outside text fields").
- low, rejected: no test for a held Space in the adviser field or on buttons. Those paths return before the repeat check, and the existing test covers the field and the button.
- low, rejected: docs (test plan row 8, UX-DR23). The test plan lives on another agent's branch, and the behaviour still meets UX-DR23.
- low, patch: stale frontmatter. Status is now done.
