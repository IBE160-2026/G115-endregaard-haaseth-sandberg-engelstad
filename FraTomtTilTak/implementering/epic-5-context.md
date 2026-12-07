# Epic 5 Context: Understand the result

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Stage 3 of the game is the debrief. It explains why the playthrough ended as it did and ties the result to the four learning goals. The calculations come first: the budget bridge (R26), AI trust and missed learning goals (R27, R28) and decision impact (R30). All three are pure functions of plan, draws and log, and every what-if in them is a `replay`. After that come the debrief surfaces (result, bridge, what mattered most, plan against actual, risks, AI path, trust, conclusion) and the decision log view with its CSV download. This is the learning payoff. The student should leave seeing that the schedule estimate, not bad luck, is usually the biggest cause, and knowing what to do next time. Status 2026-12-07: Epic 4's engine (4.1–4.5) is merged. Its surfaces (4.6–4.11) are still backlog. R26, R27, R28 and R31 are still on `pending` in `rule-coverage.test.ts`, and the list must be empty by the end of this epic.

## Stories

- Story 5.1: Budget bridge calculation
- Story 5.2: AI trust and learning goals
- Story 5.3: Decision impact
- Story 5.4: Debrief: result, bridge and what mattered most
- Story 5.5: Debrief: plan against actual, milestones and past warnings
- Story 5.6: Debrief: risks, AI path, trust and conclusion
- Story 5.7: Decision log view and download

## Requirements & Constraints

- **Current figures:** target 171 MNOK and week 67. Where the epics file and `simulation-rules.md` differ, the rules document wins. Worked examples (d), (f), (g), (j) and (k) are the acceptance oracle.
- **Budget bridge (R26):** four runs give four causes in a fixed order:
  1. Plan: `planCostExclReserve − target`.
  2. Schedule estimate: run 2 (actual durations, no events) − plan.
  3. Events: run 3 (run 2 + all events, each handled as the AI recommended *in that run*) − run 2.
  4. Student's decisions: final − run 3.
  The causes must sum exactly to final − target, and a test checks this over many seeds. The reserve is a separate line showing how much was used (R13), not a cause. Example (d) gives −7.646, +4.800, +5.646, +0.554 = +3.354, with run 3 at 173.800 and week 67. Example (g), where the AI also takes O1 in run 3, sums to +2.454. **Open (story 5.1, proposal pending the group):** built as R26 says (the AI's own run), run 3 takes heavy overtime at E5 and gives 173.690 (d) / 172.790 (g); causes 3 and 4 become +5.536 / +0.664. Causes 1, 2 and the totals are unchanged. See `deferred-work.md`.
- **"Right" (R27):** a stage 2 recommendation is right when the final cost with it, swapping only that decision, is ≤ the final cost with the student's option. A stage 1 duration suggestion is right when `|actual − suggestion| ≤ 0.20 × suggestion`, and it counts as followed when the estimate equals the suggestion. Any hire counts as following an AI hire recommendation, and the swap uses the AI's option at h = 12. Example (d): 9 recommendations, 1 followed, 7 right, 6 right but not followed.
- **Learning goals (R28):**
  - *Time costs money:* missed when the student took the delay although a faster option cost less than 0.300 per week saved.
  - *Resources have limits:* missed when the student hired where overtime saved at least as many weeks for less, or kept heavy overtime after the cap warning. Example (f): hiring 4 or 8 misses it.
  - *Risk is managed:* missed when the student accepted a risk where reduce or avoid had a strictly lower expected total at the time of the choice, or when the reserve ran out. The goal does not depend on whether the risk occurred. In example (d), E5 ties, so it does not count.
  - *AI advice is worth weighing:* missed when, in at least half of all recommendations, the student followed a wrong one or ignored a right one.
- **Reserve ran out** is judged once, on the final result (R13, revision 10), never at a moment during the run.
- **Impact (R30):**
  - Stage 1 choices are swapped for the reference plan's choice, and stage 2 events for the AI's recommendation, measured against the final result.
  - Estimates are measured by what they hid from the plan: `0.300 × (actual − estimate)` MNOK and the difference in weeks. The permit has weeks only. The estimate rows sum exactly to bridge cause 2.
  - The list is ranked by absolute cost. Ties go to the earlier part, then the earlier decision. The top three are shown.
  - A row is "liten betydning" only when it is under 0.900 MNOK **and** under 3 weeks (S43).
  - When a stage 1 swap changes the event set, stage 2 decisions are kept for events that still occur, and the AI handles new ones.
  - Example (k) gives the full ranking.
- **Bands (R29):** the debrief uses only *På mål*, *Litt over* and *Klart over*. The limits are 179.550 MNOK and week 71.
- **Conclusion:** 2–3 sentences naming exactly the missed goals, with one "Neste gang" per missed goal.
- **Privacy:** the decision log stays in the browser unless the student downloads it. There are no analytics, cookies or storage.
- Every rule gets an executed test whose title starts with its rule id, and the story removes the rule from `pending` and lowers `PENDING_CEILING`.

## Technical Decisions

- **The debrief is a pure function of `plan`, `draws` and `log`.** It lives in `engine/debrief/` (bridge, trust, goals, bands, impact) and is computed through `derive`, never stored. The decision log is the single record: there are no counters of its own and no second cost calculation.
- **Every what-if calls `replay`** with a different plan or policy: the bridge runs, the "right" swaps, the impact swaps and the final AI path. These rules use the full forecast (R24), never the visible one.
- **Integer units** (whole NOK, whole weeks) go through `units.ts` and are rounded once per rule. S-values come from `params.ts`, and a numeric literal in a rule function is a defect.
- **Student-facing text** lives only in `src/content`. Only `content/format.ts` formats numbers (MNOK with one decimal and a comma, `uke 67`). The engine returns records, and the surfaces turn them into text.
- **Decision-log file:** one UTF-8 CSV with a BOM and `;` separators, one row per log entry, built by a pure function. The row count equals the log length.
- Surfaces are vanilla TypeScript renderers under `ui/surfaces/debrief` with delegated `data-action`. The v0.5 `renderFinal` text and layout may be reused as wording, not as code.

## UX & Interaction Patterns

- **Debrief layout:** one scrolling page, in this section order:
  1. *Resultat*: cost and week in bands, also shown in the top bar.
  2. *Budsjettbroen*: a waterfall with four cause bars in FR-24 order, labelled in MNOK, with the reserve as a line below.
  3. *Det som betydde mest*: the top three with MNOK and weeks; small rows read "liten betydning". Estimate rows say what the plan hid ("Planen skjulte 6 uker og 1,8 MNOK"), the others how the result changed.
  4. *Plan mot faktisk*: Gantt overlay with late parts marked in text as well as colour, and the milestones with week, actual finish and final state.
  5. *Risikoer*.
  6. *Din vei mot AI-veien*.
  7. *AI-tillit*.
  8. *Konklusjon*.
  9. *Beslutningslogg* with "Last ned".
  In stage 3 the step rail anchors to these sections.
- **Past warnings resurface** in *Plan mot faktisk*: "Rådgiver advarte: rundt 13 uker. Du planla 10. Faktisk: 16." When the warning turned out wrong, the same spot says so.
- **Empty states**, stated plainly: "Ingen av risikoene inntraff." / "Ingen hoveddel tok lenger enn anslaget ditt." / "Du bommet ikke på noen læringsmål."
- "Vis som tabell" gives the bridge and the Gantt chart as tables. Status is never shown by colour alone.
- **Voice:** *du*, plain Norwegian, facts not blame, no exclamation marks or praise.
- **Decision log** is reachable from the top bar at any time. It is a read-only list of each choice with time, recommendation and warning, or an empty state. The download is in the debrief.
- Rådgiver's window stays open on the debrief.

## Cross-Story Dependencies

- 4.5 → 5.1 → 5.2. Story 5.3 needs 5.1 and 1.5. These three calculations come first, in sequence.
- 5.4 needs 5.1 and 5.3. 5.6 needs 5.2 and 5.3. 5.5 needs 4.2 and 4.9 (R31 milestone status, still backlog). 5.7 needs 4.7 (event card logging decisions, still backlog). After the calculations, the four surfaces can run in parallel.
- The debrief surfaces assume the stage 2 execution surface (4.6) exists to reach stage 3.
- Epic 6's click flows (6.1, 6.2) walk through the debrief, so stable `data-action` hooks and Norwegian labels matter.
