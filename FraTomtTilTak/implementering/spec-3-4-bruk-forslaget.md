---
title: 'Story 3.4: "Bruk forslaget"'
type: 'feature'
created: '2026-12-06'
status: 'done'
baseline_commit: 'f472874b3d977b045be269871035ebb18d9de184'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** In Tidsplan the student types six durations by hand. Rådgiver's *Forslag* (story 3.3) names the reference durations, but nothing lets the student take them, and the log never records that a suggestion was followed (FR-9, R12, R27).

**Approach:** A "Bruk forslaget" button on each main part and one "Bruk alle forslag" button in the Tidsplan form. Pressing one dispatches a new command that fills the field(s) with the R12 reference duration and writes a log entry marking the suggestion as followed. The field stays editable, and the row shows where the value came from.

## Boundaries & Constraints

**Always:**
- **Buttons:** in the Tidsplan form, not in the adviser window. Each part row: "Bruk forslaget", labelled with the part and the suggested weeks for screen readers. Above or below the six rows: "Bruk alle forslag". Keyboard reachable; disabled (`aria-disabled`, focusable) after approval, like the other plan controls.
- **Command:** `useSuggestion { at, parts: Part[] }` (one part, or all six in R6 order). `reduce` sets each part's estimate to `referenceDurations(concept)[part]` (the same values `suggest(state,'tidsplan')` returns) and appends one log entry. The UI dispatches it; no adviser code issues a command (AD-10).
- **Log:** new `LogEntry` kind `suggestionFollowed` with `at`, `step: 'tidsplan'`, `parts`, `choice` (the draft after), `recommendation` (ruleId `R12` and the suggested weeks per part) and `warnings: []`. Refused after approval like every plan command.
- **Field and basis:** the field gets the value, keeps focus where the student was (the button keeps focus), and stays editable. A row whose value equals the suggestion it took shows a short note, e.g. "Fra Rådgivers forslag (referanse 8 uker)"; once the student types another value, the note goes. The note text says the basis in words (no rule id).
- Gantt, consequence table, key figures and warnings update as for a typed value (same render path); an R9 warning on that part closes.
- Text only in `src/content`; no re-render of mounted inputs other than writing the new value into the filled field(s).

**Never:**
- No change to `suggest()`, `warn()` or any rule; no suggestion buttons on other steps (FR-9 is Tidsplan only).
- No milestone, reserve or response filling; no free text or chips (3.5, 3.6).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| One part | 7 floors steel, press frame's button | frame field = 8; note shown; one `suggestionFollowed` entry with parts `[frame]`, recommendation 8 | N/A |
| All | press "Bruk alle forslag" on an empty schedule | all six fields = R6 reference (12, 13, 8, 10, 10, 5 at 7 floors steel); one entry with all six parts; "Neste" enabled | N/A |
| Overwrite | frame typed 3 (R9 open), press frame's button | field = 8; R9 for frame closes; count drops | N/A |
| Edit after | press, then type 9 | value 9 committed as usual; note gone | N/A |
| After approval | locked plan, Tidsplan reopened | buttons disabled; command refused, state unchanged | refused by `reduce` |
| Focus | press with keyboard | focus stays on the button; no message posted in the window | N/A |

</frozen-after-approval>

## Code Map

- `engine/playthrough.ts:47-64` `LogEntry` (`recommendation: null` on both kinds) -- add the `suggestionFollowed` kind; :80-92 `Command` -- add `useSuggestion`; `reduce` -- new case next to `setDuration`; refuse after approval as the other plan commands do.
- `engine/concept.ts` `referenceDurations`, `PARTS`; `engine/adviser/suggest.ts` `suggest(state,'tidsplan')` gives the same weeks (assert equality in a test).
- `ui/surfaces/schedule.ts:28, 52-55` -- `SCHEDULE_IDS.field(part)`, duration row markup (`data-input="duration"`); add the button per row (`data-action="useSuggestion" data-part`) and the "Bruk alle forslag" button; a note slot per row (`data-region`).
- `ui/app.ts` -- `onAction` handlers; the duration commit path (`commitDuration`/`renderSchedule`) for how a value is written into a mounted field without re-mounting; `READ_ONLY_ACTIONS` :108 and `applyReadOnly` for disabling after approval.
- `content/schedule.ts` -- button labels, accessible names, the basis note; reuse `PART_NAME`, `formatWeeks`.
- `ui/text.test.ts` -- the UI string scan must stay green.
- Tests: `engine/playthrough.test.ts` (command, log entry, refused after approval), `ui/app.test.ts` (one jsdom flow per I/O row), `content/schedule.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `engine/playthrough.ts` + test -- `useSuggestion` command and `suggestionFollowed` log entry.
- [x] `content/schedule.ts` + test -- labels and the basis note.
- [x] `ui/surfaces/schedule.ts`, `ui/app.ts`, `styles.css` -- buttons, handler, value write, note, read-only.
- [x] `ui/app.test.ts` -- one flow per I/O row.

**Acceptance Criteria:**
- Given a used suggestion, when the log is read, then it has a `suggestionFollowed` entry and the command came from the UI handler, not from `engine/adviser`.
- Given `npm test`, `npm run build`, `npm run lint`, then all pass.

## Implementation Notes

- Built on `feat/3-4-bruk-forslaget` from `main` (`f472874`).
- Engine: `useSuggestion { at, parts }` fills the R12 reference for each part that differs from it (R6 order, duplicates dropped) and logs one `suggestionFollowed` entry; a press that changes nothing returns `state`. An unknown part throws; refused after approval like every command.
- UI: a "Bruk forslaget" button per Tidsplan row and "Bruk alle forslag" under the rows (`data-part="all"`); the handler writes only the filled fields, focus stays on the button. The basis note is derived from the log: it shows while the estimate equals both the weeks it took and the current reference. `useSuggestion` is in `READ_ONLY_ACTIONS`.
- The 4-column row template is scoped to the Tidsplan rows; the reserve rows in Risiko keep three columns.
- Not done: the manual `npm run dev` check.
- Verified 2026-12-06: `npm test` 859 passed, 58 todo (49 files); `npm run build` and `npm run lint` clean.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | edge | The 4-column row template also hits the reserve rows in Risiko (three children) | medium | patch | True: `.duration-row` is shared by `risk.ts`; the reserve rows got an empty track. Scoped to the Tidsplan rows. |
| 2 | blind, edge, verification-gap | The basis note keeps an old reference after the concept changes | low | patch | True: `setFloors`/`setSystem` keep estimates, so the note could say "referanse 8" while the reference is 9. Note now also requires the current reference; tested. |
| 3 | blind, edge | A repeat press logs another `suggestionFollowed` though nothing changed | low | patch | True; parts that already hold their reference are skipped, and nothing left returns `state`. Tested. |
| 4 | blind, edge, verification-gap | The note returns when the student types the suggested value back by hand | low | reject | Typed edits are not logged, so the source cannot be told apart; the value then does equal the current reference, so the note is still true. |
| 5 | blind | `warnings: []` on the new entry; a warning opened by "Bruk alle forslag" is logged at the next step leave | low | reject | Per the frozen spec; the warning is still logged exactly once (`firstTime`), at the next commit point. |
| 6 | blind | A Varsel can be posted when "Bruk alle forslag" opens a warning | false | reject | Intended: warnings update as for a typed value (spec); "no message" in the focus row is for a press that opens none. |
| 7 | blind | No screen-reader feedback after a press | low | reject | The consequence region already announces the changed figures politely (story 2.6). |
| 8 | blind | `allLabel` has no figures and says "seks" | low | reject | Each row's button names its weeks; the six parts are fixed (R6). |
| 9 | blind | No rule below 1280 px for the extra column | false | reject | Below 1280 px the desktop notice shows instead (epic 2 context). |
| 10 | blind | Spec/sprint status disagree; line references stale; empty sections | false | reject | Status syncs at presentation; references are planning aids; notes are written at the end. |
| 11 | blind | Tests copy `PARTS` order and hard-code the six weeks | low | reject | The hard-coded weeks are the golden values from example (a); the engine test checks them against `suggest()`. |
| 12 | blind | Dead empty-parts guard in the handler; duplicate parts not tested | low | reject | Harmless guard; the reducer's `PARTS.filter` removes duplicates. |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test && npm run build && npm run lint` -- expected: all pass.

**Manual checks:**
- `npm run dev`: Tidsplan → press one "Bruk forslaget", then "Bruk alle forslag", edit one value; check Gantt, note, count and focus.
