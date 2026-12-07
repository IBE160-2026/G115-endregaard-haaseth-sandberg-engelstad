# Epic 4 Context: Run the plan

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Stage 2 of the game. The approved plan runs week by week. 3–4 events, fixed by the seed and the plan, stop the run, and the student picks one of 2–4 options for each. After every decision the student's path is shown next to the AI's path, both computed from the same state. The run is a pure fold over the six main parts, so the forecasts, the AI path and every later what-if (Epic 5 debrief) share one calculation. This epic turns the stage 1 plan into consequences the student can feel and the debrief can explain.

## Stories

- Story 4.1: Event selection
- Story 4.2: Replay and forecasts
- Story 4.3: Overtime and hiring
- Story 4.4: Risk, change-request and opportunity options
- Story 4.5: AI recommendation and AI path
- Story 4.6: Execution surface and playback
- Story 4.7: Event card and decision
- Story 4.8: Path comparison
- Story 4.9: Milestone status during the run
- Story 4.10: Construction progress in 3D
- Story 4.11: A working construction site in 3D (crane, scaffolding, machines, workers)

## Requirements & Constraints

- **Determinism.** The same seed and plan always give the same actual durations, events, forecasts and AI choices. No decision can change which events occur or any later draw.
- **Events per playthrough:** one estimate overrun (E1), one or two external risks from the concept's four known risks, and the change request (E8). There is at most one opportunity (O1 or O2), and it occurs only when fewer than four other events occur. Accepted edge case: a student who avoids every risk and has no overrun gets two events (E8 and an opportunity).
- **A risk avoided in stage 1 never occurs.** For the other responses, the response's effect from stage 1 applies when the risk fires.
- **Actual durations.** The permit is fixed at 12 weeks. Parts 2–6 are the reference duration × (1 + a seeded deviation from a fixed list), rounded once. Estimates never change actual durations. They only set the plan and decide where the overrun hits.
- **Options:** each event has 2–4 options with their effect now and later, kept as data. The overrun options are take the delay, overtime (×7/6, heavy overtime ×4/3 with a cap warning) and hiring in steps of 4 workers, with crowding. Hiring is capped by site capacity (24 + h ≤ 40). Overtime and hiring cannot be combined on one part.
- **Two forecasts from one replay.** The *full* forecast uses the actual durations, and only the AI, the bridge, the trust and impact rules use it. The *visible* forecast counts unstarted parts at the student's estimates, and it drives everything the student sees. At week 0 it equals the plan without its reserve. The AI's ranking of the options must be identical in both views, which a many-seed test asserts.
- **AI recommendation:** the option with the lowest forecast cost, then the earliest week, then the first listed. On medium and hard, a seeded reliability draw makes the AI pick the second-best option.
- Stage 2 lasts about 6 minutes. It auto-advances between events and pauses at every event until the student decides. A timer never forces a choice.
- Every built rule gets a running test whose title starts with its rule id, and the rule is removed from the `pending` list in `rule-coverage.test.ts`. The worked examples (c), (d), (f)–(i) in the rules document are the acceptance oracle. If an example fails, the code is wrong, or the document is changed first.

## Technical Decisions

- **One seeded stream, drawn once** (`engine/draws.ts`): 17 slots, made up of deviation 0–4, risk occurrence 5–8 (in R10 table order), AI reliability 9–14 (one per event, in event order) and opportunity 15–16. Rules read slots by group and never draw themselves. An avoided risk keeps its slot.
- **Engine layering:** `units, draws, concept, risks, targets, events, replay, playthrough, derive`. The engine imports only from the engine, and AI recommendation code lives in `engine/adviser/recommend`. The code is pure: no DOM, `Date`, `Math.random` or `fetch`. The purity and architecture tests enforce this.
- **`selectEvents(plan, draws)`** is fixed at approval and depends on nothing else. **`replay(plan, draws, policy, upTo?)`** folds over the parts: it applies events at each part's start, asks `policy` for each decision, then computes duration and cost. It returns a `Run` with start and finish per part, the cost and the events. The forecast is `replay` with events cut after the last decided one. Playback is a cursor over the `Run` (`timelineAt(run, week)`). There is no weekly tick with its own state.
- **Every what-if is a replay** with a different plan or policy: the AI path, the bridge runs, "right" recommendations and impact.
- **Integer units** (whole NOK, whole weeks, tenths of a week inside a rule), rounded once per rule through `units.ts`. Every S-value and the R10 risk table live in `engine/data/params.ts`. A numeric literal in a rule function is a defect, except 0, 1 and 100.
- **State:** `Playthrough` is immutable and changed only by `reduce(state, command)`. The plan is frozen after approval. The playback week and adviser messages are `UiState`. Forecasts and figures come from `derive`, never from stored state. The decision log is the single record (`decideEvent` appends one entry with the choice, the recommendation and any warning).
- **Ids:** events `E1`–`E10`, opportunities `O1`/`O2`, parts `permit, ground, frame, envelope, interior, handover`, responses `accept, reduce, transfer, avoid`.

## UX & Interaction Patterns

- **Execution surface.** The top bar shows *Prognose sluttkostnad*, *Prognose ferdig* and *Reserve igjen*, and the rail shows the week, the six parts and the milestone status in words (*Planlagt*, *I fare*, *Nådd*, *Ikke nådd*). Space pauses and resumes the run, and "Hopp til neste hendelse" skips ahead.
- **Event card.** Focus moves to the event title. The options are 2–4 radio rows, each with "nå", "senere" and a delta, and one of them is tagged "Rådgiver anbefaler". The hire stepper moves in steps of 4 and is disabled at 16 with "Maks 40 på byggeplassen samtidig". Heavy overtime shows a yellow warning. The choice is committed with "Bekreft valg".
- **Path comparison.** "Din vei" and "AI-veien" show the week and cost against the targets with their bands. "Fortsett byggingen" resumes the run.
- **3D.** The building rises with progress from `timelineAt`, and the scene state is the only input to `View3d`. Events are visible without camera input, `prefers-reduced-motion` cuts transitions, and a text description goes alongside the view.

## Cross-Story Dependencies

- 4.1 → 4.2 (replay folds over the selected events) → 4.3 and 4.4 (options) → 4.5 (AI ranks them) → 4.7 → 4.8. 4.6 needs 2.9 and 4.2. 4.9 needs 2.7 and 4.6. 4.10 needs 2.4 and 4.6.
- R13 is settled: "the reserve ran out" is judged on the final result (rules revision 10, Oskar 2026-12-07). R21 and R27 are settled too (revision 11): the hiring cost stays as it is, any hire counts as following an AI hire recommendation, and the card follows the stepper's h while the AI ranks at 12.
- Epic 5 (bridge, trust, impact) reuses `replay` and the decision log, so nothing in Epic 4 may keep its own counters.
