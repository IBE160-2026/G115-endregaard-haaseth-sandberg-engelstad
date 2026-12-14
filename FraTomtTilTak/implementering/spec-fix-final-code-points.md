---
title: 'Fix: five small code points before hand-over'
type: 'bugfix'
created: '2026-12-13'
status: 'done'
route: 'dispatch'
baseline_commit: '671f69f08bb5aad5cffe41fe61e29d0bd51d290d'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** On 2026-12-13 Oskar asked to finish the app and run every task an agent can do alone. Five small code points are open, bundled in one PR as in `spec-fix-pre-handover-code-fixes.md`:
1. A dialog opened in stage 2 (Beslutningslogg, Læringsmål) does not pause the run: weeks advance and an event card can arrive behind the inert frame (deferred-work.md, from `spec-r1-learning-goals-start.md`).
2. After "Bekreft valg", `ui.hire` keeps the last event's stepper value until the next card opens, so a question to Rådgiver during the next call-out (1.5 s) gets hire facts with the old value (`spec-r1-adviser-events.md`, known issue 1).
3. At 125 % Windows scaling (window about 1536 × 730), the stage 2 3D card is very low and its footer ("Høyde … tomt 548 m²") is cut off (Elisabeth, `.logs/elisabeth-sandberg/953-…`, `app/docs/skjermbilder/2026-12-13/skalering-125-stadium2.png`).
4. A screen reader hears two walk buttons in the 3D card ("Gå rundt på plassen" in the bar and "Gå rundt på byggeplassen" on the view).
5. Free-text S-values in rules §2.1 are not compared with `params.ts` by value; only R10 is (deferred-work.md, story 1.9).

**Approach:**
1. A shown dialog stops the run clock; closing it restarts the clock if the run was playing. The Pause/Fortsett label does not change.
2. Reset `hire` to S32's start when the choice is confirmed.
3. Give the 3D card room: the adviser's lower minimum (280 px) applies below 800 px height instead of 720 px, and the walk bar is compact (one-line button). The card's footer is never cut at 1280 × 680 or larger.
4. The view's large button is a pointer shortcut: hidden from assistive tech and the Tab order. The bar's toggle stays the one control.
5. A test pins each S-value's text in §2.1 to its value in `params.ts`.

## Boundaries & Constraints

**Always:** texts in `content/` (AD-16); every fix has a test that fails without it; `deferred-work.md` entries closed with date and spec.

**Never:** no change to `simulation-rules.md`, `prd.md` or the engine; no change to the walk or orbit behaviour; no new adviser minimum below 280 px.

</frozen-after-approval>

## Code Map

- `app/src/ui/app.ts` `renderRun` (~line 659) `shouldRun`; `openDialog`/`closeDialog` (~967); `confirmChoice` (~1051).
- `app/src/ui/app.run.test.ts` ~line 265 pins today's "clock runs with the log open"; `fakeClock().running`.
- `app/src/ui/adviser.ts` `factsFor(…, hire)` (lines 79, 178) reads `ui.hire`.
- `app/src/styles.css` `--adviser-min-height` (104, 713, `@media (height < 720px)`), `.view-stage` min 120 px (~763), `.view-walk` (~2663).
- `app/src/ui/scene/card.ts:154` the CTA markup; `card.test.ts` ~250 walk CTA test.
- `app/src/engine/data/params.test.ts` `section`, `rows`, `documentedSIds`.
- Layout check: a throw-away Playwright spec at 1536×730, 1440×900, 1280×680 measuring `.view-card` scroll vs client height.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/ui/app.ts` -- `shouldRun` also needs no shown dialog; open/close re-check the clock.
- [x] `app/src/ui/app.run.test.ts` -- the log and goals dialogs stop and restart the clock.
- [x] `app/src/ui/app.ts` -- `confirmChoice` resets `hire`; test in `app.run.test.ts` or `app.adviser.test.ts`.
- [x] `app/src/styles.css` -- threshold and compact walk bar.
- [x] `app/e2e/` -- keep a small layout test: at 1536×730 the stage 2 card footer is inside the card and the stage is at least 160 px.
- [x] `app/src/ui/scene/card.ts` + `card.test.ts` -- CTA `aria-hidden="true"`, `tabindex="-1"`.
- [x] `app/src/engine/data/params.test.ts` -- a table of S-id, rules text, params value.
- [x] `implementering/deferred-work.md` -- resolve the dialog and S-value entries.

**Acceptance Criteria:**
- Given stage 2 playing, when Beslutningslogg or Læringsmål opens, then no week passes until it closes, and then the run goes on.
- Given an event decided with hire 16, when the next event's call-out shows, then `ui.hire` is S32's start.
- Given a 1536 × 730 window in stage 2, when the run starts, then the card's footer is fully visible.
- Given the walk CTA visible, when the accessibility tree is read, then only the bar's walk button is in it.
- Given a §2.1 S-value changed in the rules or in `params.ts` alone, when the tests run, then one fails.

## Implementation Notes

- Clock: `syncClock()` in `app.ts` holds the old `shouldRun` test plus "no dialog shown"; `renderRun`, `openDialog` and `closeDialog` call it. The R1 F2 Space test now expects the clock held while the log is open, and running again after "Lukk". Review: while a dialog is shown a new event card is held back (its call-out may end behind the dialog) and Space does nothing; closing the dialog renders again, so the card opens then.
- Hire: `confirmChoice` sets `hire` to S32's start. E1 is the only event with the stepper and comes once per run, so no call-out after it shows a hire row; the test reads `ui.hire` through a wrapped `createStore` (as `reduce` is wrapped).
- Layout: besides the 800 px threshold and the compact bar (buttons on one line, 4 px padding), `.view-stage` min-height went from 120 to 96 px: at 1280 × 680 the top bar wraps to 128 px and the card was 11 px short. Measured (stage px): 1536 × 730 180, 1440 × 900 265, 1280 × 680 108. At 1024 × 600 with WebGL the footer is still cut (outside this spec). Review: in windows under 800 px the bar's help line is one line with an ellipsis (its `title` holds the whole text); with walk button, reset and help the bar was 57 px and cut the footer by 3 px at 1280 × 680. `e2e/view-card-layout.spec.ts` measures at "Forurenset grunn" with `kvalitet=middels` (the automatic drop to the low step would hide the walk button) and fails without the one-line help.
- CTA: `aria-hidden="true"` and `tabindex="-1"`; the pointer click still starts walking. Its `:focus-visible` rule is gone.
- S-values: `S_VALUES` in `params.test.ts`, one row per S-id with the Value-cell text and the params value; the text must match as a whole number.
- E2E load: run in parallel, the new layout test (software WebGL, minutes) starved other tests, and a different one failed on each of three full runs (stage 2's Space check, the city under reduced motion, a mobile smoke test). `playwright.config.ts` runs it in its own `layout` project after `desktop` and `mobile`. `stage2.spec.ts` now runs axe while the run is paused, since on a loaded machine the first event's card replaced the Pause button during axe. Two full runs after that: 23 passed, 14 skipped, none failed.

## Review Triage Log

Three reviewers (Blind Hunter, Edge Case Hunter, Verification Gap), 2026-12-13.

- **medium, patched:** a dialog opened during the 1.5 s call-out still let the card open behind it (the delay sets `calledOut`) → the card waits while a dialog is shown, and closing renders it. Test.
- **medium, patched:** the layout e2e ran at `kvalitet=lav`, week 0, where the walk button never shows; with button, reset and help the footer was cut 3 px at 1280 × 680 (Verification Gap probe) → one-line help under 800 px, test at «Forurenset grunn» with the button visible.
- **low, patched:** Space with focus on `body` behind an open dialog flipped Pause/Fortsett → `onSpace` ignores it while a dialog is shown. Test.
- **low, patched:** `.view-walk-cta:focus-visible` dead after `tabindex="-1"` → removed.
- **low, patched:** `spec-r1-adviser-events.md` still said "Not fixed" for the hire issue → fixed note added.
- **low, patched:** `S_VALUES` did not state params' units → comment.
- **deferred:** the footer at 1024 × 600 with WebGL (pre-existing) → deferred-work.md.
- **low, rejected:** the 3D site animates behind the scrim; weeks do not pass, so nothing in the run changes.
- **low, rejected:** the 800 px threshold also lowers the adviser in stages 1 and 3 at 720–799 px; intended by Approach 3.
- **low, rejected:** voice control cannot name the hidden CTA; the bar's button is reachable by its own label, and giving both one label would widen the bar.
- **low, rejected:** a role query instead of attribute checks; `aria-hidden` and `tabindex` are what the role query reads.
- **low, rejected:** the `holds` matcher with bold markers and `m` vs `m²`; a change fails loudly, never silently.
- **low, rejected:** the hire test's one click to the max; it asserts `maxHire() !== start` and fails loudly if S32/S37 change.
- **low, rejected:** no test for a dialog closed while waiting or comparing; `syncClock` checks both before starting.
- **low, rejected:** in-cell derived figures (S3's 2,070, S42's 3.420) are not pinned; they are derived, not S-values.
- **rejected (edits this spec):** the Code Map calls the layout check throw-away while the task keeps it.
- **false:** a tick already scheduled runs after the dialog opens; `stopClock()` clears the interval before any later tick.

## Verification

**Commands:**
- `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`, `npm run check:bundle`, `npm run e2e` -- all pass.
