---
title: 'Story 3.3, part 2: warn() as the one source for warnings'
type: 'feature'
created: '2026-12-06'
status: 'done'
baseline_commit: 'e32657a41bde4c60d84ad72e82b4862ddc6758f5'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-3-context.md'
  - '{project-root}/FraTomtTilTak/implementering/spec-3-3-adviser-window.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The top-bar count, the approval dialog, the decision log and the adviser window's *Varsel*/*Vurdering* use `derive().warnings` (four codes: zoning and missed targets). The R9 schedule and FR-36 risk warnings that `warn()` returns (story 3.2) are therefore never shown, counted or logged, so a student can approve a plan the adviser should have warned about.

**Approach:** Make `warn(state)` the one source. Each record has a key `ruleId:subject` (e.g. `R9:frame`, `FR-36:reserve`). The count, a yellow InfoBar on the step where the problem is, a *Varsel* in the window, the *Vurdering* count, the dialog list and the log all follow the open `warn()` records. This is the split-off part 2 of story 3.3 (Hedda, 2026-12-06; `deferred-work.md`).

## Boundaries & Constraints

**Always:**
- **Count:** the top bar shows `warn(state).length` ("1 varsel" / "N varsler"); 8 floors alone still gives "1 varsel".
- **InfoBar:** one yellow `infobar-warning` per open non-blocking record on its step's form — R9 in Tidsplan, FR-36 (reserve and responses) in Risiko og reserve — in a polite live region; "Neste" stays enabled. The red zoning InfoBar in Konsept is unchanged; FR-13 shows no InfoBar (Legg frem lists it, EXPERIENCE.md "Target missed but allowed").
- **Varsel:** every `warn()` record gets one, when its key opens (not open on the previous render), again only after it closed and reopened. R4 blocking (red), all others non-blocking (yellow). R9 states the estimate and the reference; FR-36 states the reserve, or the response's upfront cost against the expected cost.
- **Vurdering:** its open-warning count equals the top-bar count.
- **Dialog:** lists one line per open `warn()` record, in `warn()` order.
- **Log:** `LogEntry.warnings` and `openWarnings` hold `warn()` keys; a key is logged once (first `stepLeft` or `planApproved` where it is open), `openWarnings` lists all open at approval.
- Blocking is unchanged: `derive().canApprove` and the Konsept "Neste" still depend only on zoning breaches.
- Text only in `src/content`; same voice as part 1; no rule id visible; every *Varsel* ends "Grunnlag: …".

**Never:**
- No citations (3.2 follow-up), chips, free text or "Bruk forslaget".
- No new engine rule, threshold or parameter; no change to `warn()`'s records; no planning-document edit.
- No re-render of `.app-frame`, `view3d` or mounted inputs.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| R9 opens | Tidsplan, frame estimate 3 at 7 floors steel (reference 8) | yellow InfoBar for frame; *Varsel* with 3 and 8; count +1; "Neste" enabled once all filled | N/A |
| R9 closes | frame estimate back to 8 | InfoBar gone; count −1; no new message | N/A |
| Zero reserve | Risiko, reserve weeks 0 and cost filled | yellow InfoBar + *Varsel*; count +1 | N/A |
| Overpaying | 3 floors, E2 reduce | yellow InfoBar + *Varsel* naming the upfront and expected cost | N/A |
| 8 floors | Konsept | red InfoBar as today, one blocking *Varsel*, "1 varsel" | N/A |
| Leave with R9 | Neste in Tidsplan, R9 open | log entry `warnings` holds `R9:frame`; leaving again does not log it again | N/A |
| Legg frem | R9 + FR-13 open | *Vurdering* count 2 (= top bar); dialog lists both; approval logs both in `openWarnings` | N/A |

</frozen-after-approval>

## Code Map

- `engine/playthrough.ts` -- `LogEntry.warnings`/`openWarnings` typed `WarningCode[]`; `firstTime` :187; `leaveStep` and `approvePlan` read `derive(state).warnings`. Switch to `warn(state)` keys (`warn` imports `derive` and only types from `playthrough`: no runtime cycle). Export a `warningKey(record)` helper from `engine/adviser/warn.ts`.
- `engine/derive.ts:27, 97, 132` -- `WarningCode`/`warnings` stay for `canApprove` and blocking; nothing in the UI reads them for display after this.
- `ui/app.ts` -- count at :353 (`warningCount(derive(state).warnings.length)`); `WARNING_RECORD` :112 and `postOpenedWarnings` :393-404 diff four codes → diff `warn()` keys and drop the mapping; `entryMessages` :425 Vurdering count; `concept-alert` writer :230 is the pattern for new `schedule-alert`/`risk-alert` regions in `renderSchedule`/`renderRisk`.
- `ui/store.ts:20, 32` -- `openWarnings: WarningCode[]` → keys.
- `ui/surfaces/schedule.ts`, `risk.ts` -- add an alert region above the form (pattern `concept.ts:41`, but `aria-live="polite"`); `present.ts:109-113` dialog → `warn()` records.
- `content/adviser.ts:129` `varselText` returns `null` for R9/FR-36 → word them. `content/present.ts:53` `warningText(code)` → one line per `warn()` record (keep the four existing wordings for R4/FR-13). New InfoBar wording for R9/FR-36. Reuse `formatInt`, `formatNokAsMnokFine`, part, risk and response labels.
- `ui/adviserWindow.ts` -- severity by `ruleId` already (R4 blocking).
- `styles.css:776-803` `.infobar-error`; add `.infobar-warning` with `--warning`, `--warning-subtle`.
- Tests that change: `app.test.ts:1636` (dialog), `:1690-1696` (openWarnings), `:2071/2095` (count), `engine/playthrough.test.ts:178, 212` (codes → keys), `content/present.test.ts:23-26`, `store.test.ts:65/75`.

## Tasks & Acceptance

**Execution:**
- [x] `engine/adviser/warn.ts`, `engine/playthrough.ts` + tests -- `warningKey`; log keys, logged once.
- [x] `content/adviser.ts`, `content/present.ts` + tests -- R9/FR-36 Varsel, InfoBar and dialog lines.
- [x] `ui/app.ts`, `ui/store.ts`, `ui/surfaces/{schedule,risk,present}.ts`, `styles.css` -- count, InfoBars, Varsel diff, Vurdering count, dialog.
- [x] `ui/app.test.ts` (jsdom) -- one flow per I/O row; update the tests listed in the Code Map.

**Acceptance Criteria:**
- Given any state, when it renders, then the top-bar count, the *Vurdering* count (at Legg frem) and the dialog list all equal `warn(state).length` / its records.
- Given `npm test`, `npm run build`, `npm run lint`, then all pass.

## Implementation Notes

- Built on `feat/3-3-warnings-one-source`, branched from `feat/3-3-adviser-window` (part 1, PR #53, not merged); the PR targets that branch.
- `warn.ts` exports `WarningKey` and `warningKey(r)` (`ruleId:subject`). `playthrough.ts` imports `warn` at runtime; `warn` imports only types from `playthrough`, so there is no cycle. `LogEntry.warnings`/`openWarnings` and `UiState.openWarnings` hold keys.
- `app.ts`: the count, the Varsel diff and the Vurdering count all read `warn(state)`; `WARNING_RECORD` is gone. Every record now gets a Varsel (`varselText` is total).
- InfoBars: `warningInfobarHtml` in `surfaces/concept.ts` (yellow `infobar-warning`); `schedule-alert` (R9) and `risk-alert` (FR-36) regions under the step title, `aria-live="polite"`, written with `setHtml` so an unchanged bar is not re-announced. Wording in `scheduleWarningInfo` (`content/schedule.ts`) and `riskWarningInfo` (`content/risk.ts`).
- Dialog: `warningText(record)` in `content/present.ts`, one line per `warn()` record; `WarningFigures`/`warningFigures` removed. The four R4/FR-13 lines keep their wording.
- Existing app tests with interior 30 now also carry `R9:interior` (reference 10), so the open-warning count there is 3, not 2; the "within every target" plan uses frame 12 at 7 floors (frame 8 is now an R9 warning there).
- Not done: the manual `npm run dev` check.
- After review: the reserve warning is worded by case (both 0 / only weeks / only money); R9 InfoBar leads say shorter or longer; the Legg frem test uses exactly `R9:frame` + `FR-13:week` (7 floors steel, frame 12, all risks accepted, reserve 6 weeks and 1 MNOK: week 68 against 67), meeting the frozen row; identity tests for the new InfoBars.
- Sprint status: 3.3 → `review` (parts 1 and 2 both built). PR #53 (part 1) said 3.3 stays `in-progress` after its merge; with this PR merged after it, 3.3 can go to `done`.
- Verified 2026-12-06: `npm test` 763 passed, 58 todo (45 files); `npm run build` and `npm run lint` clean.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | blind, edge | The reserve warning says "tom" / "både tid og penger" when only one half is 0 | medium | patch | True: `FR36reserve` fires on weeks OR cost 0, so 0 weeks and 4,5 MNOK read "Reserven er tom". Worded by case in Varsel, dialog and InfoBar; tested. |
| 2 | verification-gap, blind | The Legg frem test does not meet the frozen row "R9 + FR-13 → count 2" | low | patch | True: interior 30 opens more warnings and the test uses `toContain`. A state with exactly `R9:frame` and `FR-13:week`, asserted exactly. |
| 3 | verification-gap, edge | No test that the new InfoBar regions are not rewritten (re-announced) on an unchanged input | low | patch | True: only Konsept has an identity test. Added for Tidsplan and Risiko. |
| 4 | verification-gap, blind | One InfoBar per record only tested with one record | low | patch | True; two R9 records asserted in `warn()` order. |
| 5 | blind | InfoBar leads do not say the direction or what the cost is compared with | low | patch | True and a direct text fix; R9 above the reference tested. |
| 6 | blind | Duplicate NBSP constant in `risk.test.ts` | low | patch | True; uses `NBSP`. |
| 7 | blind | Text functions treat unknown records as FR-13 week / responses | low | reject | Records are a closed set from `warn()` (R4, R9, FR-36, FR-13); a new rule changes the type and the tests. |
| 8 | blind | The same warning is worded three ways | low | reject | Varsel, dialog and InfoBar frame the same facts for different places; wording is open for the group. |
| 9 | blind | `derive().warnings` has no reader left | false | reject | `warn()` builds FR-13 from `derive().warnings` (story 3.2, so the approval gate and the adviser agree). |
| 10 | blind, edge | Overpay figures can round equal | low | reject | Unreachable today: only E2 at 3 floors overpays (0,1 vs 0,075 MNOK), as in story 3.2 #6. |
| 11 | blind | A Varsel keeps old figures when the warning stays open with new values | low | reject | Messages are history, as in part 1; the InfoBar shows the current figures. |
| 12 | blind | `warn()`/`derive()` run several times per render | low | reject | Pure and fast; no measured cost. |
| 13 | blind | `warningInfobarHtml` lives in `concept.ts`, no escaping | low | reject | Next to the red InfoBar helper; all text comes from `src/content`. |
| 14 | blind | No test for transfer, a reopened FR-36 | low | reject | Transfer never overpays (story 3.2); reopening uses the same key diff as R9, which is tested. |
| 15 | blind | Spec line references and `store.test.ts` entry are stale; manual check not done | low | reject | Planning aids; the manual check is raised with Hedda. |
| 16 | edge | The alert region is written once more right after mount | low | reject | Covered by #3: the identity tests pin that later inputs leave it alone. |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test && npm run build && npm run lint` -- expected: all pass.

**Manual checks:**
- `npm run dev`: Tidsplan with one estimate far off, Risiko with reserve 0 → yellow InfoBars, Varsels, count; Legg frem → Vurdering count and dialog match.
