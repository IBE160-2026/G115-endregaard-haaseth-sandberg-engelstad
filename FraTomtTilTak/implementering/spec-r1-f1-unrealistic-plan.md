---
title: 'R1 F1: say plainly at Legg frem when the schedule as a whole is unrealistic'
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

**Problem:** Manual test round 1 (story 6.3, follow-up F1): a plan of about 5 weeks against target week 67 can be approved. The approval dialog lists one R9 line per part, but nothing says that the schedule as a whole cannot hold, so the student approves without noticing.

**Approach:** The engine gets one pure function that compares the sum of the student's six estimates (R6) with the sum of the reference durations (R6 on R5), using the existing R9 test (`estimateWarning`, S25) on the totals, and reports both totals only when the estimate total is too far below. The approval dialog and the Legg frem step show one yellow InfoBar above the rest with those two engine figures. Approval stays possible (FR-13).

**Decisions (approved in advance by Trond, 2026-12-11; recommended option taken at each checkpoint):**
- Wording, in the game's voice (fact with its cause, numbers, no blame, no "urealistisk" per EXPERIENCE.md Voice and Tone): lead "Tidsplanen holder neppe." text "Anslagene dine gir {N uker} til sammen, referanseverdiene gir {M uker}."
- It is a headline, not a new warning record: it can only show when at least one R9 warning is open (if every part is within S25 % of its reference, so is the sum), and those R9 warnings are already logged (FR-15). No new decision-log row, no change to the top-bar warning count.
- Only "far below" shows. A total far above the references already shows as the FR-13 week warning when it misses the target.

## Boundaries & Constraints

**Always:** Every figure comes from the engine (`totalWeeks`, `referenceDurations`, `estimateWarning`, S25). Deterministic: same draft, same headline (FR-15). Approval stays allowed (FR-13). Engine returns numbers only, text lives in `content/` (AD-10). Reuse `warningInfobarHtml`.

**Never:** No new thresholds or figures. No change to `warn()`, the decision log, `sprint-status.yaml`, `epics.md`, `prd.md`, `.logs/`, `02. Arkiv/`. No other R1 follow-up.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Far below | All six estimates filled, sum more than S25 % below the reference sum | `{ estimate, reference }`; dialog and Legg frem show the InfoBar; approval still works | N/A |
| Within | Sum within S25 % (even if one part warns) | `null`; no headline | N/A |
| Far above | Sum more than S25 % above | `null` | N/A |
| Incomplete | Any estimate null | `null` | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/concept.ts` -- `PARTS`, `referenceDurations`, `totalWeeks` (R6), `estimateWarning` (R9, S25): reuse, do not change.
- `app/src/engine/adviser/warn.ts` -- R9 per part and `warn()`; add the new pure export next to it, deep-frozen like the records. Do not change `warn()`.
- `app/src/content/present.ts` -- `PRESENT`, `APPROVAL`, `warningText`: add the headline text (uses `formatWeeks`).
- `app/src/ui/surfaces/present.ts` -- `presentHtml` and `approvalDialogHtml`: show the headline.
- `app/src/ui/surfaces/concept.ts` -- `warningInfobarHtml({lead,text})`: reuse.
- `app/src/styles.css` -- `.app-frame .infobar*` rules; the dialog is in `.dialog-layer`, outside `.app-frame`, so the selectors must also cover it.
- Tests: `engine/adviser/warn.test.ts`, `content/present.test.ts`, `ui/app.leggFrem.test.ts` (has a `leggFrem(weeks)` helper).

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/adviser/warn.ts` -- add `unrealisticSchedule(state)`: `null` unless all estimates are filled and the estimate total is below the reference total and `estimateWarning(total, referenceTotal)` holds; else frozen `{ estimate, reference }` -- the engine owns the figures.
- [x] `app/src/content/present.ts` -- add `UNREALISTIC = { lead, text(estimate, reference) }` -- text in content.
- [x] `app/src/ui/surfaces/present.ts` -- in the dialog, the InfoBar right after the title (before the lock line); in Legg frem, after the client line and before the summary table, while not approved -- prominent, one line.
- [x] `app/src/styles.css` -- let the InfoBar rules apply inside `.dialog-layer` -- the dialog sits outside `.app-frame`.
- [x] Tests -- engine matrix rows; content text; app flow: a 1-week-per-part plan shows the headline in Legg frem and the dialog and can still be approved; the default plan shows none.

**Acceptance Criteria:**
- Given a complete plan whose estimates sum far below the references, when the student opens the approval dialog, then the first thing under the title is "Tidsplanen holder neppe. Anslagene dine gir N uker til sammen, referanseverdiene gir M uker." with N and M from the engine, and "Godkjenn planen" still approves.
- Given the same plan, when Legg frem is shown before approval, then the same InfoBar shows above the summary.

## Implementation Notes

The checkpoints were approved in advance by Trond, 2026-12-11; the recommended option was taken at each one. The code was written straight from this spec, without an implementation subagent.

- `engine/adviser/warn.ts`: `unrealisticSchedule`. S25 is 20 % (`params.ts`), not 25 %, so the tests read it from `params`.
- `content/present.ts`: `UNREALISTIC`.
- `ui/surfaces/present.ts`: `unrealisticHtml`. On Legg frem it sits in a live `present-alert` region. In the dialog it comes right after the title and is part of `aria-describedby`.
- `styles.css`: the InfoBar rules also cover `.dialog-layer`.
- Verification: vitest ran 96 files and 1710 tests, all passing. Lint and `tsc --noEmit` are clean.

## Spec Change Log

## Review Triage Log

| # | Source | Finding | Verdict | Route / evidence |
|---|--------|---------|---------|------------------|
| 1 | blind, edge, verification | The dialog's `aria-describedby` leaves out the headline | medium | patch: the headline has id `approval-unrealistic`, and that id is in `aria-describedby` when the headline shows. A test covers it. |
| 2 | blind, verification | `present-alert` has no `aria-live`, unlike the other step alerts | low | patch: `aria-live="polite"` added |
| 3 | blind | The UI test takes its figures from the function under test | low | patch: the test now gets the reference from `totalWeeks(referenceDurations(concept))` |
| 4 | blind | The content test does not check the lead or the singular | low | patch: the lead and the text are both checked against the forbidden patterns, and "1 uke" is asserted |
| 5 | blind | The `.dialog-layer` CSS has no `.infobar-error` rule | low | rejected: the dialog never shows a red InfoBar, and the extra rules would serve a case nobody meets |
| 6 | blind | The headline shows only at Legg frem, not on Tidsplan | low | rejected: the intent names only the dialog and the Legg frem summary. Left as an open point for the group. |
| 7 | blind | The determinism test proves nothing | low | patch: replaced with "reference durations give no headline" (the `estimate >= reference` branch) |
| 8 | blind | The cast can crash Legg frem on bad estimates | false | `presentHtml` already calls `derive`, which runs `planWeek`/`totalWeeks` on the same estimates, and the reducer validates them. Nothing new can throw. |

## Verification

**Commands:**
- `npm test` in `FraTomtTilTak/app` -- expected: all pass
- `npm run lint` and `npx tsc --noEmit` in `FraTomtTilTak/app` -- expected: clean
