---
title: 'Fix: six small code fixes before hand-over'
type: 'bugfix'
created: '2026-12-11'
status: 'done'
route: 'dispatch'
baseline_commit: '7ba7b3d65a7819c6e11c49c473ad3659f22bf43e'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Six entries in `deferred-work.md` are owned by Oskar, with the target "an own PR before hand-over (story 6.6)". Oskar asked for all six in one PR (2026-12-11):
1. `THREE.PCFSoftShadowMap` is deprecated in three 0.186 and logs a warning. three already falls back to `PCFShadowMap`.
2. An adviser turn over 2000 characters (the server's `historyChars`) in the history makes the server reject the next question with 400.
3. The reason for a prepared answer (`fallbackLine`) never reaches the student.
4. axe `region`: `.desktop-notice` sits outside all landmarks.
5. If the window narrows below 1024 px while the approval dialog is open and then widens again, focus is left on `body` behind an inert frame.
6. axe `landmark-unique`: in stage 2, the consequence card and the `.events-so-far` section inside it are both named "Hendelser så langt".

**Approach:** One fix each, with tests:
1. Use `PCFShadowMap`. This removes the warning and changes nothing on screen.
2. Cut the adviser text kept for the history to the server's limit.
3. Under a prepared answer that the live path fell back to (timeout, unavailable, limit or guard), show `fallbackLine`'s one line. With no key there is no line: the header caption already says "Forberedte svar". **Decision (Oskar, 2026-12-11): show the line, as PRD FR-17 says.** This replaces story 3.9's "no fallback reason is shown".
4. Put the notice in a labelled region.
5. When the window widens while a dialog is open and focus is outside it, return focus to the dialog's first button.
6. Make the inner list a plain block.

The pins in `a11y.test.ts` and the "not fixed" table in the manual test plan go.

## Boundaries & Constraints

**Always:**
- Texts stay in `content/` (AD-16).
- No engine change.
- Every fix gets a test that fails without it.

**Never:**
- No visual change from the shadow fix.
- No error wording shown to the student (EXPERIENCE "No key / model call failed").
- No change to the server's limits.

</frozen-after-approval>

## Code Map

- `app/src/landing3d.ts:32`, `ui/scene/view3d.ts:104`, `ui/walk/run.ts:154` -- the shadow type. `architecture.test.ts` has `srcFiles` to scan.
- `app/src/ai/contract.ts` `CLIENT_LIMITS` -- no `historyChars` yet. Server: `api/_lib/contract.js` `LIMITS.historyChars` 2000. Parity test: `api/_lib/contract.test.js`.
- `app/src/ui/adviser.ts` `remember`, `preparedReply`, `askModel` -- history, and the fallback that drops `answer.reason`/`why`.
- `app/src/content/adviser.ts` `fallbackLine`; `ai/ask.ts:160` sets `why`; `ui/store.ts` `AdviserMessage` (`svar`, `steer`); `ui/adviserWindow.ts` `adviserMessageHtml`. Tests: `app.adviser.test.ts` fallbacks (`it.each`, timeout), `app.edgeFlows.test.ts` "a port that fails or times out" (byte-identical to no key).
- `app/src/ui/frame.ts:153`, `ui/surfaces/start.ts:19` -- the notice markup; `content/frame.ts` `DESKTOP_NOTICE`.
- `app/src/ui/app.ts` `openDialog`/`closeDialog` (about line 935) -- add and remove a `resize` listener there, like `onDialogKey`.
- `app/src/ui/surfaces/execution.ts:181` `eventsSoFarHtml` -- `<section aria-labelledby>` inside the card, whose `aria-label` is set in `app.ts:597`.
- `app/src/ui/a11y.test.ts` `NOTICE`, `TWICE`, `SURFACES` pins; `app/docs/manual-test-plan.md` "Findings not fixed" table (PR #136 edits the same file).

## Tasks & Acceptance

**Execution:**
- [x] shadow type in the three files, plus an `architecture.test.ts` guard.
- [x] `CLIENT_LIMITS.historyChars`, the cut in `remember`, the parity test and an app test.
- [x] `store.ts` `svar`/`steer` get `why?: FallbackReason`; `adviser.ts` passes the reason (not `offline`; `unavailable` on a throw); `adviserWindow.ts` renders the line; `styles.css`. Tests: `app.adviser.test.ts` and the 6.2 port tests expect the line.
- [x] `frame.ts`, `start.ts`: the notice is a `<section>` with an `aria-label` from `content/frame.ts`.
- [x] `app.ts`: a resize while a dialog is open, at desktop width and with focus outside the dialog, focuses its first button. Plus a test.
- [x] `execution.ts`: the inner `section` becomes a `div`.
- [x] `a11y.test.ts`: the pins go. `manual-test-plan.md`: the table goes.

**Acceptance Criteria:**
- Given any surface, when axe runs, then there are no `region` or `landmark-unique` findings.
- Given the approval dialog open and focus on `body`, when the window widens to 1024 px or more, then focus is on "Gå tilbake".
- Given a live question that times out, when the reply shows, then it is the no-key prepared answer plus `fallbackLine.timeout` on one line.
- Given an adviser answer over 2000 characters, when the next question is sent, then its history turn holds 2000 characters.

## Implementation Notes

- Fix 3 conflicted with story 3.9, which decided against the reason line that FR-17 asks for. Oskar chose FR-17 (2026-12-11).
- All six done (2026-12-11). Every new or changed test was checked to fail with its fix taken out.
- Fix 3: the reason line (`.adviser-message-why`) sits between the text and the "Grunnlag" line, so the basis stays last. Besides `askModel`, the direct path also passes `limit` when the model is live but the calls are used (FR-17: "after 20 calls ... told why in one line"); without that branch `limit` would only show in a race.
- Fix 5: it focuses the button the dialog opened on ("Gå tilbake", the AC), not the first in DOM order ("Godkjenn").
- `npm run lint` reports 4 format errors in untouched files (`api/adviser/index.js`, `status.js`, `assets/icons/generate.mjs`, `manifest.json`): CRLF in this Windows worktree, LF in the index. Not from this change.

## Review Triage Log

Three reviewers (Blind Hunter, Edge Case Hunter, Verification Gap), 2026-12-11.

- **Patched:** "Språkmodellen svarer ikke" read as error wording → now "er opptatt", and `svarer ikke` is back in the test's forbidden list.
- **Patched:** EXPERIENCE.md "No key / model call failed" still said no reason shows → it now records the FR-17 decision.
- **Patched:** the five deferred-work entries were still open → marked resolved. `landmark-unique` has no entry of its own.
- **Patched:** the 1024 px check used `innerWidth`, which can disagree with the CSS media query at fractional zoom → `matchMedia` first.
- **Patched:** cutting the history could split an emoji → a trailing lone high surrogate is dropped, with a test.
- **Patched:** the `id="events-so-far-title"` left unused → removed.
- **Deferred:** manual test plan rows for the reason line and the dialog focus → story 6.3 (PR #136), in deferred-work.md.
- **Rejected:** the limit line repeating after 20 calls (rare, would need new state).
- **Rejected:** the region and its heading sharing a name.
- **Rejected:** the resize test covering only the approval dialog (one dialog shares the code).
- **Rejected:** axe not scanning the reason line (same colour pair as the basis line).
- **Rejected:** test cleanup on failure.
- **False:** the "removed" naming for PCFSoftShadowMap; three's own warning says it.
- **False:** focus jumping on unrelated resizes; focus outside an open modal is the bug.

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build` -- expected: all pass.
