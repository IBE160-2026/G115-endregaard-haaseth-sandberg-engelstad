---
title: 'Stage 2 polish: Rådgiver speaks about the build, clear run buttons, no empty column'
type: 'feature'
created: '2026-12-08'
status: 'done'
route: 'dispatch'
baseline_commit: '1395e2b690288f72feea0a49a646451af098f9e5'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** In stage 2 (Oskar's screenshots, 2026-12-07): Rådgiver still shows Legg frem's chips and answers free text as Legg frem; "Pause" and "Hopp til neste hendelse" look like links; under the progress panel the form column is an empty dark field.

**Approach:** Give Rådgiver a stage 2 topic, "bygging", with its own chips, prepared answers and facts from the run; make the run controls read as buttons; fill the empty field.

**Decisions (Oskar, 2026-12-08):** (1) the empty field becomes a card "Hendelser så langt": each decided event with the choice made and its effect in weeks and MNOK, newest first; "Ingen hendelser ennå." before the first. (2) Stage 2 chips: "Hva betyr prognosen?", "Hva er reserven til?", "Hva gjør jeg når en hendelse kommer?", "Hva er kritisk linje?" (the term's text). (3) "Pause"/"Fortsett" is a dark pill (button-primary); "Hopp til neste hendelse" stays an underlined link (DESIGN.md primary-plus-link row).

## Boundaries & Constraints

**Always:** prepared answers are templates filled from facts, each with "Grunnlag: …" (AD-12, AD-16); chips are written when stage 2 opens, never on each week; the live adviser gets `step: "bygging"` and its system prompt describes stage 2 in one line; Space still toggles the run; Norwegian texts live in `content/`.

**Never:** no change to the engine, the event card's options or the path comparison (4.7, 4.8), stage 3 (epic 5), `ui/scene/*`, or stage 1's chips.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Stage 2 opens | plan approved, run started | stage 2 chips replace Legg frem's | N/A |
| Chip pressed | any week | answer with the current forecast, reserve and targets | N/A |
| Free text | "hva er reserven?" in stage 2 | the stage 2 prepared answer, not Legg frem's | off-topic → steer to "byggingen" |
| Live key | free text in stage 2 | request with `step: "bygging"` and run facts | fallback to prepared answer |

</frozen-after-approval>

## Code Map

- `app/src/engine/playthrough.ts:23` `Step` -- stage 1 steps; do not extend. Add `AdviserTopic = Step | 'bygging'` in `content/prepared.ts`.
- `app/src/content/prepared.ts` -- `PreparedAnswer.step`, `PREPARED`, `chipsFor`; add the "bygging" answers.
- `app/src/ai/facts.ts:207` `factsFor(state, step)` -- add run facts (week, forecast cost and week, reserve left, targets) from `deriveRun` (`ui/app.ts:488`).
- `app/src/ui/adviser.ts:70,143` -- uses `ui.step`; use the topic (`bygging` when `state.stage === 'run'`).
- `app/src/ui/app.ts:495` `renderRun` -- on `opened`, show the "bygging" chips.
- `app/src/ui/surfaces/execution.ts:120-126` `progressPanelHtml` -- the two `button-secondary` buttons.
- `app/api/_lib/prompt.js:9` -- one line on stage 2 "bygging".
- `content/frame.ts` `STEPS` / adviser steer text -- name for "bygging".

## Tasks & Acceptance

**Execution:**
- [x] `content/prepared.ts`, `ai/facts.ts` + tests -- topic, answers and run facts.
- [x] `ui/adviser.ts`, `ui/app.ts` + test -- stage 2 chips and free text use "bygging".
- [x] `ui/surfaces/execution.ts`, `styles.css` + test -- run buttons; the empty field per question 1.
- [x] `api/_lib/prompt.js` + test -- stage 2 line.
- [x] `docs/manual-test-plan.md`, `e2e/stage2.spec.ts` -- chips and buttons in stage 2.

**Acceptance Criteria:**
- Given stage 2 at 1440 × 900 and 1024 × 600, then a screenshot shows the stage 2 chips, button-looking run controls and no empty field.
- Given `npm test`, `tsc`, lint, build, `check:bundle`, `npm run e2e`, then all pass.

## Implementation Notes

- `content/prepared.ts`: `AdviserTopic = Step | 'bygging'`; four answers (`bygging-prognose`, `bygging-reserve`, `bygging-hendelse`, `term-kritiskLinje-bygging`), each teaching (fordi, ends with what to weigh). `content/adviser.ts` steer has a "Bygging" topic.
- `ai/facts.ts`: `factsFor(state, topic, week = 0)`; "bygging" facts from `deriveRun` at the shown week, formatted as the top bar (test compares them).
- `ui/adviser.ts`: `topic()` is the open step while planning, "bygging" after; chips and free text use it with `ui.week`. `ui/app.ts renderRun`: on opening a run stage, shows the bygging chips, hides the Gantt, shows the consequence card in stage 2 only (labelled "Hendelser så langt"), and rewrites it when the form changes (after each decision).
- `ui/surfaces/execution.ts`: `eventsSoFar(state)` (pure: forecast with decisions up to an event minus up to the one before) and `eventsSoFarHtml`; Pause is `button-primary`.
- `api/_lib/prompt.js`: the stage two line names "bygging" and its facts.
- Docs: `EXPERIENCE.md` (chips, Events so far row), manual test plan section "Stage 2 polish". e2e `stage2.spec.ts` checks chips, the pill and the card.
- Review patch: stage 3 hides the card (asserted in the full-run test).
- Verified: npm test 1363, tsc, lint, build, check:bundle, e2e 17 passed. Screenshots at 1440 × 900 and 1024 × 600 show the chips, the pill and the card (+4 uker · +3,2 MNOK after the first event).

## Spec Change Log

## Review Triage Log

Review in-session (blind, edge-case and verification-gap lenses), 2026-12-08.

| # | Layer | Finding | Verdict | Route |
|---|-------|---------|---------|-------|
| 1 | verification | nothing checks that stage 3 hides "Hendelser så langt" again | medium: the card would show in the debrief unnoticed | patch: the full-run test in `app.run.test.ts` asserts it is hidden in stage 3 |
| 2 | blind | stage 3 keeps the "bygging" chips rather than its own | low: epic 5 owns stage 3's adviser; the build's chips still answer correctly there (`deriveRun` works after the run) | reject |
| 3 | edge | `eventsSoFar` replays the run twice per decided event on each form change | false: a handful of events, only when the form changes, not per week | reject |
| 4 | edge | a decision that changes nothing prints an empty change | false: `CARD.delta(0, 0)` gives "Ingen endring i prognosen" | reject |
| 5 | blind | the consequence region keeps the label "Hendelser så langt" after stage 2 | false: the frame is rebuilt for each playthrough (`mountFrame`), and stage 3 hides the region | reject |
| 6 | blind | under the events card at 1024 × 600 the form column is still dark below | low: the card grows with each event; the field is no longer a bare empty column | reject |

## Verification

**Commands:**
- `npm test`, `npx tsc --noEmit -p .`, `npm run lint`, `npm run build && npm run check:bundle`, `npm run e2e` -- all pass
