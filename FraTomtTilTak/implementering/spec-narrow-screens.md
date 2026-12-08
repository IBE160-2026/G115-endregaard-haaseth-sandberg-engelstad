---
title: 'The app works on laptops with display scaling (below 1280 px)'
type: 'feature'
created: '2026-12-08'
status: 'done'
route: 'dispatch'
baseline_commit: '6ae52815bf0bed6433a17def086860482385a047'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Below 1280 px CSS width the app shows only the desktop notice. Windows laptops with display scaling (1920 px at 150 % = 1280, 1366 px or 1920 px at 125–175 % ≈ 1093–1536) often fall below it, so students cannot play (Oskar, epic 3 retro, 2026-12-07).

**Approach:** Lower the supported minimum and tighten the frame between it and 1280 px: a narrower step rail, smaller key-figure cards, a narrower form column. The layout stays the same three areas (no single-column reflow). The desktop notice stays below the new minimum.

**Decisions (Oskar, 2026-12-08):** minimum width **1024 px**; minimum height **600 px** (the frame fits the window down to 600 px; adviser row min height lowered so chips and input stay visible).

## Boundaries & Constraints

**Always:** at and above 1280 px the frame looks exactly as now; every step and stage 2 stay usable at the new minimum (no page-level sideways scroll, adviser chips and input on screen, buttons reachable); the Gantt and other wide charts scroll inside their cards as now; tokens live in `:root` and DESIGN.md/EXPERIENCE.md/`epics.md` UX-DR25 state the new minimum.

**Never:** no change to `ui/scene/*` (4.11 is being built there), the engine or texts other than the notice; no mobile layout; no single-column reflow.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Laptop with scaling | min width × min height, every stage 1 step, stage 2 | frame visible, no page sideways scroll, adviser input on screen | N/A |
| Below the minimum | width under the minimum | the desktop notice, as today | N/A |
| Wide | 1280 px and above | unchanged | N/A |

</frozen-after-approval>

## Code Map

- `app/src/styles.css:97-103` -- tokens `--nav-width 220`, `--form-column 420`, `--key-figure-min 210`, `--frame-min-width 1280`, `--frame-min-height 720`, `--adviser-min-height 340`; reuse them, override in one `@media (width < 1280px)` block.
- `styles.css:145-160` `.app-frame` grid; `:222-262` top bar, `.key-figures`, `.key-figure`; `:384-397` `.main-grid` (form 420 + view/adviser).
- `styles.css:597-630` and `:989-993` -- the notice media queries at 1280; change to the new minimum.
- `styles.css:808-812` `.start-screen` min-width.
- `styles.css:1283` Gantt `min-width: 600px`, `:1541` present-gantt `36rem` -- keep (they scroll in their cards).
- `app/e2e/adviser-layout.spec.ts` -- story 3.11 test at 1280 × 720; add the new minimum.
- `app/e2e/smoke.spec.ts:24-27` -- phone gets the notice; unchanged.
- `planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/DESIGN.md:141,346,350`, `EXPERIENCE.md:162`, `planlegging/epics.md:141` -- the 1280 × 720 statements.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/styles.css` -- notice breakpoint and min widths to the new minimum; under 1280 px: rail ~160 px, key figures ~150 px min with no label wrap, form column ~360 px, smaller paddings; height token if chosen.
- [x] `app/e2e/adviser-layout.spec.ts` -- the same checks at the new minimum, plus no horizontal page scroll in each stage 1 step and stage 2.
- [x] `DESIGN.md`, `EXPERIENCE.md`, `epics.md` UX-DR25 -- the new minimum.
- [x] `app/docs/manual-test-plan.md` -- rows for a real scaled laptop.

**Acceptance Criteria:**
- Given headless Chrome at the minimum and at 1280 × 720, when each step and stage 2 is opened, then screenshots show no clipped key figure, rail label or button.
- Given `npm test`, `tsc`, lint, build, `check:bundle` and `npm run e2e`, then all pass.

## Implementation Notes

- `styles.css`: `--frame-min-width` 1024px, `--frame-min-height` 600px; the two notice queries at 1024; a `(width < 1280px)` block (rail 168, form 360, key figures share the bar with `flex: 1 1 0`, values 22 px, project name 18 px, tighter paddings, `nowrap` on "hele uker" and "Bruk forslaget"); a `(height < 720px)` block sets the adviser row to 280px.
- e2e: `setField`/`approvePlanC` moved from `stage2.spec.ts` to `helpers.ts`; `adviser-layout.spec.ts` runs at 1280 × 720 and 1024 × 600 (Konsept, Tidsplan, stage 2: no page scroll either way, key-figure text not clipped) and checks the notice at 1000 px.
- Review patch: the e2e matrix has 1280 × 600 too, and the stage 2 test reaches the first event card.
- Verification: npm test 1300 passed; tsc, lint, build, check:bundle clean; e2e 17 passed, 11 skipped. One earlier full run had the mobile smoke test (axe on the frame) fail once under load; it passed alone and in the next full run (flaky, not caused by this change: the mobile project only sees the notice).
- Seen in screenshots: at 1024 × 600 the adviser log shows about two lines above the chips (it scrolls); stage 2 budget value wraps to two lines. Both readable; left as is.

## Spec Change Log

## Review Triage Log

Review in-session (blind, edge-case and verification-gap lenses), 2026-12-08.

| # | Layer | Finding | Verdict | Route |
|---|-------|---------|---------|-------|
| 1 | verification | the `(height < 720px)` rule is only tested at 1024 × 600, never on a wide short window (1280 × 600, the commonest scaled laptop) | medium: a regression there would pass CI | patch: 1280 × 600 added to the e2e matrix |
| 2 | verification | the stage 2 event card (options in the form column) is not checked at the narrow width | medium: the decision UI is the densest stage 2 view | patch: the stage 2 test skips to the first event and checks the last option is reachable and the page fits |
| 3 | blind | at 1024 px the stage 2 budget value wraps to two lines | low: readable, no clipping (the e2e clip check passes) | reject |
| 4 | blind | at 600 px height the adviser log shows about two lines above the chips | low: it scrolls; the trade-off of the 600 px decision | reject |
| 5 | edge | below 600 px height the page scrolls vertically | false: intended, `height: max(100vh, 600px)` | reject |
| 6 | edge | later base rules could undo the narrow-block overrides (cascade order) | false: the overridden base rules (`.key-figure*`, `.project-name`, `.top-bar`, `.main-grid`) come before the block, and `.use-suggestion`/`.duration-unit` set no `white-space`; screenshots confirm | reject |
| 7 | blind | stage 2 part names in the 168 px rail wrap to two lines | low: readable | reject |

## Verification

**Commands:**
- `npm test`, `npx tsc --noEmit -p .`, `npm run lint`, `npm run build && npm run check:bundle`, `npm run e2e` -- all pass

**Manual checks:**
- Screenshots at the minimum and 1280 for start, Oppdrag, Konsept, Tidsplan, Risiko, Legg frem, stage 2.
