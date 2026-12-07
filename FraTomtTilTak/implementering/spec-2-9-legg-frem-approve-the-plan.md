---
title: 'Story 2.9: Legg frem: approve the plan'
type: 'feature'
created: '2026-12-06'
status: 'done'
baseline_commit: '29e1474b4bbf81eb5ff7966dc96c0f94345dc5f1'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Legg frem is only a heading. The student never sees the whole plan against the targets and cannot approve it, so the plan is never locked as the baseline stage 2 and the debrief measure (FR-13).

**Approach:** A Legg frem surface in the site-office look of the meeting: concept, Gantt, plan cost and finish week (with reserve) against the targets with R29 band badges, risk exposure, reserve and milestones. "Godkjenn planen" opens the one modal dialog (open warnings listed, "Planen låses som utgangspunkt for byggingen.", buttons "Godkjenn planen" / "Gå tilbake", focus on "Gå tilbake", Esc closes). Confirming dispatches `approvePlan`; stage 1 then becomes read-only. A zoning breach blocks approval with the reason visible.

## Decisions (Elisabeth, 2026-12-06)

1. **`?ramme` stays** until stage 2 exists: the published site keeps the landing page; the game stays behind `?ramme`. The comment in `app.ts` is updated to say Epic 4 removes it.
2. **Gantt on Legg frem:** small, in the summary in the form column; the 3D card stays in the right column, so the whole plan and the building show together.

## Boundaries & Constraints

**Always:** Figures from `derive` (`plan`, `bands`, `targets`, `exposure`, `milestones`, `warnings`, `canApprove`); text in `src/content`; status never by colour alone. The dialog traps focus, returns it to "Godkjenn planen" on close, sits over a 40 % scrim with the dialog shadow, and is the only modal. A missed target only warns. After approval: every stage 1 input is disabled (`disabled`), primaries read-only (`aria-disabled`), the rail still opens done steps to look at, Legg frem says the plan is approved, and the leave prompt stays on. `reduce` already refuses plan commands after approval.

**Never:** No adviser *Vurdering* or *Varsel* (Epic 3), no stage 2 (Epic 4), no download of the log, no changes to `reduce` or the bands.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Opens | complete plan, 5 cast | concept line, Gantt, cost and week "plan / mål" with band badges, exposure, reserve, milestones | N/A |
| Missed target | plan over 171 MNOK or week 67 | its band *Litt over* / *Klart over*; "Godkjenn planen" enabled | N/A |
| Dialog | press "Godkjenn planen" | dialog opens, focus on "Gå tilbake", open warnings listed (or none) | N/A |
| Back | "Gå tilbake" or Esc | dialog closes, focus on "Godkjenn planen", nothing logged | N/A |
| Approve | confirm in the dialog | `approvePlan` logged with open warnings; Legg frem shows "Planen er godkjent"; fields on every step disabled | N/A |
| Breach | a state with 8 floors given to the Legg frem surface (the rail and Konsept already keep the student out) | "Godkjenn planen" `aria-disabled` with the breach reason; no dialog | N/A |
| Before approval | rail to Konsept | opens with values kept, editable | N/A |
| After approval | rail to Tidsplan | opens with values, every field disabled, Neste read-only | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/derive.ts` -- read: `plan`, `bands`, `targets`, `exposure`, `milestones`, `warnings`, `breaches`, `canApprove`. `playthrough.ts` `approvePlan` unchanged.
- `app/src/content/present.ts` (new) -- labels, `WARNING_TEXT(code, figures)` for the four `WarningCode`s, dialog texts, approved text.
- `app/src/ui/surfaces/present.ts` (new) -- summary HTML; dialog HTML. Reuse `gantt.ts` (`ganttSvgHtml` / shell), `MILESTONE_NAME`, `exposureText`, `BAND_CLASS`, `concept.ts` `blockedReason`.
- `app/src/ui/surfaces/schedule.ts` `placeholderHtml` -- no step left; remove it.
- `app/src/ui/app.ts` -- surface for `leggFrem`, `approve` / `confirmApprove` / `cancelApprove` handlers, focus trap and Esc, read-only pass after each mount when `approved`, the Gantt in the summary (decision 2); only the `?ramme` comment changes (decision 1).
- `app/src/ui/frame.ts` -- a dialog region (`data-region="dialog"`) outside the main grid.
- `app/src/styles.css`, `app/src/ui/app.test.ts`, `app/docs/manual-test-plan.md`.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/content/present.ts` + test -- texts.
- [x] `app/src/ui/surfaces/present.ts` -- summary and dialog.
- [x] `app/src/ui/frame.ts`, `app/src/ui/app.ts` -- dialog region, handlers, focus, read-only, `?ramme` comment.
- [x] `app/src/styles.css` -- summary, site-office look, dialog and scrim.
- [x] `app/src/ui/app.test.ts` -- jsdom cases for every I/O matrix row.
- [x] `app/docs/manual-test-plan.md` -- Legg frem rows.

**Acceptance Criteria:**
- Given an approved playthrough, when any stage 1 control is used, then the state is unchanged.
- Given `npm test`, `npm run build` and `npm run lint` (CI), then all pass.

## Implementation Notes

- Implemented in the session on `feat/2-9-legg-frem` (from `chore/sprint-status-2-8-done`, `29e1474`).
- Content `content/present.ts`: summary labels, dialog texts, `warningText` for the four `WarningCode`s with figures.
- Surface `ui/surfaces/present.ts`: the meeting look (speaker line, client line), a summary table (concept, cost and week "plan / mål" with band badges, exposure, reserve, milestones) and the static Gantt SVG under it (decision 2); `approvalBlockedReason` (breach first, else an incomplete plan); `approvalDialogHtml`. `placeholderHtml` is gone.
- Frame: a `dialog-layer` region after `.app-frame`. Open: the frame gets `inert`, focus on "Gå tilbake"; Tab/Shift+Tab cycle the two buttons; Esc and "Gå tilbake" close and return focus to "Godkjenn planen". Confirm dispatches `approvePlan`, re-renders Legg frem as approved and focuses its title.
- Read-only: after each step mount, `applyReadOnly` disables every input and select and sets `aria-disabled` on the primaries and milestone buttons; their handlers are wrapped to do nothing once approved. The rail still opens every step.
- `?ramme` stays (decision 1); only its comment changed.
- Review patches: after approval every step but the open one is done in `frameView` (`reduce` logs no more `stepLeft`); the dialog keys listen on `document` while it is open; `onAction` ignores clicks inside `[inert]`; `applyReadOnly` runs last on every render path, adds a visible locked note and points the locked buttons at it; field handlers and Enter commits are guarded too; `.dialog-layer` shares the frame's button, focus and box-sizing rules.
- Biome could not start locally during this story (Windows blocked `biome.exe`), so lint is left to CI.

## Spec Change Log

## Review Triage Log

| # | Source | Finding | Decision |
|---|---|---|---|
| 1 | Blind, Edge | After approval Legg frem cannot be reopened: `reduce` refuses `leaveStep`, so the rail never marks it done; the test passed without opening it | patch: `frameView` treats every step but the open one as done once approved; test checks the title and the approved note |
| 2 | Edge | Dialog buttons, action row, label and focus ring unstyled: rules were scoped to `.app-frame` | patch: `.dialog-layer` added to those selectors and to box-sizing |
| 3 | Blind, Edge, Verification | Esc and the Tab trap listen on `root`; focus on `body` (scrim click) breaks them | patch: listener on `document` while open; mousedown outside buttons keeps focus; test |
| 4 | Verification, Blind | AC "any stage 1 control leaves the state unchanged" tested with two controls and passes through the `reduce` guard | patch: every field and locked button on Konsept, Tidsplan, Risiko and the meeting is used; no `reduce` call allowed; mutation-checked |
| 5 | Blind, Edge | Read-only applied only on open; partial renders can re-enable the look | patch: `applyReadOnly` last on every render path |
| 6 | Blind, Edge | Locked buttons have no reason | patch: visible locked note under the title, the buttons' description |
| 7 | Blind, Edge | `confirmApprove` loses focus if refused | patch: guard up front; focus returns to "Godkjenn planen" |
| 8 | Verification, Blind | Breach reason not the Konsept text; `canApprove` unused | patch: `approvalBlockedReason` from `canApprove` and `conceptReason` ("Velg 7 etasjer eller færre …") |
| 9 | Verification, Blind | Breach test renders the surface detached | reject: the rail and Konsept keep a breaching concept out of Legg frem; the surface test is labelled so and the handler guard uses the same function |
| 10 | Verification, Blind | "No warnings" tested on an impossible state | patch: 7 floors cast is within both targets; real dialog test |
| 11 | Blind | `inert` not enforced in jsdom | patch: `onAction` ignores clicks inside `[inert]`; test |
| 12 | Edge | Cost warning could read "85,0 mot 85,0" | patch: fine MNOK format in the warning |
| 13 | Blind | `role=status` plus focus may double-announce | patch: `role` dropped, focus kept |
| 14 | Verification | Log check via `JSON.stringify` | patch: `openWarnings` equals the open warnings before confirming |
| 15 | Edge | Dialog over the desktop notice; background scrolls | patch: hidden below 1280 px; body does not scroll while open |
| 16 | Edge | Narrow Gantt shrinks text; null milestone week | patch: SVG min width, scrolls; "–" for a null week |
| 17 | Blind | `approve` in the read-only list is dead | patch: removed |
| 18 | Blind | Disabled fields leave the tab order | reject: the frozen boundary says `disabled`; values stay visible, and a styled disabled state is added |
| 19 | Verification | Non-blocking Tidsplan/Risiko warnings should resurface in the dialog (EXPERIENCE.md) | defer: those warnings come with the adviser in Epic 3 |
| 20 | Verification, Edge | Rail visits after approval are not logged | defer: `reduce` is outside scope (Never); viewing changes nothing |
| 21 | Blind, Edge | `maxHeight` 0 fallback, repeated `derive`, guards in two places, Legg frem not re-rendered by `render` | reject: latent or style only |

## Verification

**Commands:** (in `FraTomtTilTak/app`) `npm test`, `npm run build`, `npx biome check --error-on-warnings <changed files>` -- expected: pass.

**Manual checks:** `?ramme` → a complete plan → Legg frem by keyboard: open the dialog, Esc, open again, approve; visit earlier steps and check they are read-only.
