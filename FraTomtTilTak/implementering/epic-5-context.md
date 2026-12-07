# Epic 5 Context: Understand the result

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Stage 3 of the game: a short debrief that explains the result and ties it to the four learning goals (time costs money, resources have limits, risk is managed, AI advice is worth weighing). The engine comes first, as pure functions of plan, draws and log: the budget bridge, AI trust and missed goals, and the decision-impact ranking. Then the debrief page renders them in a fixed section order, opening with the result and the bridge so the climax comes early, and the student can view and download the decision log. This matters because the bridge is the thesis of the product. The student must see that the overrun came from their own optimistic estimates and choices, not only from bad luck, and every figure must match the hand-checked worked examples. Status 2026-12-07: Epics 1–3 are done, and Epics 4 and 5 are both in backlog. Epic 5 builds on Epic 4's replay, event set and AI recommendation, which do not exist yet.

## Stories

- Story 5.1: Budget bridge calculation
- Story 5.2: AI trust and learning goals
- Story 5.3: Decision impact
- Story 5.4: Debrief: result, bridge and what mattered most
- Story 5.5: Debrief: plan against actual, milestones and past warnings
- Story 5.6: Debrief: risks, AI path, trust and conclusion
- Story 5.7: Decision log view and download

## Requirements & Constraints

- **Budget bridge, four causes in fixed order:** (1) the plan = plan cost excl. reserve − target cost; (2) the schedule estimate = run 2 (plan with actual durations, no events) − plan cost excl. reserve; (3) events = run 3 (run 2 + all events, each handled as the AI recommended in that run) − run 2; (4) the student's decisions = final cost − run 3. The causes sum exactly to final − target. The reserve is a separate line (how much was used, per the stage 2 reserve rule), never a cause.
- **Stale figures in epics.md, story 5.1 (record of discrepancy).** Its acceptance criteria for example (d) say causes −7.446 / +4.800 / +5.646 / +0.554 = +3.554, run 3 at 172.000, week 67. Those predate the fire-rule revision (target 171 MNOK). The authoritative figures are in the simulation rules, example (d): causes **−7.646 / +4.800 / +5.646 / +0.554 = +3.354**; plan 163.354 (week 49), run 2 168.154 (week 65), run 3 **173.800** (week 67), final **174.354, week 69**. Likewise example (g): epics.md says the causes sum to +2.654; the rules document re-based it to **+2.454** (run 3 172.900, final 173.454, week 70). Tests must copy values from the simulation rules, not from epics.md.
- **"Right" recommendations:** stage 2, a recommendation is right when swapping only that one decision gives a final cost equal to or lower than the student's option (other decisions and future events unchanged). Stage 1, a duration suggestion is right when |actual − suggestion| ≤ 20 % of the suggestion, and followed when the estimate equals it. Show four figures: recommendations, followed, right, right but not followed. Example (d): 9, 1, 7, 6.
- **Missed learning goals:** time (took the latest-completion option although a faster one cost less than 0.300 MNOK × weeks saved); resources (hired where overtime saved at least as many weeks for less, or kept heavy overtime after the warning); risk (judged on expected cost at the stage 1 choice, not on whether it occurred, or the reserve ran out; ties do not count); AI advice (in at least half of all recommendations the student followed a wrong one or ignored a right one).
- **Result bands:** *På mål* (≤ target), *Litt over* (up to 5 % over; week limit rounded up, so 179.550 MNOK and week 71), *Klart over*. Never pass/fail wording.
- **Decision impact:** for floors, system, each risk response, reserve and each stage 2 event, impact = change in final cost and week when that one decision is replaced by the reference choice (stage 1) or the AI recommendation (stage 2). Estimates instead count what they hid from the plan: 0.300 × (actual − estimate) MNOK and the week difference (permit: 0 MNOK), so estimate rows sum exactly to bridge cause 2. Rank by absolute cost impact; ties go to the earlier part, then the earlier decision; show the top three. "Small" means under 0.900 MNOK **and** under 3 weeks.
- **Milestones in the debrief:** each shows its week, the part's actual finish and the final state (*Nådd* with weeks early, or *Ikke nådd* with weeks late). Milestones change no cost or time and are not decisions in the impact ranking or the goals.
- **Privacy:** the decision log stays in the browser unless downloaded; no analytics or storage.
- Every worked example a story touches ((d), (e), (f), (g), (j), (k)) must pass as a test with values copied from the simulation rules and draws injected. FR-28 (AI trust) is first in the cut order; FR-38's ranking can be cut while keeping the bands.

## Technical Decisions

- **The debrief is a pure function of `plan`, `draws` and `log`**, computed by `derive(state)` and never stored. Engine code lives in `engine/debrief/` (bridge, trust, goals, bands, impact); the page in `ui/surfaces/debrief`.
- **Every what-if is a replay:** bridge runs, the AI path, "right" tests and impact swaps each call `replay` with a different plan or `policy`. No second cost calculation. A test asserts that the four bridge causes sum to final − target over many seeds and plans.
- These use the **full forecast** (actual durations), never the visible one.
- **[ASSUMPTION] Event-set changes in impact swaps:** when swapping a stage 1 choice changes the event set, stage 2 decisions are kept for events that still occur and the AI recommendation handles new ones.
- **The decision log is the single record:** append-only, written only by `reduce`; each entry has time, step or event id, choice, the adviser's recommendation and any warning. A warning is logged once, when it first fires. The debrief keeps no counters of its own.
- **Log file:** one UTF-8 CSV with BOM and `;` separators, one row per log entry, built by a pure function (row count = log length).
- Integer units and rounding through `engine/units.ts`; no numeric literals in rules except 0, 1, 100; thresholds come from `params.ts` (S41 bands 5 %, S43 small 0.900 MNOK / 3 weeks). Rule functions start their doc comment with the rule id, and tests start their titles with it.
- Engine returns codes and records, never text. Norwegian strings live only in `src/content`; only `content/format.ts` formats numbers (MNOK with 1 decimal and a comma, `uke 67`).

## UX & Interaction Patterns

- **One scrolling page, fixed section order:** *Resultat* → *Budsjettbroen* → *Det som betydde mest* → *Plan mot faktisk* (Gantt + milestones) → *Risikoer* → *Din vei mot AI-veien* → *AI-tillit* → *Konklusjon* → *Beslutningslogg* with "Last ned". The rail anchors to the sections; the top bar shows final cost and week with their bands. The adviser window stays open.
- **Bridge waterfall:** target to final, four cause bars in fixed order, increases in the "bad" colour, decreases in "good", totals in secondary ink, each labelled in MNOK; the reserve is a line below, not a bar. "Vis som tabell" shows the same figures (also for the Gantt).
- **Impact wording:** estimate rows say what the plan hid ("Planen skjulte 6 uker og 1,8 MNOK"; too high: "Planen var 2 uker for forsiktig (0,6 MNOK)"); other rows say how the result changed; small rows read "liten betydning".
- **Past warnings resurface** beside what happened ("Rådgiver advarte: rundt 13 uker. Du planla 10. Faktisk: 16."), and the same spot says so if the warning turned out wrong.
- **Empty states:** "Ingen av risikoene inntraff." / "Ingen hoveddel tok lenger enn anslaget ditt." / "Du bommet ikke på noen læringsmål."
- *Konklusjon*: 2–3 sentences naming exactly the missed goals, one "Neste gang" each.
- Voice: *du*, plain Norwegian, facts not blame, no praise or exclamation marks. Late bars and statuses carry a text label, not only colour. The decision log is reachable from the top bar at any time, read-only, with an empty state.

## Cross-Story Dependencies

- Epic 4 first: 5.1 needs 4.5 (AI recommendation, and through it replay and the event set from 4.1–4.2); 5.5 needs 4.2 and 4.9; 5.7 needs 4.7 (stage 2 decisions in the log).
- 5.1 → 5.2 and 5.3 (5.3 also needs the R30 rule from story 1.5). 5.4 needs 5.1 and 5.3; 5.6 needs 5.2 and 5.3.
- The debrief Gantt reuses `ui/gantt.ts` from 2.6, the milestones from 2.7, and the bands from story 1.13.
