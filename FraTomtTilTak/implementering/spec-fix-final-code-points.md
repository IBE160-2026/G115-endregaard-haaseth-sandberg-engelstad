---
title: 'Fix: five small code points before hand-over'
type: 'bugfix'
created: '2026-12-13'
status: 'in-progress'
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
- [ ] `app/src/ui/app.ts` -- `shouldRun` also needs no shown dialog; open/close re-check the clock.
- [ ] `app/src/ui/app.run.test.ts` -- the log and goals dialogs stop and restart the clock.
- [ ] `app/src/ui/app.ts` -- `confirmChoice` resets `hire`; test in `app.run.test.ts` or `app.adviser.test.ts`.
- [ ] `app/src/styles.css` -- threshold and compact walk bar.
- [ ] `app/e2e/` -- keep a small layout test: at 1536×730 the stage 2 card footer is inside the card and the stage is at least 160 px.
- [ ] `app/src/ui/scene/card.ts` + `card.test.ts` -- CTA `aria-hidden="true"`, `tabindex="-1"`.
- [ ] `app/src/engine/data/params.test.ts` -- a table of S-id, rules text, params value.
- [ ] `implementering/deferred-work.md` -- resolve the dialog and S-value entries.

**Acceptance Criteria:**
- Given stage 2 playing, when Beslutningslogg or Læringsmål opens, then no week passes until it closes, and then the run goes on.
- Given an event decided with hire 16, when the next event's call-out shows, then `ui.hire` is S32's start.
- Given a 1536 × 730 window in stage 2, when the run starts, then the card's footer is fully visible.
- Given the walk CTA visible, when the accessibility tree is read, then only the bar's walk button is in it.
- Given a §2.1 S-value changed in the rules or in `params.ts` alone, when the tests run, then one fails.

## Implementation Notes

## Verification

**Commands:**
- `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`, `npm run check:bundle`, `npm run e2e` -- all pass.
