# G115 Final Prompt – Fra tomt til tak

The whole simulator, described in text: what it is, how it plays, the rules it computes with, and how it is built. It is written so it can be read as a description of the finished app, or used as a prompt to rebuild it.

The figures come from the [simulation rules](planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md), and the requirements (FR-1 to FR-38) from the [PRD](planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/prd.md). If this file and those documents disagree, they win. Updated 2026-12-11 from `main`; the earlier version of this file described the v0.5 game *Regjeringskvartalet Light*, kept as the git tag `v0.5`.

---

## 1. The simulator in one paragraph

*Fra tomt til tak* ("From plot to roof") is a 20-minute web simulator in which a newcomer runs a construction project as its project manager: an office building for **100 employees** near the centre of Oslo, for a fictional client. The target is to finish by **week 67** within **171 MNOK**. The playthrough has three stages. In **planning** (the main part) the student chooses the number of floors and the structural system, estimates how long each main part takes, chooses how to meet the known risks and sets a reserve, with the AI adviser *Rådgiver* beside them. In **execution** the plan is put to the test: three or four events hit, the student chooses a response, and each choice is shown next to the AI's path from the same state. The **debrief** shows where the deviation came from in a budget bridge, ranks the decisions by how much they mattered, and ends in a short conclusion tied to four learning goals. The point is that the student's own plan is tested, so the consequences are theirs.

**Why.** Building projects run on average 32 % over schedule and 62 % over cost. Project management is usually taught through static artefacts, so learners rarely see how a plan breaks.

---

## 2. People and roles

| Role | Norwegian in the interface | What it does |
|---|---|---|
| **The student** | du | The project manager. Makes every choice. |
| **The client** | Byggherren | Gives the order in the site hut: 100 workplaces, the target week and the target cost. |
| **The adviser** | Rådgiver | The AI in its own window. Suggests, warns, recommends and answers questions, always with reasons. **Never changes the student's choices.** |
| **The workers on the site** | – | In stage 2, the person an event concerns calls it out in a speech bubble on the 3D site before the event card opens. |

Rådgiver has two layers:

- **Rules (always on).** Suggestions, warnings and recommendations are computed by rules from the building-block model and the reference values, so they are correct, testable and work with no key.
- **Language model (only with a key).** Free-text questions go to Claude (`claude-haiku-5-5`) through one server function, and the answers have to stay within the approved facts. Without a key every question gets a prepared answer, marked *Forberedt svar*.

---

## 3. The scenario

**The order.** 100 workplaces at 23 m² gross area (BTA) each, so **2,300 m²**. The target week and target cost are not typed in: the engine derives them from the *reference plan* (7 floors, steel, reference durations, suggested responses and reserve), which gives **week 67** and **170.229 MNOK**, rounded up to **171 MNOK** (rule R14, worked example (a)).

**The site** (fixed in v1). One central plot in Oslo (Bjørvika type, in the medieval town):

| | Value |
|---|---|
| Price per m² of plot | 140,000 NOK (35,000 per m² BRA × 400 % utilisation) |
| Maximum footprint | 60 % BYA |
| Maximum height | 28 m (7 floors of 4.0 m) |
| Always-present ground risks | archaeological find, contaminated ground |

**Floors** (3–8 can be chosen; 8 breaks the height limit and cannot be approved):

| Floors | Height | Footprint | Plot area | Plot cost (MNOK) | Fire class |
|---|---|---|---|---|---|
| 3 | 12 m | 767 m² | 1,278 m² | 178.920 | BKL 2 |
| 4 | 16 m | 575 m² | 958 m² | 134.120 | BKL 2 |
| 5 | 20 m | 460 m² | 767 m² | 107.380 | BKL 3 |
| 6 | 24 m | 383 m² | 639 m² | 89.460 | BKL 3 |
| 7 | 28 m | 329 m² | 548 m² | 76.720 | BKL 3 |
| 8 | 32 m | 288 m² | 479 m² | 67.060 | not allowed |

Every extra floor saves 13–45 MNOK of land, but adds frame weeks, a height premium, more lifts, a fire-class cost step at 5 floors and a higher chance of wind stopping the crane.

**Structural systems:**

| System | Cost factor | Frame weeks per floor | Fire cost from 5 floors (MNOK) | Its own known risk |
|---|---|---|---|---|
| Cast-in-place concrete | 0.96 | 2.0 | 1.500 | frost in winter concreting |
| Precast concrete | 1.00 | 1.5 | 1.500 | strike at a foreign supplier |
| Steel + hollow-core | 1.02 | 1.2 | 3.300 | strike at a foreign supplier |
| CLT (massivtre) | 1.05 | 1.0 | 2.500 | moisture in the timber |

**The six main parts** always run in this order, one after the other, so all six are on the critical path:

| # | Main part | Reference duration | Milestone name |
|---|---|---|---|
| 1 | Design and building permit | 12 weeks (statutory processing time) | *Tillatelse klar* |
| 2 | Groundworks | 13 weeks | *Grunnarbeid ferdig* |
| 3 | Frame | floors × weeks per floor, rounded | *Råbygg ferdig* |
| 4 | Weathertight envelope | 10 weeks | *Tett bygg* |
| 5 | Technical installations and interior | 10 weeks | *Teknikk og innredning ferdig* |
| 6 | Handover | 5 weeks | *Overlevert* |

**The puzzle.** Only the reference plan (7 floors, steel) is on target for both week and cost. 7 floors is the cheapest height, but only steel and CLT are fast enough there; cast-in-place meets the week only at 3–4 floors, where the land costs far more. The student has to judge which miss to accept, or squeeze the estimates and the reserve and see what stage 2 makes of it.

---

## 4. The simulation rules (pure and deterministic)

All money is in MNOK excl. VAT at 2026 prices, rounded once per rule to 3 decimals (the interface shows 1). Durations are whole weeks. The engine computes in whole NOK and tenths of a week, so that 8.5 rounds as on a calculator.

**Stage 1: the building-block model**

- **Building cost** = work cost (29,000 NOK/m² BTA × the system's cost factor × a height premium of 2 % per floor above the 2nd, calibrated so 7 floors is the base) + lifts (1 lift up to 4 floors, 2 from 5; 0.300 MNOK per lift per floor) + fire cost.
- **Site overhead** (rigg og drift): **0.300 MNOK per construction week** (parts 2–6, idle weeks included). This is how time costs money.
- **Plan cost** = plot + building + site overhead + upfront risk responses + cost reserve. **Plan week** = the estimates + the time reserve.
- **Known risks** (3–4 per concept, with probability p, delay d and cost c):

  | Risk | When | p | Hits | Delay | Cost |
  |---|---|---|---|---|---|
  | Archaeological find | always | 30 % | groundworks | 8 wk | 1.000 |
  | Contaminated ground | always | 40 % | groundworks | 4 wk | 2.000 |
  | Wind stops the crane, HMS reacts | always | 5 % × floors | frame | 1 wk | 0.200 |
  | Frost and winter concreting | cast-in-place | 40 % | frame | 2 wk | 0.800 |
  | Strike at a foreign supplier | precast, steel | 25 % | frame | 4 wk | 0.000 |
  | Moisture in timber | CLT | 40 % | frame | 3 wk | 0.500 |

- **Responses**, with full impact I = c + 0.300 × d:
  - **Accept** costs nothing upfront and leaves the full impact.
  - **Reduce** costs 0.20 × I upfront; the delay is halved (rounded down) and the cost is halved.
  - **Transfer** costs 1.25 × p × c upfront; the cost is covered but the delay is not.
  - **Avoid** costs 0.50 × I upfront, and the risk cannot occur.
- **Suggestions.** Rådgiver suggests the reference durations, the response with the lowest expected total, and a reserve of round(10 % of the construction weeks + expected delay) weeks with a matching cost.
- **Warnings.** An estimate more than **20 %** from the reference, a concept that breaks the zoning limits, no reserve, or a response dearer than the risk's expected cost. Each warning states the reference value and, where the research has one, names a real comparable project with its source.

**Stage 2: execution**

- **Seed.** One pseudo-random stream (mulberry32) drawn in a fixed order that never depends on the student's choices. The same seed, plan and decisions always give the same result.
- **Actual durations.** Parts 2–6 deviate from the reference by −10 %, 0 %, +10 %, +20 % or +30 % (mean +10 %, skewed toward overrun); the permit always takes 12 weeks. The actual durations do not depend on the estimates.
- **3–4 events per playthrough:**
  - **Estimate overrun:** hits the part with the largest gap between actual duration and estimate.
  - **External risks:** one or two of the known risks occur. A risk the student avoided never does.
  - **Change request:** always one, at the start of part 5. Approve now (+2.000 MNOK, +2 weeks) or later (+3.000 MNOK, no delay).
  - **Opportunity:** at most one. *Gjenbruk av steinmasser* (−1.200 MNOK, +1 week) or *Rabatt mot senere fasadeleveranse* (−0.800 MNOK, +1 week).
- **Options on a delay:**
  - **Take the delay.**
  - **Overtime:** 6.25 h a week extra per worker, exactly at the legal cap of 25 h per 4 weeks. Output is ×7/6 and the premium is 40 % (0.039 MNOK per week). Choosing it a second time gives **heavy overtime** (12.5 h a week, ×4/3), which breaks the 10-hour weekly cap and gives a warning.
  - **Hire workers:** 4–16 in steps of 4, starting at 12. Each hired worker gives half a worker's output (**crowding**) but is paid in full. The **site capacity** is 40 workers at once (the planned crew of 24 + those hired), so the plus button stops at 16 with *Maks 40 på byggeplassen samtidig*.
- **The forecast the student sees** counts unstarted parts at the student's own estimate and started parts at their actual duration. So at week 0 it equals the approved plan, and the forecast does not reveal an overrun the student has not yet discovered.
- **The AI's recommendation** is the option with the lowest forecast final cost. How often it recommends the best option depends on the difficulty: easy 100 %, medium 80 %, hard 60 %.
- **The reserve** absorbs delays and extra cost before they exceed the targets; *Reserve igjen* shows what is left.
- **Milestones.** The student keeps 2–3 milestones. Each shows *Planlagt*, *I fare*, *Nådd* or *Ikke nådd*. They change no cost or time.

**Stage 3: debrief**

- **Result bands**, never pass or fail: *På mål* (on or under the target), *Litt over* (up to 5 % over: 179.550 MNOK, week 71) and *Klart over*.
- **Budget bridge** in four steps, which add up exactly to the difference between target cost and final cost:
  1. **The plan** against the target.
  2. **The schedule estimate:** the plan run with actual durations and no events.
  3. **The events**, each handled as the AI recommended.
  4. **The student's own decisions.**
- **What mattered most.** Each decision is replaced by the reference plan's or the AI's choice, and the change in the result is measured. Estimates are measured by what they hid from the plan (*"Planen skjulte 6 uker og 1,8 MNOK"*). Under 0.900 MNOK and under 3 weeks counts as *liten betydning*.
- **AI trust.** A recommendation is right when following it gives a final cost equal to or lower than the student's choice; a duration suggestion is right when the actual duration lands within 20 % of it.
- **Learning goals**, each with a formal condition for when it is missed:
  - *Tid koster penger*
  - *Ressurser har grenser*
  - *Risiko kan styres*
  - *KI-råd bør veies*

### Worked examples (run as tests)

- **(a) The reference plan.** 7 floors, steel:
  - plot 76.720 + building 75.534 + site overhead 13.800 = 166.054;
  - plus responses 0.740 and reserve 3.435 (9 weeks) = **170.229 MNOK, week 67**.
- **(j) The bands.** Targets 171 MNOK and week 67 give the *Litt over* limits 179.550 MNOK and week 71.
- **(i) Seed 115** (the group number) on the reference plan: the full event sequence is written out and tested.

All eleven examples (a)–(k) in the simulation rules run as tests, and a coverage test checks that every rule R1–R34 has one.

---

## 5. How a playthrough plays

1. **Start screen.** The title, one line of premise and a choice of difficulty: *Lett*, *Middels* (default) or *Vanskelig*. Then *Start ny gjennomspilling*.
2. **Oppdrag: the meeting in the site hut** (*Møte på brakka*). The client gives the order in four lines: offices in central Oslo, 100 workplaces, ready by week 67, within 171 MNOK. Each target settles into the top bar as it is named. The meeting can be skipped.
3. **Konsept.** The student chooses floors and structural system. Plot area, plot cost, building cost and expected duration update at once against the targets, with the site overhead per week beside them, and the building takes shape in the 3D card. Rådgiver suggests, or says *"both work"* when two options differ by less than 2 % of the target cost (3.420 MNOK).
4. **Tidsplan.** The student sets weeks for each of the six main parts in a Gantt chart. Rådgiver argues for each reference duration, and warns when an estimate is more than 20 % off, with the reference value and a real comparable project. *Bruk forslaget* fills in the suggestion. The student keeps 2–3 milestones; *Råbygg ferdig* and *Tett bygg* are pre-filled.
5. **Risiko og reserve.** The student chooses *Akseptere*, *Redusere*, *Overføre* or *Unngå* for each known risk, and sets a reserve in weeks and MNOK. The risk exposure updates with each choice.
6. **Legg frem.** The whole plan against the targets, with the warnings not yet acted on shown again. A plan that breaks the zoning limits cannot be approved. A plan that misses the targets can be, and the warning goes into the decision log. Approval locks the plan.
7. **Gjennomføring.** *Start byggingen*: the project runs week by week, and the 3D site shows the work in progress: the pit, the frame floor by floor, cranes, trucks and workers. The run can be paused, resumed, or skipped to the next event. In the 3D card the student can also walk around the site (story 4.12, in review).
8. **An event.** The run stops. The person on the site calls it out, and the event card opens with 2–4 options, each showing its effect on the forecast cost and finish week. For hiring, the crew stepper sets how many to hire. Rådgiver's recommendation is shown with its reason.
9. **After the choice.** *Valget ditt mot Rådgivers*: the student's path (*Din vei*) next to the AI's path (*AI-veien*) from the same state, both against the targets. *Fortsett byggingen* runs on to the next event. Meanwhile the top bar shows *Prognose sluttkostnad*, *Prognose ferdig* and *Reserve igjen*, and the milestones show their status.
10. **Evaluering (the debrief).** In this order:
    - **Resultat:** final cost and finish week against the targets, in bands.
    - **Budsjettbroen:** a chart, also available as a table.
    - **Det som betydde mest:** the three decisions that moved the result most.
    - **Plan mot faktisk:** the plan as an outline and the actual run as filled bars, plus the milestones and the warnings the student was given.
    - **Risikoer:** each known risk with the response chosen and whether it occurred, and each event with the option chosen.
    - **Din vei mot AI-veien.**
    - **AI-tillit:** recommendations made, followed, right, and right but not followed.
    - **Konklusjon:** the learning goals missed, each with one *Neste gang:* advice.

    The **Beslutningslogg** (every choice with time, the adviser's recommendation and any warning) can be viewed and downloaded at any time.

---

## 6. Rådgiver

- **The window** takes the full width of the right column under the 3D card, with a large message log.
- **Every step** has a suggestion with its reason, warnings with reference values, and 3–5 suggested questions (chips) with prepared answers filled from the engine's figures. Rådgiver is written to teach: it explains the trade-off and gives reasons instead of a bare answer.
- **Free text, with a key:**
  - **Facts.** The question goes to `/api/adviser` together with the approved facts: the whole plan, the targets, the run's figures in stage 2, and the game's term explanations. The system prompt names the four learning goals and what each step is about.
  - **Calculation.** The model may calculate only through a `calculate` tool over those facts. The client computes each result again.
  - **Figure check.** Before a reply is shown, every number in it is checked against the facts and the checked calculations. If one figure does not match, the client asks once more, naming the figures that were not allowed (at most about 15 seconds in all). If the second reply fails too, the student gets the nearest prepared answer.
- **Fallback.** A call that fails, times out (8 seconds) or passes the limit of 20 calls per playthrough gives a prepared answer, marked *Forberedt svar*. No error message is shown.
- **Without a key** (`npm run dev`, previews, the examiner's clone), the whole game works with prepared answers and never waits on the network.
- **Quality.** A quality test (`npm run eval:adviser`) runs a fixed set of questions against the live model and records the answers for the group to judge (SM-5: at least 16 of 20 good). The rounds are kept in `implementering/adviser-eval/` and `implementering/b7-sm5-live-round-2026-12-07.md`.

---

## 7. The screen

- **Visual direction «Filmisk»** (`DESIGN.md`): a dark, warm frame (#0f0e0c) with gold (#c8a96a) and a serif display face (Instrument Serif, with Inter for text), cream content cards (#ede6da), and a 3D construction site in a framed card. One fixed scheme, no light or dark switch.
- **Top bar** (*Nøkkeltall*):
  - **Stage 1:** *Budsjett (plan / mål)*, *Ferdigstillelse (plan / mål)* and *Risikoeksponering*.
  - **Stage 2:** *Prognose sluttkostnad*, *Prognose ferdig* and *Reserve igjen*.
  - **Always:** the stage (*Stadium 1 av 3: Planlegging*), the number of warnings and *Beslutningslogg*.
- **Step rail:** *Oppdrag*, *Konsept*, *Tidsplan*, *Risiko og reserve*, *Legg frem*. Completed steps can be opened again until the plan is approved.
- **Main area:** the form for the step on the left, and the 3D card with Rådgiver under it on the right. In Tidsplan the Gantt chart has its own region.
- **Terms in plain Norwegian:** marked terms open a short explanation, the same text Rådgiver gets as facts.
- **Accessibility:** keyboard flow through the whole game, landmarks and live regions for screen readers, tables behind every chart (*Vis som tabell*), and an automated axe check in the end-to-end tests. Zoom at 200 % is a known gap (WCAG 1.4.4/1.4.10).
- **Desktop only:** on a narrow window the game shows *Fra tomt til tak er laget for PC*.
- **Controls in stage 2:**
  - **Space** pauses or resumes the run.
  - **In the walking view:** WASD or the arrow keys walk, the mouse or Q and E turn, Shift runs, and 1, 2 and 3 set the speed.

---

## 8. The 3D site

- **The landing page** and the 3D card show the building on its city block in central Oslo, with streets, neighbouring buildings, traffic and sky. Picture quality can be set with `?kvalitet=`.
- **In planning** the building is parametric: the number of floors, the footprint and the structural system are visible, and it takes shape step by step as the student chooses.
- **In execution** the site works:
  - the pit is dug, the frame rises floor by floor, then the envelope and the fit-out;
  - cranes slew, trucks come and go, and workers are at work;
  - when an event stops the run, the person it concerns calls it out in a speech bubble.
- **The walking view.** The student walks from the site hut out onto the site, looks around, takes the stairs up the floors, and ends in the hut for the final meeting. The full prototype is the separate page `/byggeplass.html`.
- **The 3D only reads the state.** It never changes a figure (AD-15).

---

## 9. Technology

- **Stack:** TypeScript, Vite, three.js 0.186, Vitest with jsdom, Playwright with axe-core for end-to-end and accessibility tests, and Biome for lint and format. Node 22.12 or newer.
- **Architecture:** the full rules are AD-1 to AD-20 in [`ARCHITECTURE-SPINE.md`](planlegging/architecture/architecture-fra-tomt-til-tak-2026-11-05/ARCHITECTURE-SPINE.md).
  - The student's choice becomes a command. The command changes the one playthrough state, and the engine recalculates everything from that state.
  - The view and the 3D site only read the state.
  - Every choice is recorded in the decision log.
- **Structure** (`FraTomtTilTak/app/`):
  - `src/engine/`: the pure, deterministic simulation, with no UI code. It holds the parameters and references (`data/`), the concept, risks, targets, events, replay and forecasts, the adviser rules (`adviser/`: suggestions, warnings, closeness, recommendations, the AI path) and the debrief (`debrief/`: bridge, impact, plan against actual, trust, goals). A purity test checks that it imports nothing from the UI.
  - `src/content/`: all Norwegian text and prepared answers, filled with figures from the engine.
  - `src/ai/`: the approved facts, the figure check (`guard.ts`), the calculations, the prepared answers and the call to the server.
  - `src/ui/`: the frame, the surfaces for each step and the debrief, the Gantt chart, the adviser window, and the 3D site (`scene/`, `walk/`).
  - `api/`: the one server function on Vercel. It holds the key in `FTTT_API_KEY` and calls Claude. Requests are limited to 32 KB, and calls are limited per playthrough and per IP address. The hard cap on cost is the prepaid credit on the Claude account, with auto-reload off.
- **Key protection:** the key is never in the repository or the browser. `npm run check:bundle` fails the build if `dist/` contains the key name, the SDK or `process.env`.
- **Tests:** 1663 Vitest tests in 96 files (as of 2026-12-11). They cover:
  - the worked examples as expected answers, with rule coverage for R1–R34;
  - seeded tables and purity checks;
  - the adviser rules and the figure check;
  - the server function with a fixed model reply;
  - the surfaces;
  - DOM click flows through whole playthroughs: Sara's, a plan with warnings, and one with no key.

  Every test runs without a key or network.
- **CI:** GitHub Actions runs `npm run lint`, `npm test`, `npm run build` and `npm run check:bundle` on every pull request and every push to `main`.
- **Run locally:** in `FraTomtTilTak/app/`, `npm install`, then `npm run dev` (http://localhost:5173, prepared answers). `npx vercel dev` runs the server function too. See the README.
- **Demo links:**
  - `?spill` opens the game directly instead of the landing page;
  - `?seed=115` fixes the seed;
  - `/byggeplass.html` is the walking prototype.
- **Published:** <https://g115-endregaard-haaseth-sandberg-en.vercel.app>. The live adviser runs in Production; previews run on prepared answers.

---

## 10. How it was made

- **Choosing the direction.** The group compared three proposals and chose *Fra tomt til tak* at the end of October 2026. It replaced the v0.5 game *Regjeringskvartalet Light*, whose 3D world, Gantt view and icons were the starting point. The engine was written again from the new simulation rules.
- **Planning.** The group followed BMAD with Claude Code, in this order:
  1. product brief;
  2. research on the figures and on reference projects;
  3. PRD, revised after the instructor's feedback;
  4. simulation rules with worked examples;
  5. UX (`EXPERIENCE.md`, `DESIGN.md`);
  6. architecture;
  7. epics and stories.
- **Building.** Seven epics (0–6), one story per branch and pull request, each with a spec in `implementering/`, a review before merge and its status in `sprint-status.yaml`. Retrospectives after epic 1 and epic 3 gave action items that are tracked in the same file.
- **The record:**
  - **Dilemmas** in `G115_Dilemmas.md`.
  - **Changes per story** in `G115_Changelog.md`.
  - **The assessment against the goals** in `G115_Recommendations.md`.
  - **The reflection** in `G115_Refleksjonsrapport.md` and `planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/refleksjon-prd.md`.
  - **Each session** in `.logs/<member>/`.

**Still open** (as of 2026-12-11):

- **Stories:**
  - 6.3, the manual test plan and first round;
  - 6.6, the README and hand-over;
  - 4.12 and 6.5, which are in review.
- **Group decisions:**
  - which pair of options the R30 closeness check compares (A8/B2);
  - whether the key stays in Production or moves to Preview (F-3);
  - the PRD wording for FR-32 to FR-35 (A1).
- **The reflection:** the reflection report and the members' approval of the reflection answers.
