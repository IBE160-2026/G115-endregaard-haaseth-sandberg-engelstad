---
title: 'R1 F1 + F9 follow-up: a 12-week floor on the permit phase, and plan against actual in the conclusion'
type: 'feature'
created: '2026-12-11'
status: 'done'
baseline_commit: '825e2e4f6b33f146e32d7a542e1226230c9b3b47'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Manual test round 1 (story 6.3): a plan of about 5 weeks against week 67 could be approved (F1), and the debrief read as good because the building finished within week 67 (F9). Oskar asked: "burde det ikke legges inn at hver del skal ta x antall uker, feks tar plan 12 uker pga behandlingstid?"

**Approach:** Oskar chose "B + minstetid planfase" (2026-12-11): estimates stay free, the gap is made visible, and only the permit phase gets a hard floor of 12 weeks (S20, pbl § 21-7). Underestimating the other parts stays possible, since that is the lesson (PRD thesis "optimistic estimates"). Trond's merged F1 headline (`unrealisticSchedule`, "Tidsplanen holder neppe.") and F9 Resultat comparison (`planResult`, "Mot din egen plan") already cover the dialog and Resultat; this change adds the floor, its visible message, and one plan-against-actual sentence in Konklusjon.

**Decisions (Oskar, 2026-12-11; approved in advance):** floor = `toWholeWeeks(S20)` (12), not a new parameter. A refused permit value shows "Prosjektering og tillatelse tar minst 12 uker: kommunen har 12 uker til å behandle søknaden om rammetillatelse (plan- og bygningsloven § 21-7)." Conclusion sentence: "Planen din sa ferdig uke X, bygget ble ferdig uke Y." (same week: "Bygget ble ferdig uke Y, som planen din sa."). X is the approved plan week incl. reserve, as Resultat shows it. Keep Trond's F1 wording (no "urealistisk", EXPERIENCE.md voice). R29 bands unchanged.

## Boundaries & Constraints

**Always:** Engine pure; the floor lives in the engine and both the reducer and the UI ask it. Text in `content/`, Norwegian. Message is visible and announced (live region, `aria-describedby`, `aria-invalid`). Docs: SR §1.1 row and R30 estimate bullet, a sentence near R29 that the debrief states plan against actual finish, SR revision 15; PRD FR-8 consequence; `.memlog.md`; `G115_Dilemmas.md`.

**Never:** Floors on parts 2–6. Change R29 bands, `present.ts` F1 headline, `sprint-status.yaml`, `02. Arkiv/`, the Space-pause handler in `ui/app.ts`. No PR, no merge.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Permit below floor | type 0–11 in permit, blur/Enter | no command; field shows last accepted value; message shown, field `aria-invalid` | refused, not thrown |
| Permit at/above | 12–999 | `setDuration` dispatched; message cleared | N/A |
| Empty / text | '' or 'abc' | as before (empty clears, text refused); floor message cleared | N/A |
| Other parts | 1 | accepted as before; no message | N/A |
| Reducer | `setDuration` permit 11 | state unchanged | N/A |
| Conclusion | plan 17, final 67 | "Planen din sa ferdig uke 17, bygget ble ferdig uke 67." | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/concept.ts` -- add `minEstimate(part)` beside `referenceDurations` (R6, S20).
- `app/src/engine/playthrough.ts` -- `reduce` `setDuration`: `isWhole(weeks, minEstimate(part))`. `parseWeeks` stays generic.
- `app/src/content/durations.ts` -- has `PERMIT_LAW`, `PART_NAME`: add the floor text.
- `app/src/ui/surfaces/schedule.ts` -- `SCHEDULE_IDS`, `fieldHtml`: a floor note (live, described-by) on rows with `minEstimate > 1`.
- `app/src/ui/app.ts` -- `commitDuration` (~l.826): parse with min 0, refuse below floor, set/clear note and `aria-invalid`; `useSuggestion` (~l.1067) clears it.
- `app/src/content/debriefClose.ts` `conclusionSentences` + `app/src/ui/surfaces/debriefClose.ts` `conclusionHtml`: pass plan and final week from `view.planResult.plan.week`, `view.final.week`.
- Tests already adjusted for the floor: `engine/adviser/warn.test.ts`, `ui/app.leggFrem.test.ts`, `ui/a11y.test.ts`, `ui/app.hut.test.ts`; `ui/app.tidsplan.test.ts` uses permit 9. Engine tests that feed `ApprovedPlan`s with permit < 12 directly (`impact.test.ts`, `content/debrief.test.ts`, `ai/facts.test.ts`) bypass the reducer; re-justify or raise.
- Docs: `planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/{simulation-rules.md,prd.md,.memlog.md}`, `FraTomtTilTak/G115_Dilemmas.md`, `planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/EXPERIENCE.md` (Duration field row).

## Tasks & Acceptance

**Execution:**
- [x] engine: `minEstimate`, reducer floor; tests in `playthrough.test.ts`.
- [x] content + surface + app: floor message; tests in `app.tidsplan.test.ts` and `content/durations.test.ts`.
- [x] conclusion sentence; tests in `debriefClose.test.ts`, `app.goals.test.ts`.
- [x] docs as listed.

**Acceptance Criteria:**
- Given Tidsplan, when the student enters 8 for the permit and presses Enter, then the estimate is unchanged and the floor message shows under the field, is announced, and goes away after a valid commit or "Bruk forslaget".
- Given a finished run, when Konklusjon shows, then its sentences include the plan-against-actual week sentence after the band sentence.

## Implementation Notes

- `content/durations.ts` `estimateFloor(part)` gives the message, or '' for a part whose floor is 1; `schedule.ts` renders the live note (`duration-floor-permit`) only where it is non-empty.
- `commitDuration` leaves the note alone when the kept value is committed again (the browser's change after Enter, or blur after a refusal); any other commit that is not refused clears it. So '' on an already empty field after a refusal keeps the note.
- The empty note is `position: absolute` instead of `display: none`, so it stays in the accessibility tree and announces.
- Konklusjon is now 3–4 sentences; EXPERIENCE.md §debrief order updated to match. `impact.test.ts` keeps its permit-8 plan, re-justified as built outside the reducer.
- Review patch: typing in a duration field clears the floor note and `aria-invalid` (the `input` event), so retyping the kept value clears it and a second refusal is announced again. PRD FR-27, `epics.md` (FR-27 line, story 5.6) and `save-code-context.md` follow the new behaviour.
- The bmad-build render needed the gitignored `_bmad/config.user.toml`, copied into the worktree and not committed.

## Spec Change Log

## Review Triage Log

| # | Source | Finding | Verdict | Route / evidence |
|---|--------|---------|---------|------------------|
| 1 | blind, edge | A valid commit equal to the kept value (12 after a refused 8) left the note and `aria-invalid` on a valid field | medium | patch: the field's `input` event clears the note; test added in `app.tidsplan.test.ts` |
| 2 | blind, edge | A second refusal (8, then 10) was not announced: `setText` skips identical text | low | patch: same fix, since typing empties the note before the next refusal fills it; test added |
| 3 | edge | An emptied field after a refusal kept `aria-invalid` | low | patch: same fix |
| 4 | edge, verification | `app.adviser.test.ts:485` typed '11', now refused, so the "no InfoBar rewrite" test passed with no state change | medium | patch: types '13' and asserts the estimate became 13 |
| 5 | blind | PRD FR-27, `epics.md` FR-27 and story 5.6, and `save-code-context.md` still said 2–3 sentences or permit ≥ 1 | low | patch: brought up to date |
| 6 | blind | A test comment said the test round had a 17-week plan (it was about 5 weeks) | low | patch: comment reworded |
| 7 | blind | The floor message says "tar minst 12 uker", but pbl § 21-7 sets a maximum processing time; the municipality may decide sooner | low | rejected: the text is fixed in the frozen intent, and "kommunen har 12 uker" is literally true; the floor is the game's assumption (R16: the permit always takes 12). **For Oskar:** consider wording it as an assumption, e.g. "planen må regne med at kommunen bruker hele fristen". |
| 8 | blind | The student learns about the floor only from a refusal; the field has no standing hint | low | rejected: "Bruk forslaget" shows 12 with its reason, and the refusal says why. **For Oskar:** a standing hint ("minst 12 uker") is a UX choice. |
| 9 | blind | `simulation-rules.md` R34 (~l.455, "when the estimate is under 12") and R18 (~l.375, "an underestimated permit still shows in bridge step 2") describe a case the floor now rules out | low | rejected: still true for the engine given any plan, and kept untouched to avoid conflicts with the F7 branch in the same file. **For Oskar:** tidy at merge if wanted. |
| 10 | blind | `content/debrief.test.ts` and `impact.test.ts` keep permit estimates under 12 that the UI cannot reach (the R30 "small needs both" case now has no reachable estimate example) | low | rejected: engine and content tests on plans built outside the reducer stay valid; the rule still applies to event rows. **For Oskar:** an event-row case could replace it later. |
| 11 | blind | `estimateFloor` looks generic but hard-codes the permit's legal reason; the "has a floor" check is written twice | low | rejected: only the permit has a floor (Oskar's decision); harm only if a future floor is added |
| 12 | blind | The conclusion sentence gives two weeks but not the gap | false | The wording is fixed in the frozen intent; Resultat already shows the gap ("N uker senere enn planen"), and the two weeks show the direction |
| 13 | blind | `playthrough.test.ts` hard-codes `S20 / 10` | low | rejected: cosmetic |
| 14 | blind | The spec's bookkeeping was incomplete (verification results, triage log) | false | Filled in here; fixes that edit the spec are not review patches |

**Round 1 (exp branch `exp/f7-f9-videre`, 2026-12-11):** rejected findings 7–10 are now fixed on the experimental branch only; the frozen intent above keeps its original message text.
- #7: the message no longer says the permit "tar minst 12 uker". It now reads "Prosjektering og tillatelse må ha minst 12 uker i planen: kommunen har inntil 12 uker til å behandle søknaden om rammetillatelse (plan- og bygningsloven § 21-7), og planen må regne med at hele fristen kan bli brukt." Rules revision 15, §1.1 and R16, PRD FR-8, the addendum, EXPERIENCE.md and G115_Dilemmas.md now say pbl § 21-7 is a maximum, and the plan assumes all 12 weeks.
- #8: the permit field's unit reads "hele uker, minst 12" (already in its `aria-describedby`), so the minimum shows before a refusal; the refusal note stays. The input is `type="text"`, so no `min` attribute.
- #9: R18 and R34 now describe the floor (no positive permit gap; a permit estimate above 12 makes the week-0 forecast earlier).
- #10: `impact.test.ts` "small needs both" uses a reachable permit estimate of 16 (0 MNOK, −4 weeks, not small); the unreachable permit row in `content/debrief.test.ts` stays on purpose, with a comment.
- Playtest 2026-12-11 (exp branch): the refusal note starts by quoting the typed value ("Du skrev 5. Prosjektering og tillatelse må ha minst 12 uker …", `estimateFloor(part, typed)`), and a refused field gets a red `--bad` border and 2px outline.

**Round 2 (exp branch `exp/f7-f9-debrief`, 2026-12-11, debrief playtest seed 115):**
- Plan mot faktisk measures the parts against the plan without the time reserve; it now says so ("Planen uten tidsreserve: ferdig uke X. Med tidsreserven på N uker: uke Y. Bygget ble ferdig uke Z."), draws the reserve as its own bar after the last part, and a late last part within the reserve reads "N uker for sent, innenfor tidsreserven". Resultat's plan figures read "plan … med reserve" and Konklusjon "Planen din sa ferdig uke X med tidsreserven, …" when the plan has a reserve.
- Konklusjon: band names are lowercase inside the sentence; a plan gap of 3 weeks or more (S43's week limit) puts the plan sentence first and adds a "Neste gang" on estimating against Rådgiver's references under "Tid koster penger" (no new learning goal).
- Resultat's verdict names the dimension ("Sluttkostnaden endte over byggherrens mål, og bygget ble ferdig 47 uker senere enn planen din."); with no cost reserve the bridge line and Konklusjon say "Du satte ikke av reserve."; the result figures shrink with `clamp()` and the two comparisons stack below 1100 px.

**Round 3 (exp branch `exp/f7-f9-videre`, 2026-12-11):** Konklusjon's estimating advice needs a large plan gap *and* at least one approved estimate well below its reference (R9's S25 test on the low side, `DebriefView.estimateBelowReference`, computed in `deriveDebrief`); it reads "Hold anslagene opp mot Rådgivers referanser før du godkjenner planen. …" and, when time was not missed, stands alone under "Anslag." The on-target band reads "innenfor målet" inside the sentence (badges unchanged). Plan mot faktisk's estimate alerts name the part and the unit ("Grunnarbeid: Rådgiver advarte: rundt 13 uker (…). Du planla 1 uke. Faktisk: 17 uker."). Stated MNOK differences (Resultat's gap to the plan, the verdict, the bridge's "Sum endringer") come from the shown, rounded figures, and the bridge adds "Planen uten reserve: X MNOK; med reserve: Y MNOK." No engine figure or rule changed. A vitest scan (`src/conflictMarkers.test.ts`) fails on merge-conflict marker lines in the app's files.

## Verification

**Commands:**
- `npx vitest run`, `npx tsc --noEmit`, `npm run lint`, `npx playwright test` in `FraTomtTilTak/app` -- expected: all green

**Results (2026-12-11, after the review patch):** vitest 102 files, 1863 tests passed; `tsc --noEmit` clean; biome clean (248 files); Playwright 20 passed, 12 skipped.
