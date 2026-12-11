---
title: 'R1 follow-up F11: the four learning goals at the start, and findable later'
type: 'feature'
created: '2026-12-11'
status: 'done'
baseline_commit: 'cb612eb808687148800e080f56ea20129332d761'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Manual test round 1 (story 6.3, Trond, 2026-12-11, follow-up F11): the debrief's conclusion names the four learning goals (R28, PRD §4.10), but the game never presents them at the start, so the student meets them for the first time when being judged on them.

**Approach:** Put the four goals, with the debrief's exact names and one short "what you practise" line each, into one shared content source. Show them in the site-office meeting from its first line, and add a "Læringsmål" button in the top bar that opens them in a dialog at any time, in every stage. The debrief takes its goal names from the same source.

**Decisions (approved in advance by Trond, 2026-12-11; recommended option chosen at each checkpoint):**
- The goals show inside the meeting surface, under the client's lines and buttons, from line 1 — not as an extra screen after the difficulty choice. The start screen and its difficulty choice stay as they are.
- Reachable later through a top-bar button "Læringsmål" beside "Beslutningslogg", opening a dialog with "Lukk" (same layer, scrim, Esc and focus return as the decision log). It is opened on demand only; nothing opens by itself.
- Names are the debrief's ("Tid koster penger", "Ressurser har grenser", "Risiko kan styres", "KI-råd bør veies"); the practise lines are new text in the same voice.

## Boundaries & Constraints

**Always:** Norwegian, "du", no exclamation marks, facts not blame (AD-16, UX-DR29). Goal order is R28's / PRD §4.10's: time, resources, risk, ai. All student-facing text lives in `src/content`. "Hopp over" and "Neste"/"Gå til Konsept" behave exactly as before.

**Never:** Do not restyle or restructure the debrief (other agents own F9/F10/F12); the only debrief change is that `GOAL_TEXT` reads `name`/`inline` from the shared source with unchanged strings. No change to the start screen, difficulty choice, engine, `.logs/`, `sprint-status.yaml`, `epics.md`, `prd.md` or `02. Arkiv/`. No modal that opens without the student asking.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Meeting opens | Start pressed (any difficulty) | Meeting shows line 1 and the goals block (title, intro, four goals in order, pointer to the top-bar button) | N/A |
| Skip | "Hopp over" on line 1 | Konsept opens as before; "Læringsmål" in the top bar still opens the goals | N/A |
| Reopen | "Læringsmål" in stage 1, 2 or 3 | Dialog with the same four names and lines; Lukk or Esc closes and focus returns to the button | Another dialog open: frame is inert, button cannot be pressed |
| Debrief | Any finished run | Conclusion text unchanged (same names, same inline words) | N/A |

</frozen-after-approval>

## Code Map

- `app/src/content/debriefClose.ts` -- `GOAL_TEXT` (name, inline, next) used by the conclusion; change only so `name`/`inline` come from the new source.
- `app/src/engine/debrief/goals.ts` -- `GoalId` type; read only.
- `app/src/content/meeting.ts`, `app/src/ui/surfaces/meeting.ts` -- meeting text and HTML; `meetingHtml` is mounted once per opening, then only `[data-region="meeting-lines"]` and the primary label change (keep that).
- `app/src/content/frame.ts` (`DECISION_LOG`), `app/src/ui/frame.ts` `frameHtml` `.top-bar-tools` -- where the new button goes.
- `app/src/ui/surfaces/decisionLog.ts` -- dialog HTML pattern (scrim, `role="dialog"`, `aria-labelledby`, action row) to copy.
- `app/src/ui/app.ts` -- `handlers.log`/`closeLog` with `openDialog`/`closeDialog` (~l.1006): add `goals`/`closeGoals` the same way.
- `app/src/styles.css` -- `.meeting*` (~l.1045), `.log-button` (~l.304), `.dialog-layer .dialog` (~l.1716).
- Tests: `ui/app.test.ts` (top bar), `ui/app.flow.test.ts` (start→debrief), `ui/a11y.test.ts` (axe with dialogs), `ui/surfaces/debriefClose.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/content/goals.ts` -- new: `LEARNING_GOALS: Record<GoalId, {name, inline, practise}>` in R28 order, `GOAL_ORDER`, and `GOALS` UI strings (button, title, intro, pointer, close) -- one source for start and end.
- [x] `app/src/content/debriefClose.ts` -- `GOAL_TEXT.*.name/inline` from `LEARNING_GOALS` -- start and end match by construction.
- [x] `app/src/ui/surfaces/goals.ts` -- new: `goalsListHtml()`, `meetingGoalsHtml()` (section with heading), `goalsDialogHtml()`.
- [x] `app/src/ui/surfaces/meeting.ts` -- append the goals section after the action row.
- [x] `app/src/ui/frame.ts` -- "Læringsmål" button (`data-action="goals"`, class `log-button`) before "Beslutningslogg".
- [x] `app/src/ui/app.ts` -- `goals` opens the dialog starting on `closeGoals`, opener the top-bar button; `closeGoals` closes with focus return.
- [x] `app/src/styles.css` -- goals block in the meeting (sunken card, list) and dialog list spacing.
- [x] Tests -- content test (four goals, order, names equal `GOAL_TEXT`), meeting surface test, app test (meeting shows goals; skip then top-bar dialog; Esc/Lukk returns focus; works in debrief), flow test asserts goals in the meeting and opens/closes the dialog once, a11y test runs axe with the goals dialog open.

**Acceptance Criteria:**
- Given a new playthrough on any difficulty, when the meeting opens, then the four goal names show in R28 order with their practise lines, before any "Neste".
- Given the student pressed "Hopp over", when they press "Læringsmål" in any stage, then the same four goals show, and Lukk/Esc closes the dialog with focus back on the button.
- Given any finished run, when the conclusion renders, then its text is identical to before this change.

## Implementation Notes

- Checkpoint 1 (spec, ~1.6k tokens, kept whole: one goal across content, meeting, top bar): "Approve and continue", approved in advance by Trond, 2026-12-11.
- Implemented directly in this session (no implementation subagent). New: `content/goals.ts`, `ui/surfaces/goals.ts`, `ui/app.goals.test.ts`. Changed: `content/debriefClose.ts` (names only), `ui/surfaces/meeting.ts`, `ui/frame.ts`, `ui/app.ts`, `styles.css`, `ui/app.flow.test.ts`, `ui/a11y.test.ts`.
- Term marks: the meeting block is in the form card, so `markCards` marks its terms as on every card; the dialog is marked by `openDialog`.
- After review: the time goal's practise line quotes the S14 weekly figure (same as the debrief advice); intro says "hvilke av dem du bommet på".
- Not checked in a browser: the top bar's extra button at narrow desktop widths (jsdom has no layout).

## Spec Change Log

## Review Triage Log

| # | Finding | Verdict | Evidence / route |
|---|---------|---------|------------------|
| 1 | Goals dialog has no max-height/scroll (edge, blind) | low | Real on short viewports; patched: `.dialog-goals` max-height + overflow. |
| 2 | Terms marked in dialog but not in meeting block (edge) | false | `markCards` covers the `form` region the meeting lives in (app.ts ~l.803, called at ~l.536). |
| 3 | Meeting block not a "sunken card" as spec says (edge) | low | Patched: `background: var(--surface-sunken)`. |
| 4 | No app test opens goals in debrief (edge) | low | a11y.test opens it in the debrief and `scan` fails if `.dialog-goals` is absent; rejected. |
| 5 | No direct meeting surface unit test (edge) | low | App-level tests assert the rendered block on all difficulties; rejected. |
| 6 | Only the four-missed conclusion pinned (edge) | low | Names/inline strings unchanged and pinned literally; other shapes covered by existing debriefClose tests; rejected. |
| 7 | Spec missing from diff / no tracking (blind) | false | Spec is untracked in the worktree and committed with the change; tracking files are out of scope by instruction. |
| 8 | `practise` and debrief `next` texts may drift (blind) | low | Different purposes (practise vs advice); rejected. |
| 9 | Time goal start text lacks the S14 figure (blind) | low | Patched: practise uses `formatNokAsMnok(params.S14.value)`; tested. |
| 10 | One-source test is tautological (blind) | medium | Patched: asserts literal names for both records and key sets against `GOAL_ORDER`. |
| 11 | Test title claims "du" form check (blind) | low | Patched: title no longer claims it. |
| 12 | Button reuses `log-button` class (blind) | low | Only rule beyond look is `[aria-disabled]`, never set on it; rejected. |
| 13 | Stale dialog doc comments (blind) | low | Patched `openDialog`/`closeDialog` docs. |
| 14 | Uneven CSS for goals parts (blind) | false | `.dialog-layer .dialog p` already zeroes intro margin; `.goals-later` only exists in the meeting. |
| 15 | Block below the buttons may be missed (blind) | low | Placement is a frozen decision (under lines and buttons); rejected. |
| 16 | Dialog during stage 2 does not pause the run (blind, verification) | medium | Pre-existing (decision log); deferred to deferred-work.md. |
| 17 | No `aria-haspopup` on top-bar dialog buttons (blind) | low | Pre-existing pattern on the log button; rejected. |
| 18 | Intro wording "valgene dine bommet på" (blind) | low | Patched to "du bommet på", matching the conclusion. |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test` -- expected: all tests pass
- `cd FraTomtTilTak/app && npm run lint && npm run typecheck` (or the scripts `package.json` defines) -- expected: no errors
