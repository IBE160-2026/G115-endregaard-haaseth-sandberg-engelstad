---
title: 'Story 6.4: Accessibility check'
type: 'chore'
created: '2026-12-08'
status: 'done'
baseline_commit: 'a9bed2be872fa66b59325a86c91303be0196c5f0'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** axe runs only in a few Playwright tests. No DOM test checks every surface of the flow. The keyboard and screen reader checks (NFR-5) are written down nowhere.

**Approach:** Add a DOM test that runs `axe-core` on every surface of a click flow and fails on any serious or critical finding. Moderate findings are pinned, so a new one shows up. Add a section to the manual test plan with the keyboard and screen reader checks, and list each finding not fixed with a reason. Contrast in Node already exists (`styles.test.ts`, story 2.11); this story points to it and closes its gaps.

Oskar 2026-12-08: "neste oppgave som ikke påvirker andre?", then "ja kjør 6.4". Findings in code that other sessions work in are listed, not fixed.

## Boundaries & Constraints

**Always:**
- Surfaces scanned:
  - start screen, Oppdrag
  - Konsept at 8 floors
  - Tidsplan, Risiko og reserve, Legg frem, the approval dialog
  - stage 2 panel, event card, path comparison
  - debrief, decision-log dialog, a term popover
- Failing impacts: serious and critical. Moderate and minor findings are pinned per surface, so a new one fails.
- Findings jsdom cannot judge (`color-contrast` needs layout) are left to the Node contrast test and the manual plan.

**Never:**
- No change to `src/` outside test files. Fixes are listed in the plan instead.
- No change to `DESIGN.md` or `styles.css` colours.
- No real keyboard or screen-reader automation. Those stay manual.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Every surface | Click flow seed 115 through each surface | No serious or critical axe violation | The failure names the surface and the rule |
| Moderate pinned | Today: `region` (`.desktop-notice`) everywhere, `landmark-unique` (`.consequence-card`) in stage 2 | Exactly these. A new id or surface fails. | N/A |
| Contrast | DESIGN.md text and control pairs | ≥ 4.5:1 text, ≥ 3:1 controls (existing test) | N/A |

</frozen-after-approval>

## Code Map

- `app/test/flowHarness.ts` -- `mount`, `q`, `openStep`, `change`, `slide`, `settle`, `fakeClock`, `shadowOf`, `playRun` (6.1/6.2). Reuse them; do not change them.
- `axe-core` 4.14.1 -- already in `node_modules` through `@axe-core/playwright`. Add it as its own devDependency, so a direct import does not depend on a transitive package.
- `app/e2e/helpers.ts:18` -- `expectNoSeriousA11y`: the same rule (serious/critical, `known` list) in Playwright. Mirror its wording.
- `app/src/styles.test.ts:186-230` -- `contrast (DESIGN.md, WCAG 2)`: text pairs at 4.5:1, controls at 3:1. Check that the pairs cover the token pairs `styles.css` actually uses for text. Add any that are missing.
- `app/docs/manual-test-plan.md` -- one section per story, with steps, expected result and a result column. Add "Accessibility (story 6.4)" at the end.
- Term popover: open it with a `[data-term]` button (`ui/terms.ts`).

## Tasks & Acceptance

**Execution:**
- [x] `app/package.json` (+ lock) -- add `axe-core` to devDependencies, at the version already locked.
- [x] `app/src/ui/a11y.test.ts` -- new, jsdom. Do these:
  1. Walk the flow with the harness.
  2. At each surface, run `axe.run(document.body)` with `color-contrast` off.
  3. Assert no serious or critical finding, and that the moderate and minor ids equal the pinned table.
- [x] `app/src/styles.test.ts` -- add any text or control pair that `styles.css` uses but the contrast list lacks. Only if one is found.
- [x] `app/docs/manual-test-plan.md` -- a new section with three parts:
  - keyboard-only playthrough: slider, radios, event card, stepper, dialog, popover, tab order
  - screen reader playthrough: the 3D text alternative, polite and assertive announcements, focus on the event title
  - the pinned findings with a reason each

**Acceptance Criteria:**
- Given `npm test`, when it runs, then the new test passes in under 10 s, and a serious finding added on purpose (e.g. an `<img>` without `alt` in a surface) fails it, naming the surface. Check this by hand once, then revert.

### Review Findings

Code review 2026-12-11 (PR #127; layers: blind, edge, gap, acceptance).

- [x] [Review][Decision] Zoom 200 % row reads as a pass, but the game disappears — Keyboard row 10 and screen-reader row 6 expect the frame to give way to the desktop notice at 200 % zoom. Then the whole game is gone, which breaks WCAG 2.2 AA 1.4.4 (Resize text) and 1.4.10 (Reflow), the level NFR-5 and the plan name. Either record it as a known deviation with a reason (desktop-only, NFR-7 and UX-DR25) plus an open item, or change the design. — resolved 2026-12-11: known deviation in the plan (screen-reader row 7 and a note), open item in issues.md.
- [x] [Review][Decision] The AC's "under 10 s" is not enforced — the test has `30_000` as its timeout, so a run of 10–30 s still passes. A 10 s timeout enforces the AC but may flake on slow machines (both files ran in about 7 s of test time locally); otherwise note that the AC is checked by hand. — resolved 2026-12-11: timeout stays 30 s; the plan and a test comment say the time is checked by hand.
- [x] [Review][Patch] The popover scan mostly re-scans Konsept: `#term-popover` is `aria-hidden="true"`, so axe skips its content; the plan's "(the term popover open)" overstates the coverage [FraTomtTilTak/app/docs/manual-test-plan.md; src/ui/terms.ts:73]
- [x] [Review][Patch] The test comment promises contrast "by hand", but the plan has no contrast row (focus ring against its background, WCAG 1.4.11) [FraTomtTilTak/app/src/ui/a11y.test.ts:6]
- [x] [Review][Patch] More axe rules than `color-contrast` need layout (`target-size`); the plan has no manual rows for WCAG 2.2 2.5.8 (Target Size) or 2.4.11 (Focus Not Obscured, e.g. behind the Rådgiver panel) [FraTomtTilTak/app/docs/manual-test-plan.md]
- [x] [Review][Patch] Esc closes the popover, but the test does not check that focus stays on the term, as keyboard row 5 promises [FraTomtTilTak/app/src/ui/a11y.test.ts:84-85]
- [x] [Review][Patch] Keyboard row 3 checks that "the reason is read", which is screen-reader behaviour; move it to the screen-reader table (the reason tied to the blocked "Neste") [FraTomtTilTak/app/docs/manual-test-plan.md]
- [x] [Review][Defer] `region` on `.desktop-notice` has no fix or open item; only `landmark-unique` is tracked [FraTomtTilTak/app/src/ui/frame.ts] — deferred: the fix (put the notice in a landmark) is in `src/`, which this story may not change.

Rejected:
- false — Landing page and `byggeplass.html` not scanned: `e2e/smoke.spec.ts` and `e2e/byggeplass.spec.ts` run `expectNoSeriousA11y` on both.
- low — Konsept guard does not require the InfoBar: the blocked "Neste" comes from the same height rule as the InfoBar; a combined guard adds complexity for little gain.
- low — Hand check of a serious finding not visible in the diff: recorded in Implementation Notes and the session log; a hand check by its nature leaves no diff.
- low — Local `finish` loop instead of `playRun`: sanctioned in Implementation Notes (no figures, so no shadow).
- low — Spec `status: done` vs sprint status `review`: the fix edits the spec under review; this review sets the status.
- low — `axe.run(document.body)` skips `html-has-lang` and `document-title`: the jsdom harness does not load `index.html`; the Playwright scans cover the real document.
- low — Space as global pause vs WCAG 2.1.4: product behaviour predating this story; 2.1.4 targets letter, number, punctuation and symbol keys.
- low — `axe-core` with caret: matches `@axe-core/playwright` (`^4.14.1`); the lock pins 4.14.1 for both.
- low — Pins use axe's generated selectors: a changed selector fails loudly, which is the purpose of the pin.
- low — `afterEach` leaves document listeners: the file has one test, so no later test meets them.
- low — `finish` does not report hitting its cap: the debrief scan then fails naming the open step.

## Implementation Notes

- Implemented directly in the worktree (a subagent starts in the shared repo folder).
- A throwaway probe (deleted) found no serious or critical findings on any surface; only `region` (`.desktop-notice`) everywhere and `landmark-unique` in stage 2. axe showed the latter is the consequence card labelled "Hendelser så langt" with the `.events-so-far` section inside it named the same.
- `a11y.test.ts`: 13 surfaces, `color-contrast` off. The run is finished with a local `finish` loop (no figures, so no shadow). Runs in about 3 s.
- Contrast gap: the 4.11 call-out bubble in the 3D card uses `ink-frame` and `gold` on `frame-raised` (the card re-maps `surface-card` and `accent`). Both pairs were added to `styles.test.ts`; they pass. `ink-disabled` is used only for disabled controls, which WCAG exempts.
- Hand check: an `<img>` without `alt` in the top bar fails the test with `image-alt (critical)` per surface; `frame.ts` restored.
- `axe-core` ^4.14.1 added to devDependencies (already locked through `@axe-core/playwright`).
- `npm run lint`, `npm test` (86 files, 1515 passed) and `npm run build` green.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Evidence | Route |
|---|---|---|---|---|---|
| 1 | blind, edge, gap | The popover scan never opens the popover; its guard always passes | medium | `terms.ts` opens on `focusin`/`mouseover` only, and `.term-popover` is always in the DOM | patch: focus the term, require `#term-popover:not([hidden])`, assert Esc hides it |
| 2 | blind | Most scans do not check their surface is on screen | medium | only popover and debrief had a check | patch: `scan` requires each surface's own selector and names it |
| 3 | edge | Pins by rule id only; a new node under a pinned rule passes | medium | ids were de-duplicated per surface | patch: pinned as rule + element |
| 4 | gap (other) | Keyboard row 5 says Enter/Space opens a term | medium | the popover opens on focus; no key handler | patch: "Tab to a dotted term opens its popover" |
| 5 | blind | Lockfile lacks an axe-core entry | false | `node_modules/axe-core` 4.14.1 with `resolved` and `integrity` is in the lock (from `@axe-core/playwright`) | reject |
| 6 | blind | No `settle()` before scans | low | rendering is synchronous, but direct fix | patch: `scan` awaits `settle()` |
| 7 | blind | No explicit timeout | low | runs in about 3 s; direct fix | patch: 30 s |
| 8 | blind | Plan understates what the test enforces | low | the exact pin also fails on new or fixed moderate findings | patch: wording |
| 9 | blind | No 200 % zoom check; `region` reason untested below 1024 px | low | the frame swaps to the notice | patch: keyboard row 10, screen-reader row 6 |
| 10 | blind | `landmark-unique` deferral not tracked | low | only the plan named it | patch: open item in issues.md |
| 11 | blind | `?ramme` unexplained | low | direct fix | patch |
| 12 | blind | Gold threshold in the bubble unclear; bubble edge vs scene | false | gold is the "who" text, checked at 4.5:1 in the text list; the edge is decoration | reject |
| 13 | blind | Cleanup incomplete | low | one test; direct fix | patch: body and `found` cleared after each |
| 14 | blind | Reduced motion, skip link and popover name not in the screen-reader table | low | reduced motion is in "3D card" row 8; skip link is keyboard row 2 | reject |
| 15 | edge | `incomplete` axe results dropped | low | in jsdom mostly `color-contrast` (off); pinning them adds noise | reject |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npx vitest run src/ui/a11y.test.ts src/styles.test.ts` -- expected: passes
- `cd FraTomtTilTak/app && npm run lint && npm test && npm run build` -- expected: all green
