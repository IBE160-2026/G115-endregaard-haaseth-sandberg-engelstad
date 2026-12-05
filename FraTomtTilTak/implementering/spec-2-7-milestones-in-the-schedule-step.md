---
title: 'Story 2.7: Milestones in the schedule step'
type: 'feature'
created: '2026-12-05'
status: 'done'
baseline_commit: '228aa6db64470df56339726534a83c48d8ac1d4e'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The student sets no milestones, so stage 2 and the debrief have no checkpoints to measure against, and the approved plan lacks them (FR-32, R31).

**Approach:** Add milestones to the draft plan: 2–3 entries, each on a different main part, *Råbygg ferdig* and *Tett bygg* from the start. A milestone's week is either unedited (follows the part's planned finish, the running sum of estimates) or edited (a typed whole week that stays). Tidsplan gets a milestone section under the duration fields, the Gantt draws each milestone as a diamond with its week in text, and the step-leave entry and the approved plan carry the milestones.

## Decisions (Elisabeth, 2026-12-05)

1. **Row form:** 2–3 rows, each a name dropdown (free parts and its own) plus a week field and a "Fjern" button, with "Legg til milepæl" under them. Adding, removing or renaming rewrites only the milestone list; focus moves to the changed row or the add button.
2. **Edited week before the planned finish:** a neutral line under the row, "Før planlagt ferdig (uke 33)": no InfoBar, nothing blocked. Not shown for an unedited week or while the part has no planned finish.
3. **Scope:** kept as one spec (~1 700 tokens).

## Boundaries & Constraints

**Always:** `reduce` is the only writer and refuses fewer than 2, more than 3, a repeated part, or a week outside whole 1–999. Names come from R31's fixed list, in R6 order on screen. Unedited weeks are computed by `derive`, never stored. Week fields commit on blur or Enter like duration fields; clearing an edited week makes it follow again. Inputs keep focus; status is never colour-only (diamond plus "uke N" text, row text "følger planen" / "endret"). Milestones never block "Neste" and change no cost or time.

**Never:** No stage 2 status (*Planlagt*, *I fare*, …: Epic 4), no adviser warnings (Epic 3), no Legg frem UI (2.9), no drag on the Gantt.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Start | new playthrough | milestones *Råbygg ferdig*, *Tett bygg*, both unedited | N/A |
| Incomplete | Tidsplan, frame or earlier part empty | Råbygg row shows no week ("følger planen"), no diamond | N/A |
| Complete | estimates 12, 13, 8, 10, 10, 5 | Råbygg uke 33, Tett bygg uke 43; diamonds on rows 3 and 4 | N/A |
| Follows | unedited, frame 8 → 10 | Råbygg uke 35, Tett bygg uke 45 | N/A |
| Edited | type 30 for Råbygg, then frame → 12 | Råbygg stays uke 30 ("endret"); Tett bygg follows | N/A |
| Reset | clear the edited week, blur | follows the plan again | N/A |
| Add | two milestones, add | third row on a free part; add unavailable at 3 | refused at 3 |
| Remove | three, remove one | two left; remove unavailable at 2, reason shown | refused at 2 |
| Part change | a row switched to a used part | not offered; the list holds only free parts and its own | refused in reduce |
| Invalid week | "0", "abc", "1000" | no command; the field shows its last value | Ignored |
| Leave / approve | leave Tidsplan; approve a complete plan | log entry's draft has the milestones; `approved.milestones` holds parts and resolved weeks | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/playthrough.ts` -- `DraftPlan` gains `milestones: readonly { part: Part; week: number | null }[]` (null = unedited), start value `frame`, `envelope`. New commands: `addMilestone {part}`, `removeMilestone {part}`, `setMilestonePart {from, to}` (week resets to null), `setMilestoneWeek {part, week|null}`. Keep entries sorted in R6 order. `ApprovedPlan = Plan & { milestones: { part; week: number }[] }` set in `approvePlan`.
- `app/src/engine/derive.ts` -- add `milestones: { part; week: number | null; edited: boolean }[]`, unedited week = running sum through the part when all parts up to it are filled.
- `app/src/engine/playthrough.test.ts`, `worked-examples.test.ts` -- update draft literals; R31 example (e): 12+10+7 → week 29, +8 → 37; edited 41 stays.
- `app/src/content/schedule.ts` -- `MILESTONE_NAME` per part (R31 table), section texts, add/remove labels and reasons, "følger planen"/"endret", Gantt diamond text and table section.
- `app/src/ui/gantt.ts` -- `GanttView` gains `milestones`; a diamond (`g-milestone`, rotated square) with "uke N" on the part's row at its week; the table lists milestones with name and week.
- `app/src/ui/surfaces/schedule.ts` -- milestone section HTML (own `data-region`), ids for labels.
- `app/src/ui/app.ts` -- handlers; unedited week fields updated when not focused; milestone list rewritten only on add/remove/part change, focus to the changed row or the add button.
- `app/src/styles.css`, `app/src/ui/app.test.ts`, `app/docs/manual-test-plan.md`.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/playthrough.ts` + test -- milestones, commands, approved plan.
- [x] `app/src/engine/derive.ts` + test -- resolved milestone weeks; R31 example (e).
- [x] `app/src/content/schedule.ts` + test -- names and texts.
- [x] `app/src/ui/gantt.ts` + test -- diamonds and table rows.
- [x] `app/src/ui/surfaces/schedule.ts`, `app/src/ui/app.ts` -- section and wiring.
- [x] `app/src/styles.css` -- milestone rows, `g-milestone`.
- [x] `app/src/ui/app.test.ts` -- jsdom cases for every I/O matrix row.
- [x] `app/docs/manual-test-plan.md` -- milestone rows.
- [x] `planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/EXPERIENCE.md` -- milestone row as decided; milestone status as the four R31 states (Epic 1 retro A2).

**Acceptance Criteria:**
- Given any state, when `derive` runs, then every unedited milestone week equals the planned finish of its part (R8 running sum) or null while an earlier part is empty.
- Given `npm test`, `npm run build` and `npm run lint` (CI), then all pass.

## Implementation Notes

- Implemented in the session on `feat/2-7-milestones` (from `chore/sprint-status-2-6-done`, `228aa6d`).
- Engine: `Milestone` and `MILESTONES` (min 2, max 3) in `playthrough.ts`; four commands; `ApprovedPlan` = `Plan` + resolved milestones. `derive` gains `milestones` (week, edited, plannedFinish) and an exported `plannedFinishes(estimates)`.
- UI: the milestone list has `data-parts`; `renderMilestones` rewrites it only when that key changes, otherwise updates week (unedited and not focused), state text and note. Confirming the week an unedited milestone already shows sends no command, so it keeps following.
- "Legg til milepæl" picks the first free part in R6 order; focus goes to its name list. "Fjern" moves focus to the add button. Blocked add/remove use `aria-disabled` with the limit reason as description.
- Gantt: a rotated square (`g-milestone`) with "uke N" per milestone with a week, also when the bars are not all placed (an edited week is known). The axis widens for a milestone past the target. A "Milepæler" table in "Vis som tabell" (`gantt-milestones`).
- Epic 1 retro A2 done: `EXPERIENCE.md` milestone row and the four R31 states. This makes `epic-2-context.md` older than a planning file, so 2.8 will recompile it.

## Spec Change Log

## Review Triage Log

| # | Source | Finding | Decision |
|---|---|---|---|
| 1 | Verification | Enter on a milestone week only tested where doing nothing also passes | patch: test types 30 and presses Enter |
| 2 | Verification, Blind | Approval with an edited week not tested | patch: engine test, approved plan and log entry carry 41 |
| 3 | Verification | Note boundary (`<` vs `<=`) untested | patch: edited week equal to the planned finish shows no note |
| 4 | Blind | Note not reachable by screen reader | patch: note id added to the week field's `aria-describedby`; test |
| 5 | Blind | Two exports named `MILESTONES` | patch: engine constant renamed `MILESTONE_LIMITS` |
| 6 | Blind | Week parsing duplicated in UI and engine | patch: `parseWeeks` in `playthrough.ts` used by both fields; tests |
| 7 | Blind, Edge | Edited diamond drawn over the empty-chart text | patch: empty text only when nothing is drawn; test |
| 8 | Blind, Edge | Diamond label clipped near the right edge | patch: label left of the diamond near the edge; test |
| 9 | Blind, Edge | Name list: no step guard, unchecked value, no revert on refusal | patch: guard, value checked, select reverted when refused |
| 10 | Edge | Remove moved focus even when refused | patch: focus only when the state changed |
| 11 | Edge | Milestone week commit without step guard | patch: guard |
| 12 | Blind | " 012 " not tested for milestone weeks | patch: test |
| 13 | Blind | Typing the shown week cannot pin it | reject: the browser sends no change for an unchanged value; R31 keeps an unedited week following, and a different week pins it |
| 14 | Blind | `derive` runs several times per render | defer: same as 2.6 finding 12 |
| 15 | Blind | No note for implausible weeks (before the part can start, far past the target) | reject: decision 2 scopes the note to early edited weeks; Epic 3 owns warnings |
| 16 | Blind | Story records, FR/DESIGN not updated | reject: the spec is the story record; FR-32 already matches R31 (retro A1 covers the PRD) |
| 17 | Blind | Raw px in CSS | reject: same sizes as the existing number field |
| 18 | Edge | Milestone derive tests live in `playthrough.test.ts` | reject: they test `derive` through real commands, as the schedule tests do |

## Design Notes

Storing `week: null` for "unedited" keeps R31's follow rule in `derive` and avoids a stored week going stale when estimates change. Approval resolves the weeks once, so stage 2 reads fixed numbers.

## Verification

**Commands:** (in `FraTomtTilTak/app`) `npm test`, `npm run build`, `npx biome check --error-on-warnings <changed files>` -- expected: pass.

**Manual checks:** `?ramme` → Tidsplan: fill estimates by keyboard, check the diamonds and "Vis som tabell", edit and reset a week, add and remove a milestone.
