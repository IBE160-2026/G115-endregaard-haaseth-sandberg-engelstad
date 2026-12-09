# Epic 5 Context: Understand the result

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Stage 3 of the game is the debrief. It explains why the playthrough ended as it did and ties the result to the four learning goals. The calculations (budget bridge R26, AI trust and missed learning goals R27/R28, decision impact R30) are pure functions of plan, draws and log, and every what-if in them is a `replay`. On top of them sit the debrief surfaces (result, bridge, what mattered most, plan against actual, risks, AI path, trust, conclusion) and the decision log view with its CSV download. This is the learning payoff. The student should leave seeing that the schedule estimate, not bad luck, is usually the biggest cause, and knowing what to do next time. Status 2026-12-09: 5.1–5.5 and 5.7 are done, and the debrief runs on real data when stage 3 opens (sections 1–4 and the log download). Only 5.6 (sections 5–8) remains. The rule-coverage `pending` list is already empty (`PENDING_CEILING` = 0), so no rule test is outstanding.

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
- **Budget bridge (R26):** four causes in fixed order (plan; schedule estimate; events handled as the AI recommended in its own run; the student's decisions). They sum exactly to final − target. The reserve is a separate line, not a cause. **Open:** the code follows R26 as written, so run 3 in examples (d)/(g) is 173.690/172.790, not the document's 173.800/172.900. Causes 3/4 move by 0.110 MNOK, and the totals are unchanged. A document PR is pending a group decision.
- **Risks (FR-25):** every known risk is listed with its chosen response and whether it occurred. Every event that occurred is listed with the option chosen (opportunities included, named as on the event card).
- **Own path against the AI path (FR-26):** both show final week and final cost against the targets, with bands, from the same seed and plan. The final AI path uses the full forecast (R24) with the AI's recommendation at each event. Example (d): the student ends at week 69 / 174.354, and the AI path's document figure is week 67 / 173.800 (see the R26 open point: the code gives 173.690).
- **"Right" (R27, FR-28):** a stage 2 recommendation is right when swapping only that decision gives a final cost ≤ the student's. A stage 1 duration suggestion is right when `|actual − suggestion| ≤ 0.20 × suggestion`, and it is followed when the estimate equals the suggestion. Any hire follows an AI hire recommendation. Four figures are shown: recommendations, followed, right, right but not followed. Example (d): 9 / 1 / 7 / 6. **Open (target: before 5.6 shows trust):** when the swapped state no longer offers a later choice, 5.2 uses the event's first option (delay/impact). This is a proposal awaiting the group. A warning that turned out wrong counts as a recommendation that was not right.
- **Learning goals (R28):**
  - *Time costs money:* missed if the student took the delay although a faster option cost < 0.300 per week saved.
  - *Resources have limits:* missed if the student hired where overtime saved as many weeks for less, or kept heavy overtime after the cap warning. Example (f): hiring 4 or 8 misses it.
  - *Risk is managed:* missed if the student accepted a risk where reduce or avoid had a strictly lower expected total at the time of the choice, or if the reserve ran out. The goal does not depend on whether the risk occurred. In (d), E5 ties, so it does not count.
  - *AI advice is worth weighing:* missed if, in at least half of the recommendations, the student followed a wrong one or ignored a right one.
  - Example (d) misses time, risk and AI advice, but not resources.
- **Reserve ran out** is judged once, on the final result, never at a moment during the run.
- **Conclusion (FR-27):** 2–3 sentences naming exactly the missed goals, with one "Neste gang" per missed goal. With no missed goals it says so.
- **Bands (R29):** only *På mål*, *Litt over* and *Klart over*. The limits are 179.550 MNOK and week 71.
- **Impact (R30, done):** top three by absolute cost. A row is "liten betydning" under 0.900 MNOK **and** under 3 weeks. The estimate rows sum to bridge cause 2.
- **Priority:** FR-25 and FR-26 are *should*, FR-28 is *could* (cut first), and FR-27 is *must*. SM-2: testers should answer 3 of 4 learning-goal questions after a playthrough.
- **Privacy:** the log stays in the browser unless downloaded. There are no analytics, cookies or storage.

## Technical Decisions

- **The debrief is a pure function of `plan`, `draws` and `log`.** The engine code lives in `engine/debrief/` (bridge, trust, goals, bands, impact) and is computed once when stage 3 opens, never stored. The decision log is the single record: there is no second cost calculation in the UI.
- Every what-if calls `replay` with the full forecast (R24), never the visible one (R34). R34 = R24 at the end.
- **Integer units** go through `units.ts`. S-values come from `params.ts`, and a numeric literal in a rule function is a defect.
- **Student-facing text** lives only in `src/content`. Only `content/format.ts` formats numbers (MNOK with one decimal and a comma, `uke 67`).
- **Surfaces** are vanilla TypeScript renderers under `ui/surfaces/debrief` with delegated `data-action`. Story 5.4 part 2 derives the `DebriefView` from the playthrough. Sections 5–8 extend that view and page; they do not add a parallel path. 5.6 must not change engine rules (`bridge`, `impact`, `replay`, `reduce`) or `ui/scene/*`.
- **Decision-log file:** one UTF-8 CSV with a BOM and `;` separators, one row per log entry (done in 5.7).
- In stage 3 the scene shows the site hut (`SceneState.place: 'hut'`), set by the shell from the stage.

## UX & Interaction Patterns

- **Debrief layout:** one scrolling page, in the form column widened to about 60 % of the main area. The 3D card and Rådgiver share the rest, and Rådgiver stays open. Section order:
  1. *Resultat*
  2. *Budsjettbroen*
  3. *Det som betydde mest*
  4. *Plan mot faktisk*
  5. *Risikoer*: prepared against occurred
  6. *Din vei mot AI-veien*: two `path-card`s side by side, each with week and cost against targets and a band badge
  7. *AI-tillit*: the four figures
  8. *Konklusjon*
  9. *Beslutningslogg* with "Last ned"

  The step rail anchors to the shown sections, and the top bar shows the final cost and week with bands.
- **Empty states**, stated plainly: "Ingen av risikoene inntraff." / "Ingen hoveddel tok lenger enn anslaget ditt." / "Du bommet ikke på noen læringsmål."
- Status is never shown by colour alone.
- **Voice:** *du*, plain Norwegian, facts not blame, no exclamation marks or praise. Story-arc intent: the conclusion names the missed goals, and *AI-tillit* shows, for example, that she ignored two right recommendations.
- **Minimum viewport** is 1024 × 600 (was 1280 × 720). The page frame does not scroll; the form column does.

## Cross-Story Dependencies

- 5.6 builds on 5.2 (trust, goals) and 5.3 (impact), and on the stage 3 debrief page from 5.4 part 2. Its sections go between *Plan mot faktisk* (5.5) and *Beslutningslogg* (5.7).
- The R27 "later choice not offered" proposal and the R26 run-3 figures are group decisions that 5.6's trust and AI-path figures depend on. Show what the engine computes, and flag the open points.
- Story 6.1's DOM click flow (`app.flow.test.ts`) must be extended with the 5.4 and 5.6 debrief sections once 5.6 is on main. 6.2 also walks the debrief, so stable `data-action` hooks and Norwegian labels matter.
