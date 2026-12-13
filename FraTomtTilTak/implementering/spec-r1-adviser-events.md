---
title: 'R1 follow-ups F5 and F8: Rådgiver helps at events'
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

**Problem:** In manual test round 1 (story 6.3, 2026-12-11) Trond asked Rådgiver about the archaeological find and got "no data" (F5): stage 2's facts hold only the week, forecast and reserve left, and the events have little concrete content. He also wants Rådgiver to say more clearly what each choice leads to, without stopping the student (F8).

**Approach:** Give every event concrete, plausible detail in content (what was found or happened, who must be told, what the work means), shown on the event card. Give each option a rule-based consequence line built from the engine's figures (finish week and cost change, reserve left, milestones in danger), shown under the option on the card. Add the waiting event (title, text, detail, each option's figures and consequence, the recommended option) to stage 2's facts, and a prepared answer and chip that use them.

## Boundaries & Constraints

**Always:** Every figure comes from the engine (`deriveCard`, `reserveUse`, `milestoneState`) and is formatted by content; the event detail texts contain no digits (no new figures, FR-17 guard). Deterministic: same state and stepper value give the same lines and facts (FR-15 spirit). Event facts appear only while the run waits at the event (no spoilers before it fires). Content stays consistent with the rules' events E1–E10, O1, O2 (E4: the central site in the medieval town).

**Never:** Change engine rules, figures or `simulation-rules.md`, `prd.md`, `epics.md`, `sprint-status.yaml`, `.logs/`, `02. Arkiv/`. No blocking dialog or step: the line sits under each option. No call to the live model in tests. No 3D or speech bubble changes (other agents).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Waiting at E4 | Run waits at the archaeological find | Card shows the detail paragraph and a consequence line per option; `factsFor(…,'bygging',week)` holds `event.*` facts; the new prepared answer names the find, the options and their consequences | N/A |
| Playing, not waiting | Cursor before the next event | No `event.*` facts; the new prepared answer says no event is waiting and points to the card | Render never throws |
| Hire stepper moved | `hire` changes | Row figures and the hire row's consequence line update in place; facts built with the same `hire` | N/A |
| Reserve runs out | Option uses more than the reserve left | Line says the reserve is used up | N/A |
| Milestone in danger | Option pushes a milestone's part past its week | Line names the milestone(s) | No milestones: no milestone clause |

</frozen-after-approval>

## Code Map

- `app/src/engine/derive.ts` -- `deriveCard` builds `CardRow` (now, later, delta). Add per row: reserve left after the option (`reserveUse` on the visible forecast) with `ranOut`, and the approved milestones whose R31 state with this option is `atRisk` or `missed` (`milestoneState` against the option's visible part finishes at `pending.week`).
- `app/src/engine/options.ts` -- `forecastOptions`: add the visible run's part finishes to `ForecastOption` (additive; recommend/aiPath ignore it).
- `app/src/content/events.ts` -- `RISK_TEXT`, `eventText`, `CARD`. Add `EVENT_DETAIL` (concrete, digit-free paragraph per event id) and `CARD.consequence(...)` building the rule-based line.
- `app/src/ui/surfaces/execution.ts` -- `eventCardHtml`, `rowHtml`, `rowCells`: show detail and the consequence line (`data-cell="consequence"`), so `updateCard` in `app/src/ui/app.ts` updates it with the others.
- `app/src/ai/facts.ts` -- `bygging(state, week)`: append event facts when `deriveRun` is waiting at `week` and `deriveCard(state, hire)` is non-null. `factsFor`/`contextFactsFor` take an optional `hire`.
- `app/src/ui/adviser.ts` -- pass `store.getUi().hire` where it passes `week`.
- `app/src/content/prepared.ts` -- new `bygging-valgene` answer and chip (5 chips in stage 2), tolerant of missing event facts.
- `app/api/_lib/prompt.js` -- one sentence: stage two's facts include the waiting event and its options.
- `implementering/deferred-work.md` -- the 3.14 entry about stage 2 facts gets `status: resolved …`.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/options.ts`, `app/src/engine/derive.ts` -- per-row reserve left, ran-out flag and milestones in danger -- engine figures for F8.
- [x] `app/src/content/events.ts` -- event details and `CARD.consequence` -- F5 content, F8 line.
- [x] `app/src/ui/surfaces/execution.ts`, `app/src/ui/app.ts` -- render and update detail and consequence -- visible on the card.
- [x] `app/src/ai/facts.ts`, `app/src/ui/adviser.ts` -- event facts for the adviser -- F5.
- [x] `app/src/content/prepared.ts`, `app/api/_lib/prompt.js` -- prepared answer and prompt line -- no-key path covers the event.
- [x] Tests next to each file -- matrix rows, guard over the rendered answer, digit-free details.
- [x] `implementering/deferred-work.md` -- resolve the 3.14 entry.

**Acceptance Criteria:**
- Given the run waits at any event, when the card shows, then each option has one consequence line whose figures equal the engine's.
- Given the run waits at an event, when the student asks "Hva var det arkeologiske funnet?" without a key, then the prepared answer describes the waiting event and its options, and `guard` passes it against `factsFor`.
- Given any event's detail text, then it contains no digit.

## Implementation Notes

- Checkpoint 1 (spec approval): approved in advance by Trond, 2026-12-11 (Approve and continue). Scope check: one user goal, kept.
- Implemented directly in this session (no implementation subagent). Files: `engine/options.ts` (`ForecastOption.visibleFinish`), `engine/derive.ts` (`CardRow.bands`, `reserveLeft`, `milestonesInDanger`), `content/events.ts` (`EVENT_DETAIL`, `consequenceText`), `ui/surfaces/execution.ts` and `ui/app.ts` (detail paragraph, `data-cell="consequence"` in `CARD_CELLS`), `styles.css`, `ai/facts.ts` (`waitingEvent`, `hire` parameter), `ui/adviser.ts`, `content/prepared.ts` (`EVENT_FACT`, `bygging-valgene`, fifth stage 2 chip), `api/_lib/prompt.js` (one sentence). Tests: `content/events.test.ts` (new), `engine/run.test.ts`, `ai/facts.test.ts`, `content/prepared.test.ts`, `ui/app.run.test.ts`.
- The waiting check in `facts.ts` repeats `isWaiting` from `ui/surfaces/execution.ts`, because ai may not import the view.
- Full suite 1735 tests passed, api 92, eval 1 (no key); lint and typecheck clean. The live model was not called.
- Checkpoint after review: approved in advance by Trond, 2026-12-11.

## Spec Change Log

- 2026-12-11, during implementation: the first version of the line repeated the row's delta ("ferdig 8 uker senere og 3,4 MNOK dyrere" beside "+8 uker · +3,4 MNOK"). Amended: the line says what the figures mean instead, the later forecast's R29 bands against the targets, then the reserve left (naming money or time when one is used up), then the milestones in danger. The ran-out flag was dropped; a used-up part shows as 0 left, as the top bar's `reserveUsedUp`. KEEP: every figure from `deriveCard`, no figure in content.

## Review Triage Log

Review run inline by the implementing session (no reviewer subagents were spawned in this delegated run), over the diff since the baseline.

| Finding | Verdict | Evidence |
|---|---|---|
| During the 1.5 s call-out, before the card resets `ui.hire`, the facts may use the previous event's stepper value for the hire option | low | `app.ts` resets `hire` only when the card opens; the card is not visible yet, and the other options and the recommendation do not depend on `hire`. Not fixed. Fixed 2026-12-13 (spec-fix-final-code-points.md): «Bekreft valg» resets hire to S32's start. |
| A plan approved with a zero reserve gets "Reserven blir brukt opp" on every option | low | True by R13 (nothing is left); the same wording the top bar uses. Not fixed. |
| A milestone already missed before the event is named under every option | low | Correct per R31 and the same for all options, so it does not mislead the comparison. Not fixed. |
| `waitingEvent` duplicates `isWaiting` | low | Layer rule (ai cannot import ui); both are one line over `timeline.waitingFor`. Noted in Implementation Notes. |
| Prepared answer could throw when no event waits | false | `render` checks for `EVENT_FACT.title` first; covered by the "while the run plays" test. |
| Event facts could leak an event before it fires | false | Facts require the cursor at the waiting event's week; tested at `week - 1` and before the run starts. |

## Design Notes

E4 detail, consistent with R10 ("central site in the medieval town"): foundation walls and cultural layers from the medieval town; automatically protected under the cultural heritage act, so digging stops in that area, the find is reported to the heritage authorities (the county, in Oslo the Byantikvaren) and Riksantikvaren decides whether archaeologists must excavate before work goes on. Laws named in words, no section numbers (as the prompt asks).

Consequence line (changed during implementation, see Spec Change Log), e.g.: "Fører til: ferdig uke «Klart over» og sluttkostnad «Litt over» mot målene. Pengene i reserven blir brukt opp; igjen av tiden: 2 uker. Milepælene «Råbygg ferdig» og «Tett bygg» kommer i fare."

## Verification

**Commands:**
- `npm run typecheck`, `npm run lint`, `npm test` (in `FraTomtTilTak/app`) -- expected: all pass without a key.
