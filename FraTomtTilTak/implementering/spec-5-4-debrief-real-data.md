---
title: 'Story 5.4, part 2: the debrief on real data in stage 3'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_commit: 'c334c5f68d2fa7b934582834bc2011084e2f63eb'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/spec-5-4-debrief-result-bridge-and-what-mattered-most.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Trond's debrief (story 5.4: Resultat, Budsjettbroen, Det som betydde mest) only shows a fixture behind `?ramme&debrief`. A finished run still ends on the "Bygget er ferdig" panel with 5.5's Plan mot faktisk under it, so the student never sees the bridge.

**Approach:** Derive Trond's `DebriefView` from the playthrough with the engine's `bridge` (5.1) and `impact` (5.3), show the debrief when stage 3 opens with Plan mot faktisk as section 4, and retire the fixture switch. Trond's page, texts and design stay.

**Decision (Oskar, 2026-12-08):** layout (b): in stage 3 the debrief column widens to about 60 % of the main area; the 3D card and Rådgiver share the rest, both still visible.

## Boundaries & Constraints

**Always:** the view is a pure function of the playthrough (plan, draws, log), computed once when stage 3 opens; the bridge's causes sum to final − target and its final equals the top bar's; bands from `costBand`/`weekBand`; text only in `content/`; the rail links to the shown sections; Rådgiver stays open (EXPERIENCE: present on the debrief); the decision log keeps "Last ned" in stage 3 (5.7).

**Never:** no change to the engine's rules (`bridge`, `impact`, `replay`, `reduce`); no sections 5–9 (5.6 is Trond's); nothing in `ui/scene/*`; no second cost calculation in the UI.

## I/O & Edge-Case Matrix

| Scenario                  | Input / State                                      | Expected Output / Behavior                                                                                                                      | Error Handling |
| ------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Run finishes              | stage becomes `debrief`                            | form area shows Resultat, Budsjettbroen, Det som betydde mest, Plan mot faktisk; top bar final cost and week with bands; rail links to the four | N/A            |
| Example (d)               | seed and choices of example (d)                    | causes −7,6 / +4,8 / +5,6 / +0,6, final 174,4                                                                                                   | N/A            |
| Opportunity or new option | an event row for an opportunity, or heavy overtime | named with the event card's names (`OPTION_NAME`, event titles)                                                                                 | N/A            |
| No events decided         | a run with no events                               | bridge cause 3 and 4 are 0,0 (neutral bars); ranking has stage 1 and estimate rows                                                              | N/A            |
| Old URL                   | `?ramme&debrief`                                   | the normal frame (the switch is gone)                                                                                                           | N/A            |

</frozen-after-approval>

## Code Map

- `app/src/engine/debrief/types.ts` -- Trond's `DebriefView`; `EventId`/`EventOption` predate Epic 4: become `GameEvent['id']` and `OptionId`.
- `app/src/engine/debrief/bridge.ts:49` `bridge(plan, draws, difficulty, decisions: Effect[])`; `impact.ts:137` `impact(plan, draws, difficulty, choices: StudentChoice[])` -- rows `{kind, subject, part, student, compared, cost, weeks, small}`, ranked; signs already match Trond's (`result`: swapped − final; estimate: what the plan hid).
- `app/src/engine/playthrough.ts:180` `decisionsOf(state)`; log `eventDecided` has `choice.option` and `choice.h`.
- `app/src/engine/derive.ts` -- add `deriveDebrief(state): DebriefView` (adapter only).
- `app/src/content/debrief.ts` -- `EVENT_NAME`, `EVENT_ALTERNATIVE` provisional: use `eventText(..).title` names and `OPTION_NAME` from `content/events.ts`; add `plan` to `DEBRIEF_SECTIONS` with `PLAN_ACTUAL.title`.
- `app/src/ui/app.ts:206` `wantsDebrief` + fixture -- remove; `:586-602` stage 3 form: `finishedHtml(f) + debriefPlanHtml(..)` becomes debrief + plan; `:546` stage label, key figures and rail in stage 3.
- `app/src/ui/frame.ts:132-177` `debriefFiguresHtml` (keep), `debriefFrameHtml` (remove; rail links move to a `debriefRailHtml`).
- `app/src/ui/surfaces/execution.ts:194` `finishedHtml` -- replaced; its "Last ned" button moves to the end of the page.
- Tests: `ui/surfaces/debrief.test.ts` (fixture tests stay), `ui/app.run.test.ts` stage 3, `engine/derive.test.ts`, e2e `stage2.spec.ts`.

## Tasks & Acceptance

**Execution:**

- [x] `engine/debrief/types.ts`, `content/debrief.ts` -- Epic 4's ids and names; section `plan`.
- [x] `engine/derive.ts` + test -- `deriveDebrief`; (d) figures, causes sum, final equals `deriveRun`'s final.
- [x] `ui/frame.ts`, `ui/app.ts`, `styles.css` -- stage 3 top bar, rail, form per the layout answer; fixture switch removed.
- [x] `ui/app.run.test.ts`, `e2e/stage2.spec.ts` -- a full run reaches the four sections.
- [x] `docs/manual-test-plan.md`, `EXPERIENCE.md` if layout changes, `sprint-status.yaml` 5-4 done, `issues.md` item (5.5 as section 4).

**Acceptance Criteria:**

- Given a finished run at 1440 × 900 and 1024 × 600, then a screenshot shows the four sections readable, the top bar with bands and Rådgiver.
- Given `npm test`, `tsc`, lint, build, `check:bundle`, `npm run e2e`, then all pass.

## Implementation Notes

- `engine/derive.ts` `deriveDebrief(state)`: `bridge` with `decisionsOf`, `impact` with the log's `eventDecided` choices (`option`, `h`), rows mapped to Trond's `ImpactRow` (estimate rows `basis: 'estimate'`); throws before approval or with an undecided event. `ui/app.ts` caches it per state.
- Matrix "Example (d)": causes 1, 2, the sum and the final match (d); causes 3 and 4 are +5,5 / +0,7, not +5,6 / +0,6, because the engine's run 3 follows R26 (the AI's own run takes heavy overtime at E5). That split is the open group proposal from story 5.1 (`deferred-work.md`); the bridge test keeps its `todo`.
- Matrix "No events decided": E8 fires in every run, so a run without events cannot happen. The nearest case is tested: following Rådgiver at every event gives cause 4 = 0 (a neutral bar) and every event row 0.
- Content: `EVENT_ALTERNATIVE` is now `OPTION_NAME`, so the debrief's alternative names follow the event card ("Ta endringen nå"; Trond's note asked for this). Opportunities are named by `OPPORTUNITY_TITLE` (new in `content/events.ts`). The unused `DEBRIEF_STAGE_LABEL` is gone: main's "Stadium 3 av 3: Evaluering" stays.
- Stage 3: `debriefHtml(view, after)` takes 5.5's section and `debriefLogHtml()` ("Last ned beslutningsloggen", replacing `finishedHtml` and its placeholder text). Section headings are focusable; focus goes to Resultat. `.app-frame[data-stage="debrief"]` gives the 3fr/2fr grid. `debriefFrameHtml` and the preview CSS are removed; `debriefRailHtml` is the rail.
- Verified: npm test, tsc, lint; e2e `stage2.spec.ts` plays to stage 3 and runs axe. Screenshots at 1440 × 900 and 1024 × 600 show the four sections, bands in the top bar, the 3D card and Rådgiver.

## Spec Change Log

## Review Triage Log

Review in-session (blind, edge-case and verification-gap lenses), 2026-12-08.

| # | Layer | Finding | Verdict | Route |
|---|-------|---------|---------|-------|
| 1 | blind | Trond's "Debrief (story 5.4) … Waterfall colours" comment ended up above the new stage 3 rules, away from the rules it describes | low: misleads the next reader of `styles.css` | patch: the comment is back above `.app-frame .debrief` |
| 2 | edge | Matrix row "Example (d)" says causes 3 and 4 are +5,6 / +0,6; the real data gives +5,5 / +0,7 | medium: a reader comparing with simulation rules (d) sees a different split | not patchable here (the engine's R26 run 3 is story 5.1's open group proposal, `deferred-work.md`); raised with Oskar |
| 3 | edge | Matrix row "No events decided" cannot occur: E8 fires in every run | false: the row describes an impossible state; the nearest case (following Rådgiver, cause 4 = 0, neutral bar) is tested | reject |
| 4 | blind | `deriveDebrief` falls back to 0 when a cause is missing (`?? 0`) | false: `bridge` always returns the four causes in order (`bridge.ts`), tested in `bridge.test.ts` | reject |
| 5 | edge | `debriefView()` runs on every render in stage 3 (adviser messages, dialogs) | false: it is cached per state; UI changes keep the same state object, so the replays run once | reject |
| 6 | verification | No unit test reads the 3fr/2fr grid rule | low: the app test asserts `data-stage="debrief"`, and screenshots at 1440 × 900 and 1024 × 600 show the wide column | reject |
| 7 | verification | Rail link scrolling is untested | low: native anchors; jsdom does not scroll; manual test row 5 covers it | reject |
| 8 | blind | "1 varsel" still shows in the top bar in stage 3 | low: pre-existing since story 4.6 (the warnings region is not cleared after the run), not caused here | reject |

## Verification

**Commands:**

- `npm test`, `npx tsc --noEmit -p .`, `npm run lint`, `npm run build && npm run check:bundle`, `npm run e2e` -- all pass
