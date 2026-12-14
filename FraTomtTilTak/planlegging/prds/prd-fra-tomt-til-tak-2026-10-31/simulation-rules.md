---
title: "Simulation rules: Fra tomt til tak"
status: draft
created: 2026-10-31
updated: 2026-12-11
---

# Simulation rules: Fra tomt til tak

This document holds the rules of the building-block model and the stage 2 engine for the PRD (`prd.md`, FR-31). It is written for two readers:

- **The G115 group**, who must be able to check every number by hand with a calculator. The instructor asked for exactly this: write the rules yourselves, keep them simple and explicit, and give worked examples with answers.
- **Claude Code**, which implements the engine. Every rule is numbered (R1, R2 …) and names the FR it implements. Every worked example in §4 becomes an automated test.

Simplicity beats precision (PRD SM-C3). Every value is either sourced or marked as an estimate, and every estimate can be changed in one data file without code changes.

**Revision 2 (group decisions, 2026-10-31):**

- **One central Oslo site.** There is no choice between plots.
- **Time is the counterweight to cheap land.** More floors save land but cost frame weeks, a fire-class step and more wind risk, and the target week is tight.
- **The risk learning goal is judged on expected cost**, not on whether a risk occurred.
- **The risk catalogue uses the event IDs E1–E10** from `addendum.md`.

**Revision 3 (fire rule approved by Oskar, 2026-11-05):** the fire-class cost now differs by structural system (S19, R5). Steel pays for protection and CLT for documentation. Target cost rises to 171 MNOK; target week stays 67.

**Revision 4 (R30 approved by the group, 2026-11-18, epics story 1.5):** estimates are ranked by what they hid from the plan, so they sum to bridge cause 2. The debrief's "small" is under 0.900 MNOK (three weeks of site overhead) and under 3 weeks (S43). The adviser keeps 2 % (S42) and the bands keep 5 % (S41). Worked examples (i), (j) and (k) are added for R15, R29 and R30.

**Revision 5 (R31 confirmed by the group, 2026-11-18, epics story 1.1):** milestones get a rule, R31, with worked example (e). They change no cost or time.

**Revision 6 (site capacity confirmed by the group, 2026-11-18, epics story 1.2):** the student chooses how many workers to hire. R21 is generalised from a fixed 12 to `h` = 4 to 16 in steps of 4 (S32, S37). With `h = 12` it gives exactly the old R21, so example (c) does not change. The new R32 caps the site at 40 workers at once (S36), so FR-33 can actually fire. Worked example (f) is added.

**Revision 7 (opportunities confirmed by the group, 2026-11-18, epics story 1.3):** positive events get a rule, R33, with two opportunities from v0.5 (O1, O2) that save money at the cost of an idle week (S38–S40). At most one occurs, and only when the playthrough has fewer than four other events. R15 gets two new draws (slots 15 and 16), and R17 and R18 point to R33. Worked example (g) is added.

**Revision 8 (visible forecast confirmed by the group, 2026-11-18, epics story 1.4):** the forecast gets two views of one replay. R24 is unchanged and is the full forecast. The new R34 is the visible forecast, where a part that has not started counts at the student's estimate, so the top bar does not show the overrun at week 0. R13 says which forecast it uses. Worked example (h) is added; no parameter changes. Revisions 5–7 belong to epics stories 1.1–1.3.

**Revision 9 (R19 order, decided by Oskar 2026-12-07, story 4.1; to be presented to the group):** two external risks at the same part come in R10's table order. This happens in about 1 in 8 playthroughs. It changes no final cost or week, only which card comes first and which reliability draw each event uses (R25). No example changes.

**Revision 10 (R13 timing, decided by Oskar 2026-12-07; to be presented to the group):** "the reserve ran out" is judged once, on the final result, not at the moment the visible forecast passes the reserve. That moment can come at a part's start, before the student has decided anything (example (c): week 55 against plan 49 and a reserve of 4 weeks). Example (d) already judges it on the final result, so no example changes.

**Revision 11 (hiring, decided by Oskar 2026-12-07; to be presented to the group):** R21's cost for hiring stays as it is. Its rationale now also names lodging, travel, tools and equipment, and the event card follows the stepper's `h` while the AI ranks at 12. R27 counts any hire as following an AI hire recommendation. The higher hiring cost raised on 2026-11-25 is dropped. No figure or example changes.

**Revision 12 (height premium, decided by Oskar 2026-12-07; to be presented to the group):** each floor above the 2nd costs 2 % more per m² to build (S44, R5): more load-bearing below, bigger cranes and hoists, longer vertical transport. The premium is calibrated to the reference plan (7 floors), so the targets (171 MNOK, week 67) and every 7-floor figure stay as they were; 3–6 floors become 0.6–2.4 MNOK cheaper. Appendix A, R14's puzzle table, example (b) and example (k)'s closeness table are recomputed; no band or closeness verdict changes. The floor area stays fixed (100 workplaces), so one more floor gives no more offices to sell: the adviser's floor calculation in Konsept (story 2.13) sets the plot saved against the premium, lifts, fire class and frame time. No market value or revenue is modelled.

**Revision 13 (R30 pair, decided by Oskar 2026-12-08, retro actions A8 and B2):** R30 now names the two options it compares in Konsept: the best and the second-best structural system at the student's floors, by suggested plan (option A, as `engine/adviser/suggest.ts` already builds it). S42 stays 2 %, so "both work" at every allowed height is accepted. No figure or example changes.

**Revision 14 (the debrief readings, decided by Oskar 2026-12-11, epic 5):** the rules now say what stories 5.1–5.3 already build.
- **R26:** run 3 decides each event from its own run, as Rådgiver would recommend it there (revision 16: run 3 is Rådgiver's run on the student's plan, not AI-veien). In example (d) that is heavy overtime at E5, so run 3 is 173.690, not 173.800. Examples (d) and (g) are recomputed; causes 1, 2 and the total do not change.
- **R27:** a later choice the swapped state no longer offers falls back to the event's first option.
- **R30:** the reserve row stays and is always 0. Ties and the stage 1 comparisons are written out.

No parameter changes.

**Revision 15 (a floor on the permit estimate, and plan against actual in the debrief, decided by Oskar 2026-12-11, manual test round 1 F1 and F9):** the permit estimate is now at least 12 weeks (§1.1): the municipality has up to 12 weeks to process the application (S20; pbl § 21-7 sets a maximum, not a minimum), and a plan must allow for the whole period being used. The field shows the minimum before any refusal, and a lower value is refused with a message that says why. The other five parts keep their floor of 1 week, so underestimating them stays possible; that is the lesson. The debrief's conclusion now says the approved plan's finish week against the week the building was finished (R29). R29's bands, the parameters and the worked examples do not change; every example already has a permit estimate of 12.

**Revision 16 (AI-veien plays its own plan, decided by Oskar 2026-12-11, manual test round 1 F7):** the AI path the student is compared with (FR-22, FR-26), *AI-veien*, is now the AI opponent's own run, not the student's plan with the AI's choices. Oskar: «Trond har rett, ai-en som spiller mot eleven skal velge beste vei, ikke følge eleven. Rådgiveren derimot skal følge eleven og hjelpe den i beslutninger den har tatt og fremtidige beslutninger den skal ta.»
- **AI-veien (R25):** the reference plan from R14 on the same plot and the same draws, with its own events (R17–R19, R33), each decided by R25 with the best option (reliability 1.0, as on easy). It does not depend on the student's concept, plan, choices or difficulty. After each decision it is shown in R34 at the same week; in the debrief by R24. New example (l).
- **Rådgiver stays with the student:** R25's recommendation, bridge run 3 (R26), R27, R28 and R30 still use the student's plan. Run 3 is Rådgiver's run, no longer called the AI path. No figure in examples (a)–(k) changes; example (d) now names 173.690 as run 3.
- The line *Rådgivers egen plan* (PR #195: the suggested plan for the student's concept, at the student's difficulty, added earlier the same day) is replaced by AI-veien. Oskar chose the option «AI-veien bruker referanseplanen og velger alltid best, både i spillet og i debriefen».
- Chosen by the agent (Claude Code), not by Oskar: the same-week rule in R25 (of the opponent's events in the student's decision week, only as many count as the student has met there) and the wording of example (l).

No parameter changes.

Sources:

- **P1–P17**: parameter table in `../../research/research-fra-tomt-til-tak-2026-10-31/research.md`.
- **V1–V12**: reference values in `../../research/research-referanseprosjekter-2026-10-31/research.md`.
- **E1–E10**: event catalogue in `addendum.md` §4, with evidence in the reference research §C.
- **TEK17**: DiBK's guidance pages for §§ 11-2, 11-3 and 11-4 (dibk.no, read 2026-10-31 and 2026-11-05).
- **Fire rule**: `../../research/research-brannregel-2026-11-05/research.md`, the source check behind S18 and S19. Variant C in its §6.3 is the approved rule, without the optional BKL 2 step for steel.
- **v0.5**: the group's earlier game (`FraTomtTilTak/G115_FinalPrompt.md` §4), reused for work modes, crowding, site overhead per week, forecast and seeds.

Flags: **[SOURCED]** means the value comes directly from a source. **[ESTIMATE]** means the group or the research chose it, anchored on sources where possible. Every [ESTIMATE] is listed in §5 for the group's approval. **[ASSUMPTION]** marks a value proposed in this document that the group has not yet approved; **[partly sourced]** means the event itself is sourced but its size is estimated.

---

## 0. Units and rounding

| Quantity | Unit | Rounding |
|---|---|---|
| Area | m² | Whole m², half up (547.6 → 548) |
| Duration | weeks | Whole weeks, half up (8.5 → 9, 8.4 → 8). One exception: a *halved* risk delay rounds **down** (R11). |
| Money | MNOK (million NOK), excl. VAT, 2026 prices | 3 decimals (nearest 1,000 NOK), half up, at the end of each rule. The interface shows 1 decimal. |
| Probability | % | Exact; no rounding |

- **Round once per rule**, at the end, never in the middle of a rule.
- **Implementation note:** compute money in whole NOK, probabilities in whole percent and durations in tenths of a week (integers), so that values like 8.5 round the same way as on a calculator. Floating point can turn 8.5 into 8.4999… and round it the wrong way.

---

## 1. State variables and inputs

### 1.1 Inputs chosen by the student (stage 1)

| Variable | Values | Set in |
|---|---|---|
| `floors` | 3, 4, 5, 6, 7 or 8 (8 is offered but breaks the height limit, R4) | FR-4 |
| `system` | cast-in-place concrete, precast concrete, steel, CLT | FR-5 |
| `estimate[1..6]` | Whole weeks ≥ 12 for the permit (S20: a plan must allow for the municipality's whole statutory processing time, at most 12 weeks; revision 15) and ≥ 1 for each of the other five main parts | FR-8 |
| `response[risk]` | accept, reduce, transfer or avoid, for each known risk | FR-11 |
| `reserveWeeks` | Whole weeks ≥ 0 | FR-12 |
| `reserveCost` | MNOK ≥ 0 | FR-12 |
| `milestones` | 2 or 3 pairs of (main part, target week), on different parts (R31) | FR-32 |
| `difficulty` | easy, medium, hard | FR-1 |

FR-3 (choose a plot) becomes a fixed site in v1. The PRD says so in FR-3 (one plot, one price per m² of plot area).

### 1.2 Fixed inputs

| Variable | Value | Source |
|---|---|---|
| Workplaces | 100 | PRD Glossary |
| Site | One central Oslo plot (Bjørvika type), §2.2 | Group decision |
| Target week, target cost | Derived by R14: **67 weeks, 171 MNOK** with the current parameters | FR-1 |

### 1.3 Seed

`seed` is an integer. It drives one pseudo-random number stream (R15). The same seed, plan and decisions always give the same result (FR-30).

### 1.4 State during stage 2

For each main part, the engine keeps:

- the start week;
- **work weeks**: work that overtime or hiring can compress;
- **idle weeks**: waiting that nothing compresses, such as a risk delay;
- the work mode: normal, overtime, heavy overtime or hired, and for hired the number hired `h` (R21);
- the extra cost so far.

For the project it keeps the current week, the cost so far, the reserve used, the decision log and the events still to come. The milestones (R31) come from the plan; their status is computed from this state, not stored or logged.

---

## 2. Parameters and option sets

### 2.1 Parameter table

| ID | Parameter | Value | Source | Flag |
|---|---|---|---|---|
| S1 | Area per workplace | 23 m² BTA | P1 | [SOURCED] |
| S2 | Gross area BTA | 23 × 100 = **2,300 m²** | P1 | [SOURCED] |
| S3 | BRA share of BTA | 0.90 (BRA = 2,070 m²) | P2 | [ESTIMATE] |
| S4 | Floor-to-floor height | 4.0 m | P3 | [ESTIMATE] |
| S5 | Land price per m² BRA, central | 35,000 NOK | P4a | [ESTIMATE] |
| S6 | Typical utilisation (%BRA) of the zone | 400 % | P5a | [ESTIMATE] |
| S7 | **Land price per m² plot** | 35,000 × 4.00 = **140,000 NOK** | R3 | [ESTIMATE] (derived) |
| S8 | Maximum footprint (%BYA) | 60 % | Form of the limit: P5 / [18]. Value lowered from P5a's 80 % so that 7 floors stay within 400 % BRA | [ESTIMATE] |
| S9 | Maximum height | 28 m (7 floors) | P5a; heights [20][21] | [ESTIMATE] |
| S10 | Available plot area | 2,000 m² (more than any option needs) | Group decision | [ESTIMATE] |
| S11 | Construction cost, all-in | 35,000 NOK/m² BTA | P6 | [SOURCED] range, midpoint [ESTIMATE] |
| S12 | Work cost (construction cost excl. site overhead) | **29,000 NOK/m² BTA** (= 66.700 MNOK) | Derived from S11 and S14 (R5) | [ESTIMATE] |
| S13 | Structural-system cost factor (on S12) | cast-in-place 0.96 · precast 1.00 · steel 1.02 · CLT 1.05 | CLT +5 %: P7 / [9]. Others: none found | CLT [SOURCED], others [ESTIMATE] |
| S14 | Site overhead (rigg og drift) | **0.300 MNOK per construction week** | Derived from P6s (R7) | [ESTIMATE] |
| S15 | Lift requirement | Lifts always included (required from 2 floors) | P9 / TEK17 [30] | [SOURCED] |
| S16 | Number of lifts | 1 for ≤ 4 floors, 2 for ≥ 5 floors | none | [ESTIMATE] |
| S17 | Lift cost | 0.300 MNOK per lift per floor served | Anchored on P9 (~1.5 MNOK per lift at 5 floors) | [ESTIMATE] |
| S18 | Fire class (brannklasse) by floors | Offices are risk class 2. Risk class 2 gives BKL 1 for 1–2 floors, **BKL 2 for 3–4 floors** and **BKL 3 for 5 or more**. The preaccepted main load-bearing system is R 60 in BKL 2 and **R 90 A2-s1,d0 (non-combustible)** in BKL 3. In BKL 3 up to 8 storeys, floors may be R 60 A2-s1,d0; this matters only for how hollow-core floors are designed and does not change any value in the model | TEK17 § 11-2 Table 1 ("Kontor: 2"); § 11-3 Table 1; § 11-4 Table 1 and guidance (dibk.no); fire research §1 and §5 | [SOURCED] (rule) |
| S19 | Fire-class cost (`fireCost`) | 3–4 floors: 0. From 5 floors (BKL 3): **cast-in-place 1.500 · precast 1.500 · steel 3.300 · CLT 2.500 MNOK**. Shared step 1.500 for all systems. Steel adds 1.800 for fire protection, because steel is non-combustible but must be protected to reach R 90. CLT adds 1.000 for fire analysis and documentation. This pays for documenting a combustible main system outside the preaccepted solution, and it does not mean worse fire performance; encapsulation is a common outcome of that analysis, not a requirement. The CLT extra is lowered from 2.000 because S13's +5 % comes from a whole-building figure and likely already holds part of it | Fire research §3 (Aecom/BCSA 90-minute rate), §1.2, §6.3 | Shared step [ESTIMATE]; steel 1.800 [SOURCED, UK rate, not adjusted to Oslo]; CLT 1.000 [ESTIMATE] |
| S20 | Permit (rammetillatelse) processing time | 12 weeks | V8 / [14] | [SOURCED] |
| S21 | Reference construction period for phase shares | 52 weeks (12 months) | P11, V1 | [ESTIMATE] anchored |
| S22 | Phase shares of S21 | groundworks 25 % · envelope 20 % · technical and interior 20 % · handover 10 % | V3, V5, V6, V7 (Elvebredden [10]) | [ESTIMATE] (one project) |
| S23 | Frame time per floor | cast-in-place 2.0 · precast 1.5 · steel 1.2 · CLT 1.0 weeks | Cast-in-place: P12 / [10][16]. Steel: V9 (1.0–1.3). CLT: V10. Precast: in between | Precast [ESTIMATE]; others [ESTIMATE] anchored |
| S24 | Deviation list (actual vs reference) | −10 %, 0 %, +10 %, +20 %, +30 % (mean +10 %) | Skewed toward overrun, as in V11 / E1 (7 of 10 projects overrun) | [ESTIMATE] |
| S25 | Warning threshold, schedule estimate | 20 % from the reference | PRD FR-15; V11 supports 20–30 % | design choice |
| S26 | Normal working week | 37.5 h | v0.5 (Norwegian norm) | [SOURCED] |
| S27 | Planned crew per construction main part | 24 workers | v0.5 crews (30–34 for a larger building) | [ESTIMATE] |
| S28 | All-in labour rate | 650 NOK/h | P15 | [ESTIMATE] |
| S29 | Overtime premium | +40 % (factor 1.4 on overtime hours) | P16 / aml § 10-6 [26]: at least 40 % | [SOURCED] (legal minimum) |
| S30 | Overtime caps | 10 h per week, 25 h per 4 weeks, 200 h per 52 weeks | P17 / [26] | [SOURCED] |
| S31 | Overtime level | 6.25 h per worker per week (= 25 h per 4 weeks, exactly at the cap) | Derived from S30 | design choice |
| S32 | Hired workers (`h`) | The student chooses 4 to 16 in steps of S37. The stepper starts at 12 (+50 % of crew, as in v0.5) | v0.5 | [ESTIMATE] |
| S33 | Crowding | Each hired worker gives 0.5 of a full worker's output and is paid in full | v0.5, PRD FR-20 | [ESTIMATE] |
| S34 | Change request (E8) | Now: +2.000 MNOK and +2 weeks. Later: +3.000 MNOK and 0 weeks | V12 / E8 (changes ~14 % of contract cost; later costs more) | [ESTIMATE] anchored |
| S35 | AI reliability by difficulty | easy 100 % · medium 80 % · hard 60 % | v0.5 | design choice |
| S36 | Site capacity (R32) | **40 workers** on site at once (planned crew + hired) | UX placeholder, confirmed by the group 2026-11-18 | [ESTIMATE] |
| S37 | Hiring step (R21) | 4 workers per click on the crew stepper | Group decision 2026-11-18 | design choice |
| S38 | Opportunity chance at n = 3 (R33) | 30 % | Group decision 2026-11-18 | [ESTIMATE] |
| S39 | O1 *Gjenbruk av steinmasser* (R33), if taken | −1.200 MNOK and +1 idle week | v0.5 | [ESTIMATE] |
| S40 | O2 *Rabatt mot senere fasadeleveranse* (R33), if taken | −0.800 MNOK and +1 idle week | v0.5 | [ESTIMATE] |
| S41 | Result band width (R29) | 5 % over the target cost or the target week | PRD FR-26 | design choice |
| S42 | Closeness threshold for the adviser (R30, stage 1) | 2 % of the target cost (3.420 MNOK at 171) | PRD FR-14 | design choice |
| S43 | "Small" in the debrief (R30) | Cost impact under 3 construction weeks of site overhead (3 × S14 = **0.900 MNOK**) **and** week impact under 3 weeks | Group decision 2026-11-18; 3 weeks is just under the S41 week band (3.35) | design choice |
| S44 | Height premium (R5) | Each floor above the 2nd costs **2 %** more per m² than the base (floor k ≥ 3: +2 % × (k − 2)); range 1–3 %. Calibrated to the reference plan (7 floors, R14), so the 7-floor work cost stays S12. Not system-specific; the fire class (S19) and lifts (S16, S17) are not part of it | Currie & Brown, Building.co.uk 2006 (same 12,000 m² office as 8 rather than 4 floors: about 1 % per floor on the whole building); RBA RDP 2020-04 App. C (0.7 % slope on the average); SteelConstruction.info 2025 (2–3 % per floor for taller steel frames); Picken & Ilozor, CME 21(2) 2003 (little effect below 30 floors, the low end) | [ESTIMATE] |

### 2.2 The site (FR-3, now fixed)

| | Value |
|---|---|
| Location | Central Oslo (Bjørvika type, in the medieval town) |
| Price per m² plot | **140,000 NOK** (= 35,000 per m² BRA × 400 % utilisation) |
| Max footprint | 60 % BYA |
| Max height | 28 m |
| Available plot area | 2,000 m² |
| Always-present ground risks | E4 archaeology, E5 contaminated ground |

The utilisation (400 % BRA) is used **only to derive the price** (R3), and the model does not check it. Every allowed option stays within it anyway: 7 floors use 2,070 ÷ 548 = 378 %.

### 2.3 Floors (FR-4)

The options are **3, 4, 5, 6, 7 or 8 floors**:

| Floors | Height | Footprint | Plot area needed | Plot cost | Fire class | Allowed |
|---|---|---|---|---|---|---|
| 3 | 12 m | 767 m² | 1,278 m² | 178.920 | BKL 2 | ✓ |
| 4 | 16 m | 575 m² | 958 m² | 134.120 | BKL 2 | ✓ |
| 5 | 20 m | 460 m² | 767 m² | 107.380 | BKL 3 | ✓ |
| 6 | 24 m | 383 m² | 639 m² | 89.460 | BKL 3 | ✓ |
| 7 | 28 m | 329 m² | 548 m² | 76.720 | BKL 3 | ✓ |
| 8 | 32 m | 288 m² | 479 m² | 67.060 | BKL 3 | ✗ 32 m > 28 m |

Each extra floor saves 13–45 MNOK of land. The counterweights are all time and risk:

- frame weeks (R6), each charged with 0.300 MNOK of site overhead (R7);
- the fire-class step at 5 floors (R5);
- more lifts (R5);
- a higher chance of wind stopping the crane (E2, R10);
- a target week that only a fast frame meets at the top floor count (R14).

### 2.4 Structural systems (FR-5)

| System | Cost factor (S13) | Work cost | Frame weeks per floor (S23) | `fireCost` from 5 floors (S19) | System-specific known risk |
|---|---|---|---|---|---|
| Cast-in-place concrete | 0.96 | 64.032 MNOK | 2.0 | 1.500 | E9 frost |
| Precast concrete | 1.00 | 66.700 MNOK | 1.5 | 1.500 | E3 foreign supplier strike |
| Steel + hollow-core | 1.02 | 68.034 MNOK | 1.2 | 3.300 | E3 foreign supplier strike |
| CLT (massivtre) | 1.05 | 70.035 MNOK | 1.0 | 2.500 | E10 moisture |

---

## 3. Rules

### Stage 1: the building-block model

**R1. Gross area** (FR-4, S1–S3)
`BTA = 23 × 100 = 2,300 m²`. `BRA = 0.9 × 2,300 = 2,070 m²`. BRA is used only in R3.

**R2. Footprint and plot area bought** (FR-3, FR-4)

- `footprint = BTA ÷ floors` (shown rounded to whole m²).
- `plotArea = BTA ÷ (floors × 0.60)`, rounded to whole m².

**R3. Plot cost** (FR-3)

- `pricePerM2Plot = 35,000 × 4.00 = 140,000 NOK` (0.140 MNOK). One m² of plot in a 400 % zone carries 4 m² of floor area, so it costs 4 times the price per m² BRA.
- `plotCost = plotArea × 0.140`. Fewer floors always mean a larger footprint, more plot area and a higher plot cost.

**R4. Zoning check** (FR-4, FR-13, FR-15)
A concept is allowed only if:

1. **Height:** `floors × 4.0 m ≤ 28 m`.
2. **Footprint:** `plotArea ≤ 2,000 m²`. No option breaks this in v1; the rule stays so the group can shrink the site.

A concept that breaks a limit cannot be approved. The adviser warns and names the limit: "8 floors make the building 32 m tall; the zoning plan allows at most 28 m."

**R5. Building cost** (FR-4, FR-5, FR-6)

- `workCost = 29,000 × 2,300 × systemFactor × heightFactor` (S12, S13, S44).
- `heightFactor(n) = (1 + P(n)) ÷ (1 + P(7))`, where `P(n) = X × (n − 1)(n − 2) ÷ 2n` is the average premium over n floors when floor k ≥ 3 costs X × (k − 2) more (X = S44 = 2 %). Calibrated to the reference plan (7 floors, R14), so 7 floors keep 29,000. With X = 2: 3 floors 0.9653, 4 floors 0.9733, 5 floors 0.9819, 6 floors 0.9909, 7 floors 1. Computed exactly and rounded once, at the end of the rule.
- `lifts = 1 if floors ≤ 4, else 2`. `liftCost = lifts × 0.300 × floors`. That is 0.900 / 1.200 / 3.000 / 3.600 / 4.200 MNOK for 3 / 4 / 5 / 6 / 7 floors.
- `fireCost = 0` for 3–4 floors (BKL 2). For 5 floors or more (BKL 3), `fireCost = 1.500 + extra`, where extra is cast-in-place 0, precast 0, steel 1.800 and CLT 1.000 (S18, S19).
- `buildingCost = workCost + liftCost + fireCost`.
- *Why 29,000:* the all-in 35,000 NOK/m² (P6) includes site overhead. We take the site overhead out and charge it per week instead (R7), so that time costs money. (35,000 × 2,300 − 0.300 × 44 weeks) ÷ 2,300 = (80.5 − 13.2) ÷ 2,300 ≈ 29,260, rounded to 29,000.

**R6. Main parts and reference durations** (FR-7)
The six main parts always run in this order, one after the other, so the critical path is all six.

| # | Main part | Reference duration | Basis |
|---|---|---|---|
| 1 | Design and building permit | 12 weeks | S20 (statutory processing time) |
| 2 | Groundworks | 13 weeks | 25 % × 52 = 13.0 |
| 3 | Frame | `round(floors × weeks per floor)` | S23 |
| 4 | Weathertight envelope | 10 weeks | 20 % × 52 = 10.4 → 10 |
| 5 | Technical installations and interior | 10 weeks | 20 % × 52 = 10.4 → 10 |
| 6 | Handover | 5 weeks | 10 % × 52 = 5.2 → 5 |

- **Construction weeks** = parts 2 to 6. **Total weeks** = 12 + construction weeks.
- Construction takes 41–52 weeks (9.5–12 months). That fits V1's 11–12 months for a simple site. V2's longer central-site figure (18–21 months, planned) is not modelled (§5).
- The adviser's duration suggestion for each part (FR-9) is its reference duration.

**R7. Site overhead** (FR-6)

- 0.300 MNOK per week, charged for every construction week (parts 2 to 6), idle weeks included. The permit phase has none.
- *Derivation:* common costs are 12.6 % of contract cost (P6s). Half of the 16 % general costs is added as running costs during construction. That gives 20.6 % × (35,000 ÷ 1.16) × 2,300 = 14.3 MNOK over 44–48 weeks, or 0.30–0.33 per week. Rounded to **0.300**.

**R8. Cost and completion of a plan** (FR-6, FR-8, FR-13)

- `baseCost = plotCost + buildingCost + 0.300 × construction weeks`. On the concept step (FR-6), construction weeks come from the reference durations; in the plan, from the student's estimates.
- `planCostExclReserve = baseCost + Σ upfront cost of the chosen responses (R11)`.
- `planCost = planCostExclReserve + reserveCost`.
- `planWeek = Σ estimate[1..6] + reserveWeeks`.
- The plan meets the targets when `planWeek ≤ target week` and `planCost ≤ target cost`. A plan that misses can still be approved, with a warning (FR-13).

**R9. Schedule estimate warning** (FR-15)
The adviser warns when `|estimate − reference| > 0.20 × reference` (strictly greater). The warning states the reference value and may cite a project as the reference research's §D allows. For example, with a reference of 10, estimates of 8 and 12 do not warn, but 7 does.

**R10. Known risks** (FR-10)
Each concept has four known risks: two ground risks that always apply on the central site (E4, E5), wind (E2), and one tied to the structural system (E3, E9 or E10). IDs and evidence follow `addendum.md` §4. E1 is the estimate overrun (R18) and E8 the change request (R23). E6 (price rise) and E7 (bankruptcy) are not known risks in v1 (§5).

| ID | Risk | Applies to | p | Hits part | Delay | Cost | Alternative when it occurs (R22) | Evidence (addendum / [R2] §C) |
|---|---|---|---|---|---|---|---|---|
| E4 | Archaeological find | Always (central site in the medieval town) | 30 % | 2 Groundworks | 8 wk | 1.000 | Extra archaeologists: delay halved, +1.000 | Monitoring of all digging required; a Bjørvika dig took ~6 months [SOURCED]. p and impact [ESTIMATE] |
| E5 | Contaminated ground | Always (central site) | 40 % | 2 Groundworks | 4 wk | 2.000 | On-site sorting, second excavator: delay halved, +0.500 | Oslo PBE; +2–6 weeks, +1–5 % [partly sourced]. Values [ESTIMATE] |
| E2 | Wind stops crane lifts, HMS reacts | All; **p = 5 % × floors** (15 % at 3 floors, 35 % at 7) | see left | 3 Frame | 1 wk | 0.200 | Mobile crane / new lift plan: delay 0, +0.400 | Crane out of service at ~20 m/s [partly sourced]. Growth with floors [ESTIMATE] |
| E9 | Frost and winter concreting | Cast-in-place only | 40 % | 3 Frame | 2 wk | 0.800 | Heating and covers: delay halved, +0.300 | No Norwegian figure found [ESTIMATE, weak] |
| E3 | Strike at a foreign supplier | Precast, steel | 25 % | 3 Frame | 4 wk | 0.000 | More expensive local supplier: delay halved, +1.200 | Finnish port strikes Feb–Apr 2024 [partly sourced]. Values [ESTIMATE] |
| E10 | Moisture in timber | CLT only | 40 % | 3 Frame | 3 wk | 0.500 | Weather tent: delay halved, +0.600 | NTNU ZEB lab; Danish damage fund [SOURCED]. Values [ESTIMATE] |

**R11. Responses and risk exposure** (FR-11, FR-21)
For a risk with probability p, delay d weeks and cost c, the **full impact** is `I = c + 0.300 × d`.

| Response | Upfront cost (in plan cost) | Impact if it occurs |
|---|---|---|
| Accept | 0 | d weeks, c |
| Reduce | 0.20 × I | ⌊d ÷ 2⌋ weeks (rounded **down**), c ÷ 2 |
| Transfer | 1.25 × p × c (an insurer's premium with a 25 % margin). Not offered when c = 0 | d weeks, 0 cost (the delay is not covered) |
| Avoid | 0.50 × I | Removed; the risk cannot occur |

- **Expected total** of a response = `upfront + p × (impact after the response, incl. site overhead)`.
- **Risk exposure** (FR-11) = Σ `p × impact after the response`. It is shown as expected cost incl. site overhead, expected delay in weeks, and expected cost excl. site overhead.
- When a risk occurs in stage 2, the impact of the chosen response applies (FR-21). Its delay counts as **idle weeks** on the part it hits.

**R12. Adviser suggestions in stage 1** (FR-9, FR-14)

- **Durations:** the reference durations (R6).
- **Response:** the one with the lowest expected total. On a tie, the one with the lower expected delay; if still tied, the first of accept, reduce, transfer, avoid.
- **Reserve:**
  - `reserveWeeks = round(0.10 × reference construction weeks + expected delay)`. The 0.10 is the mean of the deviation list (S24).
  - `reserveCost = 0.300 × reserveWeeks + expected cost excl. site overhead`.

**R13. Reserve during stage 2** (FR-12)

- During stage 2, `forecastCost` and `forecastWeek` are the visible forecast (R34).
- Cost reserve used = `min(reserveCost, max(0, forecastCost − planCostExclReserve))`.
- Time reserve used = `min(reserveWeeks, max(0, forecastWeek − Σ estimates))`.
- The reserve **runs out** when either overrun is larger than its reserve. Unused reserve is not spent: the final cost is what was actually spent.
- **When it is judged.** "The reserve ran out" (R28 and the debrief's reserve line) is judged once, on the final result: the final cost and week, where R34 = R24. During stage 2 the *Reserve igjen* card shows what is left, week by week, but a moment when the card reaches 0 does not count by itself. [Decided by Oskar 2026-12-07, to be presented to the group.]

**R14. Targets** (FR-1)

- **The reference plan:** 7 floors, steel, reference durations, the suggested responses and the suggested reserve (R12).
- `target week = reference plan's planWeek`.
- `target cost = reference plan's planCost`, rounded **up** to whole MNOK.
- With the current parameters: **target week 67, target cost 171 MNOK** (worked example (a)). The engine derives them, so they follow any change in the parameters.

**The puzzle the targets create.** Plan week and plan cost with the suggested responses and reserve, against week 67 and 171 MNOK. ✓ is on target, ≈ slightly over and ✗ clearly over (R29: the limits are week 71 and 179.550 MNOK):

| Floors | Cast-in-place | Precast | Steel | CLT |
|---|---|---|---|---|
| 3 | 64 ✓ · 259.040 ✗ | 64 ✓ · 261.175 ✗ | 63 ✓ · 262.163 ✗ | 61 ✓ · 263.875 ✗ |
| 4 | 66 ✓ · 215.662 ✗ | 65 ✓ · 217.518 ✗ | 64 ✓ · 218.517 ✗ | 62 ✓ · 220.244 ✗ |
| 5 | 68 ≈ · 193.459 ✗ | 67 ✓ · 195.339 ✗ | 65 ✓ · 197.849 ✗ | 63 ✓ · 198.794 ✗ |
| 6 | 71 ≈ · 177.617 ≈ | 68 ≈ · 178.921 ≈ | 66 ✓ · 181.443 ✗ | 64 ✓ · 182.405 ✗ |
| 7 | 73 ✗ · 166.667 ✓ | 70 ≈ · 167.995 ✓ | **67 ✓ · 170.229 ✓** | 65 ✓ · 171.210 ≈ |

How to read it:

- **7 floors are the cheapest height**, but only steel (week 67) and CLT (week 65) meet the target week there. Cast-in-place (73, clearly over) and precast (70, slightly over) are cheaper but too slow.
- **Cast-in-place meets the target week only at 3 or 4 floors**, and there the land costs 57.400 (4 floors) or 102.200 (3 floors) more than at 7 floors. Precast needs 5 floors or fewer.
- **CLT at 7 floors** is fastest and lands 0.210 MNOK over the target cost, which is slightly over, mainly because of its +5 % work cost. It is 0.981 dearer than steel; that is under the closeness threshold S42 (R30), 2 % of the target cost (3.420), and both are on target for the week, so the adviser says both work instead of recommending one firmly.
- **Only the reference plan is on target for both**, with 0.771 MNOK to spare. At 6 floors, cast-in-place and precast are slightly over on both; steel and CLT are clearly over on cost. At 5 floors or fewer every plan is clearly over on cost. The student must judge which miss to accept, or squeeze the estimates and reserve and see what stage 2 makes of it.

### Stage 2: execution

**R15. Seed stream** (FR-19, FR-30)
One pseudo-random stream gives numbers u in [0, 1); the architecture picks the generator (v0.5 has one). Numbers are drawn in this fixed order, which never depends on the student's choices:

1. Five draws, one each for main parts 2 to 6, for the deviation (R16).
2. One draw per known risk, in R10's table order, for occurrence (R17). An avoided risk still uses its draw, so the rest of the stream does not shift.
3. One draw per event, in event order, for the AI's reliability (R25). This group is always six draws (slots 9–14, AD-2), used in event order; a playthrough has at most 4 events (R17–R19, and R33 adds one only when there are fewer than 4), so six is enough. Unused draws are left unused.
4. Two draws for the opportunity (R33): slot 15 for whether one occurs and slot 16 for which one. They come after the reliability draws and are always drawn, whether or not an opportunity can occur, so slot 15 is a fixed index.

**R16. Actual durations** (FR-19)

- For parts 2 to 6: `actual[i] = round(reference[i] × (1 + deviation[i]))`, with `deviation[i] = list[floor(u × 5)]` from S24.
- The permit (part 1) always takes 12 weeks: the model assumes the municipality uses its whole statutory processing time (S20, at most 12 weeks).
- Actual durations do not depend on the estimates. The estimates only set the plan and decide which part overruns.

**R17. External risk events** (FR-19, FR-21)

- A known risk occurs if `u < p` and the student did not avoid it. At most two occur; if more qualify, the two with the lowest u are kept.
- If none qualifies, the non-avoided risk with the lowest `u ÷ p` occurs, so there is always at least one external event while one is possible.
- If every risk is avoided, there is no external event. Whether an opportunity occurs instead is decided by R33.

**R18. Estimate overrun (E1)** (FR-19)

- `gap[i] = actual[i] − estimate[i]` for parts 2 to 6. Part 1 is left out because a permit cannot be sped up. Its estimate is at least 12 (§1.1, revision 15) and it always takes 12 (R16), so its gap is never positive; a too cautious permit estimate shows in bridge step 2.
- The event hits the part with the largest positive gap; on a tie, the earlier part. Its size is the gap in weeks.
- If no gap is positive, one more external risk takes its place (the eligible risk with the next-lowest `u ÷ p`). If there is none, no event takes its place here; R33 then decides whether an opportunity occurs.

**R19. Event timing and idle weeks** (FR-18)

- Every event fires at the **start** of the main part it concerns. The change request fires at the start of part 5.
- Within one part the order is: estimate overrun, then external risks, then the change request, then the opportunity (R33).
- Two external risks at the same part come in R10's table order: E4 before E5 at groundworks, E2 before the system's risk at the frame. [Decided by Oskar 2026-12-07 in story 4.1, to be presented to the group.]
- A part's duration = work weeks + idle weeks. Overtime and hiring compress only work weeks. Risk delays, the change request's weeks and an opportunity's week are idle weeks.

**R20. Overtime** (FR-20)

- **Overtime:** 37.5 + 6.25 = 43.75 h a week, so output is ×7/6. `D = round(W × 6 ÷ 7)`, where W is the part's work weeks.
- Its extra cost is the premium only: `24 × 6.25 h × 650 × 0.4 = 39,000 NOK` = **0.039 MNOK per overtime week**, times D. The normal pay for the hours is already in the work cost, because the amount of work does not change.
- 6.25 h a week is exactly 25 h per 4 weeks, so this level stays within all caps for up to 32 weeks.
- **Heavy overtime:** choosing overtime a second time for the same part makes it 12.5 h a week. Output is ×4/3, so `D = round(W × 3 ÷ 4)`, and the premium is `24 × 12.5 × 650 × 0.4 = 0.078 MNOK per week`. This breaks the 10 h per week cap, so the adviser warns (FR-20), and the warning is logged.
- Caps are checked per main part. Overtime and hiring cannot be combined on one part in v1.

**R21. Hiring with crowding** (FR-20)

- The student hires `h` workers on the crew stepper, in steps of S37 (4), starting at 12 (S32). The lowest is one step (4). The highest is the largest step that fits within R32, today 16.
- Each hired worker gives 0.5 output (S33). With the planned crew S27 (24), the effective crew is `24 + 0.5h`, so `D = round(W × 24 ÷ (24 + 0.5h))`. In whole numbers this is `round(W × 48 ÷ (48 + h))`, which is exact.
- Extra cost = the unproductive half of the hired hours: `h × 37.5 × 650 × 0.5 = h × 12,187.5 NOK` per week, times D (rounded at the end).
- **With `h = 12`** (the default) the effective crew is 30, output ×1.25, `D = round(W × 0.8)`, and the extra cost is `146,250 NOK` = **0.14625 MNOK per week**. This is the rule before revision 6, so example (c) does not change. Example (f) shows every `h`.
- Overtime costs about 6 × 0.039 = 0.234 MNOK per week saved, less than the site overhead of 0.300, so it usually pays off. Hiring costs about 0.585 MNOK per week saved at any `h` before rounding (at 12: 4 × 0.14625): it is faster, but rarely pays off. More hired workers save more weeks at about the same price per week; rounding decides the rest (example (f)).
- **Which `h` each rule uses.** Rådgiver (R25) ranks the hire option at the default `h = 12`, because it compares listed options. R27, R28 and R30 use the `h` the student chose. The event card's hire option shows the forecast and the delta for the `h` on the stepper, and they update when it moves (epics story 4.7). Only Rådgiver's ranking stays at 12. [Confirmed by Oskar 2026-12-07.]
- **Why hiring costs what it does.** The extra cost stays as above, with no premium added [decided by Oskar 2026-12-07]. Besides the crowding, the figure also stands for what a hired crew brings with it: hotels and lodging, travel, tools and equipment. Hiring is already the dearest way to save a week (about 0.585 MNOK per week saved against 0.300 of site overhead). A higher figure would make it an option nobody should take, and the trade-off would be lost: hiring is the fastest option, and it can save the target week.

**R32. Site capacity** (FR-33)

- The planned crew plus the hired workers may never exceed the site capacity: `S27 + h ≤ S36`, today `24 + h ≤ 40`. So `h` is at most 16.
- At the highest `h` (16) the plus on the crew stepper is disabled, with "Maks 40 på byggeplassen samtidig" beside it.
- The first time the plus is disabled at an event, the adviser returns one capacity record that explains the limit. It does not repeat it at the same event. [ASSUMPTION: the group's "once" is read as once per event, not once per playthrough; §5 point 21.]
- Site capacity changes no cost or time by itself. It only limits the hire option (R21).

**R22. External risk event options** (FR-20, FR-21)

1. **Take the impact** under the chosen response (R11).
2. **The alternative** from R10, applied to the delay after the response. "Delay halved" means ⌊delay ÷ 2⌋, at the extra cost listed.
3. **Overtime on the affected part** (R20), if it is part 2 to 6. It compresses only the work weeks.

An avoided risk never fires (FR-21).

**R23. Change request (E8)** (FR-20)
One per playthrough, at the start of part 5:

- **Approve now:** +2.000 MNOK and +2 idle weeks on part 5.
- **Approve later** (a separate job after handover): +3.000 MNOK, no delay.

Approving now is usually cheaper (2.600 incl. site overhead against 3.000), but later protects the target week.

**R33. Opportunities** (FR-35, FR-19, FR-20)
Both opportunities come from v0.5 and keep its trade-off: money saved at the cost of time.

| ID | Event | Fires at start of | Take it | Decline |
|---|---|---|---|---|
| O1 | *Gjenbruk av steinmasser* | Part 2, groundworks | S39: −1.200 MNOK and +1 idle week | No change |
| O2 | *Rabatt mot senere fasadeleveranse* | Part 4, envelope | S40: −0.800 MNOK and +1 idle week | No change |

- **Whether one occurs.** Let `n` be the number of events after R17–R19, the change request (R23) included. If `n = 4`, no opportunity occurs. If `n = 3`, one occurs when slot 15 `u < S38` (30 %). If `n < 3`, one always occurs. At most one opportunity occurs per playthrough.
- **Which one.** `floor(u × 2)` with slot 16: 0 gives O1, 1 gives O2.
- **Options.** *Take it*: the saving and +1 idle week on the part it fires at (S39 or S40). *Decline*: no change. Taking it costs one week of site overhead (S14, 0.300), so O1 saves 0.900 net and O2 0.500.
- **Timing.** It fires at the start of its part, after any other event at that part (R19).
- **Otherwise an event like any other.** All other rules treat it as an event: the forecast (R24), Rådgiver's recommendation and reliability draw (R25) and AI-veien, the bridge (R26, in run 3 Rådgiver's choice), "right" recommendations (R27), the learning goals (R28) and the ranking (R30). The bridge, R25 and R27 need no change.
- **R28 "Time costs money".** The options' extra costs are compared with each other: declining costs 1.200 (O1) or 0.800 (O2) more than taking for one week saved, which is more than S14 × 1 week (0.300). Taking an opportunity therefore never misses "time costs money".
- **A consequence accepted** [confirmed by the group 2026-11-18]. A student who avoids every risk and has no overrun gets two events in total (the change request and the opportunity), one short of FR-19's 3–4. Allowing more than one opportunity would conflict with FR-35, so this edge case stays.

**R24. Forecast** (FR-22, FR-34)
The engine runs on from the current state with no new events (v0.5). Forecast final cost = cost so far + the remaining parts at their actual durations and current work modes + site overhead for every remaining construction week.

**R34. Visible forecast** (FR-22, FR-32, FR-34)
The forecast has two views of one replay. R24 is the **full forecast** and knows the actual duration of every part. R34 is the **visible forecast**, the one the student sees.

- **Definition.** As R24, but a part that has not started counts at the student's estimate, while a started or finished part counts at its actual duration. A part has started from its start week on, before its events are decided. Decided events apply, and undecided events do not. The estimate overrun (R18) is part of the actual duration, so it shows when its part starts, also before the student has decided what to do about it.
- **Where each view is used.**
  - R34 drives everything shown in stage 2: the top-bar cards, *Reserve igjen* (R13), the option deltas, the path comparison after each decision (FR-22) and the milestone status (FR-32).
  - R24 is used only for R25, R26, R27, R30 and AI-veien's final result (FR-26). What they use is R24's actual durations: R26, R27, R30 and AI-veien still include the events their own rules name. In R25 the engine uses R24 to rank the options. AI-veien after each decision is the opponent's own run (R25) at the same week, shown in R34 (revision 16).
- **Start and end.** With a permit estimate of 12, R34 at week 0 equals the plan without its reserve: `planCostExclReserve` (R8) and the sum of the estimates. The permit has already started, so it counts at its actual 12 weeks; with a permit estimate above 12 (it cannot be lower, §1.1), the week is earlier than the plan by the difference, and no time reserve is used (R13). The cost does not differ, because the permit has no site overhead (R7). When all parts have finished, R34 = R24 = the final cost and week. [ASSUMPTION, as in epics story 4.2: the upfront response costs (R11) are part of the cost so far in both views.]
- **When it moves.** At each part start, when that part's actual duration becomes known, and after each decision. Recomputing it in the weeks between gives the same figures.
- **Why the ranking does not change.** No option changes a part that has not started, so R24 − R34 is the same for every option: `0.300 × Σ (actual − estimate)` MNOK and `Σ (actual − estimate)` weeks over those parts. The ranking of the options and the difference between them are therefore the same in both views. A test asserts this over many seeds.

**R25. Rådgiver's recommendation, difficulty and AI-veien** (FR-1, FR-22, FR-26)

- The **best option** has the lowest forecast final cost. On a tie, the earlier forecast completion week wins; if still tied, the option listed first.
- Rådgiver recommends the best option if `u < reliability` (easy 1.0, medium 0.8, hard 0.6). Otherwise it recommends the option with the second-lowest forecast final cost.
- The recommendation is Rådgiver's: it is ranked from the student's state and shown with the student's path (*Din vei*).
- **AI-veien** (FR-22, FR-26) is the AI opponent's own run [decided by Oskar 2026-12-11, revision 16]. It plays the reference plan from R14 on the same plot and the same draws. Its events follow from that plan by R17–R19 and R33, so they can differ from the student's. At each of them it picks the best option by this rule in its own run, always (reliability 1.0, as on easy).
  - **After each decision** it is shown in R34 at the event's week. An opponent part counts as started only if it has started by that week and the student has started that part too. Of the opponent's events in that very week, only as many count as the student has met there. So the card never shows an actual duration or event before the student has met it. A student on the reference plan who follows Rådgiver on easy sees the same figures on both cards.
  - **In the debrief** it is the opponent's final result by R24. Example (l) works it on example (d)'s draws.

### Stage 3: debrief

**R26. Budget bridge** (FR-24)

| Step | Run | Cause = |
|---|---|---|
| 1 The plan | — | `planCostExclReserve − target cost` |
| 2 The schedule estimate | Plan with actual durations, no events | `run2 − planCostExclReserve` |
| 3 Events | Run 2 + all events, each handled as Rådgiver recommends it in that run | `run3 − run2` |
| 4 The student's decisions | The real playthrough | `final cost − run3` |

- The four causes add up exactly to `final cost − target cost`.
- **Run 3 decides from its own state.** Each event is decided by R25 (Rådgiver's recommendation) from the state of run 3, not from the student's state. The options can therefore differ from the student's. In example (d), groundworks is already on overtime in run 3 at E5, so overtime there is heavy overtime (R20), and Rådgiver's recommendation in run 3 takes it. [Decided by Oskar 2026-12-11, revision 14.]
- **Run 3 is Rådgiver's run on the student's plan, not AI-veien.** It keeps the student's plan and actual durations, so the four causes still sum to the student's result. AI-veien (R25) plays its own plan and is not part of the bridge. [Revision 16.]
- The reserve is a separate line showing how much of it was used (R13), not a cause.

**R27. "Right" recommendations** (FR-28)

- **Stage 2:** a recommendation is right when the final cost with it is **equal to or lower than** with the student's option. Only that one decision is swapped; the student's other decisions and all future events stay the same.
- **Later choices after the swap.** Each of the student's later decisions is made again in the swapped state, by option and `h`. Overtime and heavy overtime count as one choice. If the swapped state no longer offers that option, for example overtime on a part the AI's option hired for, the event's first option is used (the delay or the impact). [Decided by Oskar 2026-12-11, revision 14.]
- **Hiring with another `h`.** When Rådgiver recommends hiring, a student who hires has followed it, whatever `h` they chose: the recommendation is the option, and `h` is the student's fine-tuning within site capacity (R32). The "right" test swaps in Rådgiver's option at `h = 12`, as R25 ranks it. [Decided by Oskar 2026-12-07.]
- **Stage 1:** a duration suggestion is right when `|actual − suggestion| ≤ 0.20 × suggestion`. It counts as followed when the estimate equals the suggestion.
- The debrief shows: the number of recommendations, the number followed, the number right, and the number of right ones not followed.

**R28. Missed learning goals** (PRD §4.10, FR-27)

| Goal | Missed when (formal) |
|---|---|
| Time costs money | At some event, the student took the delay (the option with the latest completion), although a faster option had `extra cost < 0.300 × weeks it saves`. |
| Resources have limits | The student hired where overtime saved at least as many weeks for a lower extra cost, or kept heavy overtime after the cap warning. |
| Risk is managed | **At the time of the choice in stage 1**, the student accepted a known risk for which reduce or avoid had a strictly lower expected total (R11); or the cost or time reserve ran out (R13). Whether the risk occurred does not matter. |
| AI advice is worth weighing | In at least half of all recommendations (stage 1 durations and stage 2 events), the student followed one that was not right or ignored one that was right. |

**R29. Result bands** (FR-1, FR-26, FR-38)

The targets are a frame, not an exact answer. The final cost and the final week are each judged in one of three bands:

| Band | Cost | Week |
|---|---|---|
| On target | final cost ≤ target cost | final week ≤ target week |
| Slightly over | up to S41 (5 %) over the target cost | up to S41 (5 %) over the target week (rounded up to whole weeks) |
| Clearly over | more than S41 over | more than S41 over |

With the current targets the slightly-over limits are 171 × 1.05 = **179.550 MNOK** and 67 × 1.05 = 70.35 → **week 71**. The debrief shows the band, not a pass or fail on the exact figure. [ASSUMPTION: the 5 % band is a first proposal for the group to approve.]

The bands judge the result against the targets, so a run can be on target while far behind the student's own plan. The debrief's conclusion therefore also states the approved plan's finish week (incl. the reserve weeks, as the result section shows it) against the week the building was finished, e.g. *"Planen din sa ferdig uke 17, bygget ble ferdig uke 67."* (revision 15).

**R30. Decision impact ranking** (FR-38, FR-14)

- **Decisions measured against the result.** For floors, structural system, each risk response, the reserve and each stage 2 event, the impact is the change in final cost and final week if that one decision is replaced by the reference plan's choice (stage 1) or by the AI's recommendation (stage 2), with everything else unchanged.
- **What a stage 1 decision is compared with.** Floors and system are compared with the reference plan (7 floors, steel). Each risk response and the reserve are compared with the suggestion for the student's own concept (R12); for 7 floors and steel that is the reference plan.
- **A floors or system swap** keeps the student's estimates and reserve and carries the responses over. A known risk the swapped concept has that the student gave no response to gets its R12 suggestion. An event in the student's playthrough survives the swap only if the same event fires at the same part. Any other event is decided by the AI. Kept choices are made again as in R27.
- **The reserve row is always 0.** Unused reserve is not spent (R13), so swapping it never changes the result. The row stays, labelled small, and shows that the reserve did not change the result; how much of it was used is the reserve line of the bridge (R26). [Decided by Oskar 2026-12-11, revision 14.]
- **Estimates measured against the plan.** Actual durations do not depend on the estimates (R16), so swapping an estimate would barely move the final cost. An estimate's impact is instead what it hid from the plan: `0.300 × (actual − estimate)` MNOK and `actual − estimate` weeks for parts 2 to 6, and 0 MNOK with `actual − estimate` weeks for the permit (it has no site overhead). The estimate rows sum exactly to bridge cause 2 (R26), so the ranking and the bridge always agree. The permit estimate is at least 12 weeks (§1.1, revision 15) and the permit always takes 12 (R16), so its row never hides weeks: it is 0, or it says the plan was too cautious.
- **Wording.** Estimate rows say what the plan hid, not what the decision cost, because the money would have been spent anyway: *"Planen skjulte 6 uker og 1,8 MNOK"* for an estimate that was too low, and *"Planen var 2 uker for forsiktig (0,6 MNOK)"* for one that was too high. Other rows say how the result changed.
- **Ranking.** The debrief lists all decisions from the largest to the smallest absolute cost impact, with the week impact beside it, and shows the top three. Ties go to the earlier part, then to the earlier decision. A response sorts with its risk's part, and floors, system and the reserve have no part, so they come first. The order of decisions is floors, system, estimates, responses, reserve, events. A decision is labelled "liten betydning" (small) only when its cost impact is under S43 (0.900 MNOK) **and** its week impact is under 3 weeks, so a cheap decision that costs many weeks is never called small.
- **Closeness in stage 1.** When two options for a choice differ by less than S42 (2 % of the target cost, 3.420) and fall in the same week band (R29), the adviser says so ("both work; the difference is about X MNOK") instead of recommending one firmly. In Konsept the two options are the best and the second-best structural system at the student's floors, ranked by their suggested plans (R12) (revision 13). With S42 = 2 %, Konsept says "both work" at every allowed height from 3 to 7 floors; that is accepted.

### Across the stages: milestones

**R31. Milestones** (FR-32)

- **What a milestone is.** One main part's finish plus a target week. The name comes from a fixed list, one per part:

  | Part | Milestone |
  |---|---|
  | 1 Permit | *Tillatelse klar* |
  | 2 Groundworks | *Grunnarbeid ferdig* |
  | 3 Frame | *Råbygg ferdig* |
  | 4 Envelope | *Tett bygg* |
  | 5 Technical and interior | *Teknikk og innredning ferdig* |
  | 6 Handover | *Overlevert* |

- **Stage 1 (schedule step).** The student keeps 2 or 3 milestones, each on a different part. *Råbygg ferdig* and *Tett bygg* are pre-filled, so the step never blocks on milestones. A milestone's week starts at the plan's finish week for its part (the sum of the estimates up to and including that part, R8). A week the student has not edited follows the estimates when they change; an edited week stays as typed. A milestone week is a whole week ≥ 1.
- **Weeks.** A part's finish week is its start week plus its duration, as in R8. The milestone week has passed when the current week is greater than it.
- **Stage 2 status.** Status is re-checked every week and after every decision, like the forecast (FR-22). Each milestone has one of four states, checked in this order:
  1. *Nådd*: the part has finished, in or before the milestone week.
  2. *Ikke nådd*: the part finished after the milestone week, or the current week has passed the milestone week with the part unfinished.
  3. *I fare*: the visible forecast (R34, epics story 1.4) puts the part's finish after the milestone week. In that forecast a started or finished part counts at its actual duration and an unstarted part at the student's estimate.
  4. *Planlagt* (neutral): the visible forecast meets the milestone week.

  *Planlagt* is an addition to the three states in `EXPERIENCE.md`.
- **Debrief.** Each milestone shows its week, the part's actual finish week, and its final state: *Nådd*, with the weeks early if any, or *Ikke nådd* with the weeks late.
- **No effect on the result.** Milestones change no cost or time. They are not decisions in R30 and not part of R28.

---

## 4. Worked examples (with answers)

All amounts are in MNOK and all durations in weeks, rounded as in §0. Each example is an automated test (FR-31).

### Example (a): the reference plan end to end, and the targets

**Concept:** 7 floors, steel.

**Step 1. Area and plot (R1–R4)**

- Height = 7 × 4.0 = **28 m** ≤ 28 ✓. Footprint = 2,300 ÷ 7 = 328.57 → **329 m²**.
- Plot area = 2,300 ÷ (7 × 0.60) = 2,300 ÷ 4.2 = 547.62 → **548 m²** ≤ 2,000 ✓.
- Plot cost = 548 × 0.140 = **76.720**.

**Step 2. Building cost (R5)**

- Work cost = 66.700 × 1.02 = **68.034**. The height premium (S44) is calibrated to 7 floors, so its factor here is 1.
- Lifts: 7 floors → 2 lifts. Lift cost = 2 × 0.300 × 7 = **4.200**.
- Fire class: 7 floors ≥ 5 → BKL 3 → 1.500 + 1.800 = **3.300** (steel).
- Building cost = 68.034 + 4.200 + 3.300 = **75.534**.

**Step 3. Reference durations (R6)**

- Frame = round(7 × 1.2) = round(8.4) = **8**.
- Construction weeks = 13 + 8 + 10 + 10 + 5 = **46**. Total = 12 + 46 = **58**.

**Step 4. Base cost (R7, R8)**

- Site overhead = 0.300 × 46 = **13.800**.
- Base cost = 76.720 + 75.534 + 13.800 = **166.054**.

**Step 5. Known risks and suggested responses (R10–R12)**
The risks are E4 (p 30 %), E5 (40 %), E2 (5 % × 7 = 35 %) and E3 (25 %). Each cell shows the expected total = upfront + p × impact after the response.

| Risk | I = c + 0.3d | Accept | Reduce | Transfer | Avoid | Suggested |
|---|---|---|---|---|---|---|
| E4 (d 8, c 1.000) | 1.000 + 2.400 = 3.400 | 0.3 × 3.400 = **1.020** | 0.680 + 0.3 × (0.500 + 4 × 0.3) = 0.680 + 0.510 = **1.190** | 0.375 + 0.3 × 2.400 = **1.095** | **1.700** | **Accept** |
| E5 (d 4, c 2.000) | 2.000 + 1.200 = 3.200 | 0.4 × 3.200 = **1.280** | 0.640 + 0.4 × (1.000 + 0.600) = **1.280** | 1.000 + 0.4 × 1.200 = **1.480** | **1.600** | **Reduce** (tie with accept; lower expected delay 0.8 < 1.6) |
| E2 (d 1, c 0.200) | 0.200 + 0.300 = 0.500 | 0.35 × 0.500 = **0.175** | 0.100 + 0.35 × (0.100 + 0) = **0.135** | 0.0875 → 0.088, + 0.35 × 0.300 = **0.193** | **0.250** | **Reduce** |
| E3 (d 4, c 0) | 1.200 | 0.25 × 1.200 = **0.300** | 0.240 + 0.25 × 0.600 = **0.390** | not offered | **0.600** | **Accept** |

- Upfront cost = 0.640 (E5) + 0.100 (E2) = **0.740**.
- Expected delay = E4 0.3 × 8 + E5 0.4 × 2 + E2 0.35 × 0 + E3 0.25 × 4 = 2.4 + 0.8 + 0 + 1.0 = **4.2 weeks**.
- Expected cost excl. site overhead = E4 0.3 × 1.000 + E5 0.4 × 1.000 + E2 0.35 × 0.100 + E3 0 = 0.300 + 0.400 + 0.035 = **0.735**.

**Step 6. Suggested reserve (R12)**

- Reserve weeks = round(0.10 × 46 + 4.2) = round(4.6 + 4.2) = round(8.8) = **9**.
- Reserve cost = 0.300 × 9 + 0.735 = 2.700 + 0.735 = **3.435**.

**Step 7. Plan and targets (R8, R14)**

- Plan week = 58 + 9 = **67**.
- Plan cost = 166.054 + 0.740 + 3.435 = **170.229**.
- **Target week = 67. Target cost = 170.229 rounded up = 171 MNOK.**

### Example (b): fewer or more floors on the same site

Steel. Compare 4 floors with 7, then try 8.

| Step | 4 floors | 7 floors |
|---|---|---|
| Height (R4) | 16 m ✓ | 28 m ✓ |
| Plot area (R2) | 2,300 ÷ (4 × 0.60) = 2,300 ÷ 2.4 = 958.33 → **958 m²** | 2,300 ÷ 4.2 = 547.62 → **548 m²** |
| **Plot cost** (R3) | 958 × 0.140 = **134.120** | 548 × 0.140 = **76.720** |
| Work cost (R5, S44) | 68.034 × 812·7 ÷ (1,460·4) = **66.217** | 68.034 (height factor 1 at 7 floors) |
| Lifts | 1 × 0.300 × 4 = **1.200** | 2 × 0.300 × 7 = **4.200** |
| Fire class (S18, S19) | BKL 2 → **0** | BKL 3 → 1.500 + 1.800 = **3.300** |
| Frame | round(4 × 1.2) = round(4.8) = **5** | round(8.4) = **8** |
| Construction weeks | 13 + 5 + 10 + 10 + 5 = **43** | 13 + 8 + 10 + 10 + 5 = **46** |
| Site overhead | 0.300 × 43 = 12.900 | 0.300 × 46 = 13.800 |
| **Base cost** | 134.120 + 66.217 + 1.200 + 0 + 12.900 = **214.437** | 76.720 + 68.034 + 4.200 + 3.300 + 13.800 = **166.054** |
| Total weeks | 12 + 43 = **55** | 12 + 46 = **58** |

**Answer:**

- 4 floors cost 214.437 − 166.054 = **48.383 MNOK more**. The land costs 57.400 more. Against that, 4 floors save 3.000 on lifts, 3.300 on fire class, 0.900 of site overhead and 1.817 of height premium (S44).
- 7 floors take **3 weeks longer**. That is the time the target week has to absorb (R14).
- **8 floors:** 8 × 4.0 = 32 m > 28 m → **not allowed**. The adviser names the height limit.

### Example (c): an estimate overrun with three options

**The student's plan.**

- Concept: 7 floors, steel.
- Estimates: permit 12, groundworks 10, frame 7, envelope 8, technical and interior 8, handover 4 (total 49).
- Responses: all four risks accepted (upfront 0).
- Reserve: 4 weeks and 3.000.

**Stage 1 warnings (R9):**

- Groundworks: |10 − 13| = 3 > 2.6 → **warning** ("comparable projects: about 13 weeks").
- Frame: |7 − 8| = 1, not > 1.6 → no warning.
- Envelope and technical/interior: |8 − 10| = 2, not > 2.0 → no warning.
- Handover: |4 − 5| = 1, not > 1.0 → no warning.

**Plan (R8):**

- Estimated construction weeks = 10 + 7 + 8 + 8 + 4 = 37.
- Plan cost excl. reserve = 76.720 + 75.534 + 0.300 × 37 = 152.254 + 11.100 = **163.354**.
- Plan cost = 163.354 + 3.000 = **166.354** ≤ 171 ✓. Plan week = 49 + 4 = **53** ≤ 67 ✓. The plan looks comfortable.

**Actual durations (R16).** The seed gives groundworks +20 %, frame +10 %, envelope 0 %, technical and interior +30 %, handover −10 %.

| Part | Reference | Calculation | Actual | Estimate | Gap |
|---|---|---|---|---|---|
| Permit | 12 | fixed | 12 | 12 | 0 |
| Groundworks | 13 | 13 × 1.2 = 15.6 | **16** | 10 | **6** |
| Frame | 8 | 8 × 1.1 = 8.8 | **9** | 7 | 2 |
| Envelope | 10 | 10 × 1.0 | **10** | 8 | 2 |
| Technical and interior | 10 | 10 × 1.3 = 13.0 | **13** | 8 | 5 |
| Handover | 5 | 5 × 0.9 = 4.5 | **5** | 4 | 1 |

**The event (R18, E1):** the largest gap is groundworks, 6 weeks. At its start the foreman reports 16 weeks instead of 10.

**Options, forecast with no further events (R24).** Fixed costs = 76.720 + 75.534 = 152.254. The later parts take 9 + 10 + 13 + 5 = 37 weeks.

| Option | Groundworks | Extra cost | Construction weeks | Site overhead | **Forecast final cost** | **Week** |
|---|---|---|---|---|---|---|
| Take the delay | 16 | 0 | 16 + 37 = 53 | 15.900 | 152.254 + 15.900 = **168.154** | 12 + 53 = **65** |
| Overtime | round(16 × 6 ÷ 7) = round(13.71) = **14** | 14 × 0.039 = **0.546** | 51 | 15.300 | 152.254 + 15.300 + 0.546 = **168.100** | **63** |
| Hire 12 | round(16 × 0.8) = round(12.8) = **13** | 13 × 0.14625 = 1.90125 → **1.901** | 50 | 15.000 | 152.254 + 15.000 + 1.901 = **169.155** | **62** |

**Answer:**

- **Rådgiver recommends overtime** (168.100, the lowest). It saves 2 weeks, worth 0.600 in site overhead, for 0.546.
- Hiring is fastest (week 62) but costs 1.001 more than taking the delay.
- Overtime is 6.25 h a week, within the caps → no warning.
- If the student takes the delay, "time costs money" is missed: 0.546 < 0.300 × 2.

### Example (d): the budget bridge for the same playthrough

**Events (R17–R19):**

1. The estimate overrun on groundworks.
2. **E5 contaminated ground** occurs. It was accepted, so the impact is 4 idle weeks and 2.000. It fires at the start of groundworks, after the overrun. E4, E2 and E3 do not occur.
3. **E8 change request** at the start of technical and interior.

Difficulty: easy.

| Decision | Student chose | Rådgiver recommended (forecast from the student's state) |
|---|---|---|
| E1 overrun | Take the delay (16 weeks) | Overtime: 168.100 vs 168.154 |
| E5 occurs | Take the impact: +4 weeks, +2.000 | Alternative: ⌊4 ÷ 2⌋ = 2 weeks, 2.000 + 0.500 = 2.500. Forecast 171.254 (week 67) vs 171.354 (week 69) |
| E8 change | Later: +3.000, 0 weeks | Now: +2.000, +2 weeks. Forecast 173.954 (week 71) vs 174.354 (week 69) |

**The four runs (R26)**, with fixed costs 152.254 in every run:

| Run | Construction weeks | Site overhead | Event costs | Final cost | Week |
|---|---|---|---|---|---|
| Plan excl. reserve | 37 (estimates) | 11.100 | 0 | **163.354** | 49 |
| Run 2: actual durations, no events | 16 + 9 + 10 + 13 + 5 = 53 | 15.900 | 0 | **168.154** | 65 |
| Run 3: events, Rådgiver's choices | (12 + 4) + 9 + 10 + (13 + 2) + 5 = 55 | 16.500 | 0.546 + 2.390 + 2.000 = 4.936 | **173.690** | 67 |
| Run 4: student's choices | (16 + 4) + 9 + 10 + 13 + 5 = 57 | 17.100 | 2.000 + 3.000 = 5.000 | **174.354** | 69 |

**E5 in run 3 (R26).** The table above ranks E5 from the student's state, where groundworks has no overtime. In run 3 Rådgiver's choice at E1 has already put groundworks on overtime (14 work weeks), so E5's third option (R22) is heavy overtime (R20):
- Work: round(16 × 3 ÷ 4) = 12 weeks.
- Premium: 0.078 × 12 = 0.936, less the 0.546 already paid = 0.390.
- With the impact (+4 idle weeks, +2.000), the effect is 4 idle weeks and 2.390.

| E5 option in run 3 | Construction weeks | Forecast final cost | Week |
|---|---|---|---|
| Take the impact | 14 + 4 + 37 = 55 | 152.254 + 16.500 + 0.546 + 2.000 = 171.300 | 67 |
| Alternative | 14 + 2 + 37 = 53 | 152.254 + 15.900 + 0.546 + 2.500 = 171.200 | 65 |
| Heavy overtime | 12 + 4 + 37 = 53 | 152.254 + 15.900 + 0.546 + 2.390 = **171.090** | **65** |

Run 3 takes heavy overtime (lowest forecast final cost, R25). At E8 it approves now, as above.

**The bridge (target cost 171.000):**

| Cause | Calculation | MNOK |
|---|---|---|
| 1 The plan | 163.354 − 171.000 | **−7.646** |
| 2 The schedule estimate | 168.154 − 163.354 | **+4.800** |
| 3 Events | 173.690 − 168.154 | **+5.536** |
| 4 The student's decisions | 174.354 − 173.690 | **+0.664** |
| **Sum** | −7.646 + 4.800 + 5.536 + 0.664 | **+3.354** |
| Check: final − target | 174.354 − 171.000 | **+3.354** ✓ |

**Reserve line (R13):**

- Cost: 174.354 − 163.354 = 11.000 > 3.000, so all **3.000** is used.
- Time: 69 − 49 = 20 weeks > 4 weeks of reserve.
- The reserve ran out.

**Final result:** week 69 against target 67, and 174.354 against target 171. Both are slightly over (R29). Run 3, Rådgiver's run on this plan, ends at week 67 and 173.690: on target for the week, slightly over on cost. AI-veien (FR-26) plays its own plan on these draws: example (l).

**AI trust (R27):**

- **Stage 2** (one decision swapped at a time in the student's playthrough):
  - Overtime: 0.054 lower → right.
  - E5 alternative: 0.100 lower → right.
  - Change now: 0.400 lower → right.
  - So 3 recommendations, 0 followed, 3 right.
- **Stage 1** (suggestion vs actual, within 20 %):
  - Permit 12 vs 12: right, followed.
  - Groundworks 13 vs 16: 3 > 2.6, not right.
  - Frame 8 vs 9: 1 ≤ 1.6, right.
  - Envelope 10 vs 10: right.
  - Technical and interior 10 vs 13: 3 > 2.0, not right.
  - Handover 5 vs 5: right.
  - So 6 suggestions, 1 followed, 4 right.
- **Totals:** 9 recommendations, 1 followed, 7 right, 6 right ones not followed.

**Missed learning goals (R28):**

- **Time costs money:** missed. At the overrun, 0.546 < 0.600. At E5, 0.500 < 0.300 × 2.
- **Resources have limits:** not missed.
- **Risk is managed:** missed, judged on expected cost at the time of the choice.
  - **E2** was accepted at an expected total of 0.175, while reduce was 0.135.
  - **E5**, the risk that actually occurred, does **not** count: accept and reduce were tied at 1.280.
  - **E4** and **E3**: accept was the cheapest.
  - The reserve also ran out.
- **AI advice is worth weighing:** missed. 6 of 9 recommendations were right and ignored (6 ≥ 4.5).

### Example (e): R31, milestones in the playthrough of examples (c) and (d)

**Stage 1.** The student keeps the two pre-filled milestones and does not edit their weeks, so they follow the estimates in example (c):

- *Råbygg ferdig*: permit 12 + groundworks 10 + frame 7 = **week 29**.
- *Tett bygg*: 29 + envelope 8 = **week 37**.

**Stage 2.** Visible forecast as in R34: a started part counts at its actual duration, an unstarted part at the estimate.

| Moment | Frame finish (visible) | *Råbygg ferdig* | Envelope finish (visible) | *Tett bygg* |
|---|---|---|---|---|
| Week 0 | 12 + 10 + 7 = 29 | *Planlagt* (29 ≤ 29) | 29 + 8 = 37 | *Planlagt* (37 ≤ 37) |
| Week 12, after E1 and E5 are decided as in (d) | groundworks 12 + 16 + 4 = 32, so 32 + 7 = **39** | *I fare* (39 > 29) | 39 + 8 = **47** | *I fare* (47 > 37) |
| Week 30 (groundworks still running) | 39 | *Ikke nådd* (30 > 29, frame unfinished) | 47 | *I fare* (47 > 37) |

**Debrief.** Actual finishes: frame 32 + 9 = **41**, envelope 41 + 10 = **51**.

| Milestone | Week | Actual | State |
|---|---|---|---|
| *Råbygg ferdig* | 29 | 41 | *Ikke nådd*, 12 weeks late |
| *Tett bygg* | 37 | 51 | *Ikke nådd*, 14 weeks late |

**Variant: an edited week.** Suppose the student had typed week 41 for *Råbygg ferdig*. The week stays 41 whatever the estimates become. It is *Planlagt* at week 0 (29 ≤ 41) and at week 12 (39 ≤ 41), and the frame finishes in week 41, so it ends *Nådd*, on time.

The final cost (174.354) and week (69) are the same as in example (d): milestones change nothing (R31).

### Example (f): R21 and R32, every crew size at the overrun in example (c)

The event is the groundworks overrun in example (c): W = 16 work weeks. Fixed costs are 152.254, and the later parts take 37 weeks. Taking the delay gives **168.154** in week 65.

| h | Crew (24 + h) | D = round(16 × 24 ÷ (24 + 0.5h)) | Extra cost (h × 12,187.5 NOK × D) | Forecast final cost | Week | Against taking the delay |
|---|---|---|---|---|---|---|
| 4 | 28 | round(14.77) = **15** | 48,750 × 15 = **0.731** | 152.254 + 0.300 × 52 + 0.731 = 168.585 | 64 | **+0.431** |
| 8 | 32 | round(13.71) = **14** | 97,500 × 14 = **1.365** | 152.254 + 0.300 × 51 + 1.365 = 168.919 | 63 | **+0.765** |
| 12 | 36 | round(12.80) = **13** | 146,250 × 13 = **1.901** | 152.254 + 0.300 × 50 + 1.901 = 169.155 | 62 | **+1.001** |
| 16 | 40 | round(12.00) = **12** | 195,000 × 12 = **2.340** | 152.254 + 0.300 × 49 + 2.340 = 169.294 | 61 | **+1.140** |

**Answer:**

- The `h = 12` row is the "Hire 12" row of example (c), unchanged.
- `h = 20` is not possible: 24 + 20 = 44 > 40 (R32). At `h = 16` the plus is disabled.
- Overtime still gives D = round(16 × 6 ÷ 7) = 14 for 0.546. Hiring 4 (15 weeks, 0.731) or 8 (14 weeks, 1.365) saves no more weeks for a higher cost, so either misses "resources have limits" (R28). Hiring 12 or 16 saves more weeks than overtime, so it does not.
- Rådgiver ranks the hire option at `h = 12` (R25), so its recommendation is overtime, as in example (c), whatever `h` the student picks.

### Example (g): R33, an opportunity in the playthrough of example (d)

*Re-based:* the epics file (story 1.3) wrote this example against the old target of 169 MNOK, before the fire rule (revision 3). Here it uses the current figures from example (d) and the 171 MNOK target. The method and the weeks are unchanged. Every cost figure taken from example (d) is 1.800 higher than in the epics file and the target 2.000 higher, so bridge cause 1 and the sum are each 0.200 lower (epics: 171.654, 171.100 and +2.654).

The playthrough is example (d), but slot 15 = 0.20 and slot 16 = 0.20. (Example (d) itself, and the examples built on it, (e) and (k), read slot 15 ≥ 0.30, so no opportunity occurs there. Examples (c) and (f) stop at the overrun, before any opportunity.)

**Does one occur (R33)?** The events after R17–R19 are E1, E5 and E8, so `n = 3`. Slot 15: 0.20 < 0.30 (S38), so an opportunity occurs. Slot 16: floor(0.20 × 2) = floor(0.40) = 0, so it is **O1** *Gjenbruk av steinmasser*, at the start of groundworks, after E1 and E5 (R19).

**Options, forecast from the student's state (R24).** The student has taken the delay at E1 and the impact at E5, so groundworks is 16 + 4 = 20 weeks. The forecast has no new events, so the change request is not in it.

| Option | Groundworks | Event costs | Construction weeks | Site overhead | **Forecast final cost** | **Week** |
|---|---|---|---|---|---|---|
| Take it | 16 + 4 + 1 = 21 | 2.000 − 1.200 = 0.800 | 21 + 37 = 58 | 17.400 | 152.254 + 17.400 + 0.800 = **170.454** | **70** |
| Decline | 20 | 2.000 | 57 | 17.100 | 152.254 + 17.100 + 2.000 = **171.354** | **69** |

Rådgiver recommends taking it (lowest forecast final cost, R25; difficulty easy).

**The playthrough.** The student takes O1 and later handles E8 as in example (d) (later, +3.000):

- **Take it:** 174.354 − 1.200 + 0.300 = **173.454**, week 69 + 1 = **70**.
- **Decline** (for comparison): **174.354**, week **69**, exactly example (d).

**Run 3 (R26).** Rådgiver recommends O1 in run 3 too, so run 3 is 173.690 − 1.200 + 0.300 = **172.790**, week 67 + 1 = **68**.

**The bridge for the student who takes it (target cost 171.000):**

| Cause | Calculation | MNOK |
|---|---|---|
| 1 The plan | 163.354 − 171.000 | **−7.646** |
| 2 The schedule estimate | 168.154 − 163.354 | **+4.800** |
| 3 Events | 172.790 − 168.154 | **+4.636** |
| 4 The student's decisions | 173.454 − 172.790 | **+0.664** |
| **Sum** | −7.646 + 4.800 + 4.636 + 0.664 | **+2.454** |
| Check: final − target | 173.454 − 171.000 | **+2.454** ✓ |

The opportunity saves 0.900 net in both run 3 and run 4, so it moves cause 3 and leaves cause 4 as in example (d). The bands do not change (R29): 173.454 and week 70 are both slightly over (limits 179.550 and week 71).

### Example (h): R34, the visible forecast in example (c)

*Re-based:* the epics file (story 1.4) wrote this example before the fire rule (revision 3). Here it uses the current figures from example (c). Every cost is 1.800 higher than in the epics file; the weeks and the differences are unchanged.

Fixed costs are 152.254. The estimates are 12, 10, 7, 8, 8, 4 and the actual durations 12, 16, 9, 10, 13, 5. At week 12 groundworks starts, so it counts at its actual duration (16, or 14 with overtime and 13 with 12 hired). The four later parts count at their estimates in R34, 7 + 8 + 8 + 4 = 27 weeks, and at their actual durations in R24, 9 + 10 + 13 + 5 = 37 weeks.

| Moment | Construction weeks (R34) | Visible cost (R34) | Visible week | Full cost (R24) | Full week |
|---|---|---|---|---|---|
| Week 0 | 10 + 27 = 37 | 152.254 + 0.300 × 37 = **163.354** | 12 + 37 = **49** | 168.154 | 65 |
| Week 12, take the delay | 16 + 27 = 43 | 152.254 + 0.300 × 43 = **165.154** | 12 + 43 = **55** | 168.154 | 65 |
| Week 12, overtime | 14 + 27 = 41 | 152.254 + 0.300 × 41 + 0.546 = **165.100** | 12 + 41 = **53** | 168.100 | 63 |
| Week 12, hire 12 | 13 + 27 = 40 | 152.254 + 0.300 × 40 + 1.901 = **166.155** | 12 + 40 = **52** | 169.155 | 62 |

**Answer:**

- At week 0 the visible forecast is the plan without its reserve (163.354, week 49). The full forecast is 4.800 and 16 weeks higher, and the student does not see that.
- At week 12 each option is 3.000 and 10 weeks below R24, because the later parts hide 2 + 2 + 5 + 1 = 10 weeks and 0.300 × 10 = 3.000.
- Overtime still wins by 0.054 over taking the delay: 165.154 − 165.100 in R34 and 168.154 − 168.100 in R24. The order is the same in both: overtime, take the delay, hire 12.
- Groundworks starts with the overrun in view, so the forecast is 165.154 and week 55 before the student decides. Taking the delay leaves it there.

### Example (i): R15, seed 115 (the group number) on the reference plan

Generator: mulberry32 from v0.5 (`ByggAPP/src/engine/game.ts` at git tag `v0.5`, the folder's name at the time; the file was removed in story 1.6). The test compares to 4 decimals. The values were checked by running the generator on 2026-11-18 and again on 2026-11-25 (story 1.5).

| Slots | Used for | Values | Result |
|---|---|---|---|
| 0–4 | Deviation, parts 2–6 (R16) | 0.2682, 0.9728, 0.9265, 0.2672, 0.5870 | 0 %, +30 %, +30 %, 0 %, +10 %. Actual 13, 10, 13, 10, 6 |
| 5–8 | E4, E5, E2, E3 (R17) | 0.6846, 0.0470, 0.4766, 0.7998 | Only E5 occurs (0.0470 < 0.40) |
| 9–14 | Reliability (R25) | 0.7585, 0.5543, 0.6627, 0.6074, 0.7396, 0.6515 | Event order E5, E1, E8. Medium: best each time. Hard: second-best, best, second-best |
| 15–16 | Opportunity (R33, epics story 1.3) | 0.5104, 0.4384 | n = 3, 0.5104 ≥ 0.30, so none |

The overrun (R18) hits the envelope: the gaps are 0, 2, 3, 0, 1 with estimates at reference. **If the student avoids E5**, every other slot keeps its value, no risk qualifies, and E2 occurs with the lowest u ÷ p (1.362, against E4 2.282 and E3 3.199). That shows an avoided risk does not shift the stream.

### Example (j): R29, targets 171 MNOK and week 67

The limits are 171 × 1.05 = 179.550 and 67 × 1.05 = 70.35, rounded up to week 71.

| Final cost | Band | Final week | Band |
|---|---|---|---|
| 171.000 | *På mål* | 67 | *På mål* |
| 174.354 (example d) | *Litt over* | 69 (example d) | *Litt over* |
| 179.550 | *Litt over* | 71 | *Litt over* |
| 179.551 | *Klart over* | 72 | *Klart over* |

### Example (k): R30, the playthrough in example (d)

Final 174.354, week 69. Estimate rows are measured against the plan, the other rows against the result.

| Rank | Decision | Student → compared with | Cost | Weeks | Label | Debrief wording |
|---|---|---|---|---|---|---|
| 1 | Groundworks estimate | 10, actual 16 | +1.800 | +6 | | Planen skjulte 6 uker og 1,8 MNOK |
| 2 | Technical and interior estimate | 8, actual 13 | +1.500 | +5 | | Planen skjulte 5 uker og 1,5 MNOK |
| 3 | E5 response | Accept → reduce: +0.640 upfront, −1.000, −2 weeks | −0.960 | −2 | | |
| 4 | Frame estimate | 7, actual 9 | +0.600 | +2 | small | Planen skjulte 2 uker og 0,6 MNOK |
| 5 | Envelope estimate | 8, actual 10 | +0.600 | +2 | small | Planen skjulte 2 uker og 0,6 MNOK |
| 6 | E8 event | Later → now | −0.400 | +2 | small | |
| 7 | Handover estimate | 4, actual 5 | +0.300 | +1 | small | Planen skjulte 1 uke og 0,3 MNOK |
| 8 | E5 event | Impact → alternative | −0.100 | −2 | small | |
| 9 | E2 response | Accept → reduce: upfront only, it did not occur | +0.100 | 0 | small | |
| 10 | E1 event | Delay → overtime | −0.054 | −2 | small | |

- Permit estimate, E4, E3, floors and system equal the reference, so they are 0. The reserve is also 0, because unused reserve is not spent (R13).
- Frame and envelope tie at 0.600; the earlier part goes first.
- The estimate rows sum to 1.800 + 1.500 + 0.600 + 0.600 + 0.300 = **4.800** MNOK and 6 + 5 + 2 + 2 + 1 = **16** weeks. That is bridge cause 2 in example (d) (168.154 − 163.354) and run 2's week 65 against the plan's week 49 ✓.
- Labels with S43: rows 1–3 are at or above 0.900 MNOK, so not small. Rows 4–10 are under 0.900 and under 3 weeks, so small. The top three the debrief shows are rows 1–3.

**Closeness (R30, stage 1, S42 = 3.420).** Plan costs and weeks from the table under R14:

| Floors | Options | Difference | Week bands | Adviser |
|---|---|---|---|---|
| 7 | Steel 170.229 (week 67) and CLT 171.210 (week 65) | 0.981 | both on target | Both work, "about 1 MNOK" |
| 4 | Precast 217.518 (week 65) and steel 218.517 (week 64) | 0.999 | both on target | Both work, "about 1 MNOK" |
| 5 | Precast 195.339 (week 67) and CLT 198.794 (week 63) | 3.455 ≥ 3.420 | both on target | Recommends precast firmly |
| 6 | Precast 178.921 (week 68) and steel 181.443 (week 66) | 2.522 | slightly over and on target | Recommends firmly: the week bands differ |

### Example (l): R25, AI-veien on the draws of example (d)

*Added in revision 16.* The student and the draws are those of example (d). AI-veien plays the reference plan (R14, example (a)): estimates 12, 13, 8, 10, 10, 5 (46 construction weeks), E5 and E2 reduced (upfront 0.740), reserve 9 weeks and 3.435. Fixed costs are 152.254 as in (d), so every cost below is 152.254 + 0.300 × construction weeks + 0.740 + event costs.

**Actual durations (R16)** are those of (c): 12, 16, 9, 10, 13, 5. They do not depend on the plan.

**Events (R17–R19, R33):**

- **E5** occurs as in (d). It was reduced, so the impact is 2 idle weeks and 1.000.
- **E1:** the gaps against the reference estimates are groundworks 16 − 13 = 3, frame 1, envelope 0, technical and interior 3, handover 0. The tie at 3 goes to the earlier part, so E1 hits groundworks with 3 weeks, not 6 as for the student.
- **E8** at the start of technical and interior. With n = 3 and slot 15 ≥ 0.30 there is no opportunity.

**The opponent's choices (R25, the best each time).** The later parts take 9 + 10 + 13 + 5 = 37 weeks.

| Event (week) | Option | Construction weeks | Forecast final cost | Week |
|---|---|---|---|---|
| E1 (12) | Take the delay | 16 + 37 = 53 | 152.254 + 15.900 + 0.740 = 168.894 | 65 |
| | **Overtime**: 14 weeks, 0.546 | 51 | 152.254 + 15.300 + 0.740 + 0.546 = **168.840** | **63** |
| | Hire 12: 13 weeks, 1.901 | 50 | 152.254 + 15.000 + 0.740 + 1.901 = 169.895 | 62 |
| E5 (12) | Take the impact | 14 + 2 + 37 = 53 | 152.254 + 15.900 + 0.740 + 0.546 + 1.000 = 170.440 | 65 |
| | Alternative: ⌊2 ÷ 2⌋ = 1 week, 1.000 + 0.500 | 14 + 1 + 37 = 52 | 152.254 + 15.600 + 0.740 + 0.546 + 1.500 = 170.640 | 64 |
| | **Heavy overtime**: 12 weeks, 0.390, with the impact | 12 + 2 + 37 = 51 | 152.254 + 15.300 + 0.740 + 0.546 + 1.390 = **170.230** | **63** |
| E8 (45) | **Approve now** | 14 + 9 + 10 + 15 + 5 = 53 | 152.254 + 15.900 + 0.740 + 0.546 + 1.390 + 2.000 = **172.830** | **65** |
| | Approve later | 51 | 152.254 + 15.300 + 0.740 + 0.546 + 1.390 + 3.000 = 173.230 | 63 |

Heavy overtime at E5 is worked as in example (d): round(16 × 3 ÷ 4) = 12 work weeks, 0.078 × 12 = 0.936 less the 0.546 already paid = 0.390, plus the impact's 1.000 and 2 idle weeks. E8 fires at week 12 + 14 + 9 + 10 = 45.

**Final result (R24):** week 65 and 172.830: on target for the week, slightly over on cost (R29).

**After each of the student's decisions (R34).** The student of (d) meets E1 and E5 at week 12, with the permit and groundworks started, and E8 at week 51, with five parts started.

- **After E1:** one event met at week 12, so the opponent's E1 counts and its E5 does not yet. Groundworks is 14 weeks and the later parts count at the reference estimates 8 + 10 + 10 + 5 = 33: 152.254 + 14.100 + 0.740 + 0.546 = **167.640**, week 12 + 47 = **59**.
- **After E5:** both count. Groundworks is still 14 weeks (12 + 2 idle): 167.640 + 1.390 = **169.030**, week **59**.
- **After E8:** the opponent's technical and interior started at week 45, and its E8 is decided. Handover starts at week 60, so it counts at its estimate 5, which is also its actual duration: **172.830**, week **65**.

**Compared:** Din vei ends at week 69 and 174.354, and Rådgiver's run 3 at week 67 and 173.690 (the bridge in (d) does not change). AI-veien ends 1.524 lower and 4 weeks earlier than the student: its estimates hid less, so E1 is 3 weeks instead of 6, and E5 was reduced in stage 1.

---

## 5. Open points for the group

**Values to approve** (all [ESTIMATE]):

1. **The site:** 140,000 NOK/m² plot (P4a × P5a), 60 % BYA (lowered from P5a's 80 %), 28 m, 2,000 m² available. Land dominates the budget: 77–179 MNOK against about 76 for the building.
2. **Fire costs have no Norwegian price.** No Norwegian price was found for any part of S19. The shared 1.500 and CLT's 1.000 are estimates, and steel's 1.800 is a UK rate not adjusted to Oslo. One Norwegian quote would improve them (fire research §7).
3. **E2 wind: p = 5 % × floors.** The growth with floors is a design choice. Impact is 1 week and 0.200.
4. **Site overhead 0.300 per week** and **work cost 29,000 NOK/m²** (R5, R7). These decide whether overtime pays off.
5. **System factors** 0.96 / 1.00 / 1.02 (only CLT's 1.05 is sourced), and **precast frame 1.5 weeks per floor**. P12 said 1.0, which would make precast identical to steel in speed and cheaper.
6. **Lift rule** (1 or 2 lifts, 0.300 per lift per floor). No source gives a lift cost.
7. **Deviation list** −10 % to +30 %. **Permit fixed at 12 weeks.**
8. **Labour:** crew 24, 650 NOK/h, overtime level 6.25 h a week, 4 to 16 hired in steps of 4 (default 12) at 0.5 output, site capacity 40 workers (S36).
9. **Risk values** (R10) and **response prices** (reduce 20 % of I, transfer 125 % of p × c, avoid 50 % of I).
10. **Change request** sizes (2.000 + 2 weeks now, 3.000 later), and **opportunity** values (R33): chance 30 % at n = 3 (S38), O1 −1.200 and +1 idle week (S39), O2 −0.800 and +1 idle week (S40).
11. **AI reliability** 100 / 80 / 60 %.

**Design decisions to confirm:**

12. **The targets leave exactly one plan on target for both** (7 floors, steel, suggested reserve). CLT at 7 floors is 0.210 over and counts as slightly over (R29); the adviser treats the two as equal (R30, S42; example (k)). A CLT extra of 0.790 or less would put CLT on target too, ending the single-solution puzzle (fire research §6.3). That is a design decision.
13. **The PRD needs edits** to match the single site:
    - FR-3 ("choose one of three plots") becomes a fixed site that only shows its land price and limits.
    - FR-10 ("risks depend on the plot") becomes "depend on floors and structural system".
    - FR-4 should mention the fire-class step.
    - §4.10's risk condition should say "expected cost at the time of the choice".
14. **The risk goal compares only accept with reduce/avoid**, following the wording of PRD §4.10. A stricter version would also flag overpaying (avoiding a risk whose expected cost is lower than the avoid price, as FR-36 proposes). Ties do not count as missed (E5 in example (d)).
15. **Known risks per concept are fixed at four** (E4, E5, E2 and one system risk). E6 (price rise) and E7 (bankruptcy) from the addendum are not used. They could come back only as fallback events (R18); R33 uses only O1 and O2.
16. **V2** (central infill sites take 18–21 months, planned) is not modelled. Adding it would lengthen every concept equally and does not change the puzzle.
17. The warning threshold is 20 % (±30 % is the alternative). Target cost is rounded up to whole MNOK.
18. The "AI advice" goal counts stage 1 suggestions, and "followed" in stage 1 means the estimate equals the suggestion exactly.
19. All main parts run in sequence, so the critical path is always all six.
20. Milestones (FR-32) are specified in R31 (revision 5). Site capacity (FR-33) is specified in R32 (revision 6). Opportunities (FR-35) are specified in R33 (revision 7). The visible forecast (FR-34) is specified in R34 (revision 8). No rule gap remains (epics story 1.5). R20, R22 and R23 are worked in examples (c) and (d) (overtime, the E5 alternative, the E8 change request) without being named by id.
21. **The capacity record comes once per event** (R32). The confirmed wording says the adviser explains the limit "once". This document reads that as once per hiring decision. Once per playthrough is the alternative.

---

## Appendix A: All concepts at reference durations

Base cost (R8) with reference durations, before responses and reserve. Total weeks in brackets. Lift and fire-class costs and the height premium (S44) are included.

| Floors | Plot area | Plot cost | Lifts | Fire class | Cast-in-place | Precast | Steel | CLT |
|---|---|---|---|---|---|---|---|---|
| 3 | 1,278 | 178.920 | 0.900 | BKL 2: 0 | 254.830 (56) | 257.105 (55) | 258.093 (54) | 259.725 (53) |
| 4 | 958 | 134.120 | 1.200 | BKL 2: 0 | 211.442 (58) | 213.438 (56) | 214.437 (55) | 216.084 (54) |
| 5 | 767 | 107.380 | 3.000 | BKL 3: 1.5 · steel 3.3 · CLT 2.5 | 189.154 (60) | 191.174 (58) | 193.684 (56) | 194.549 (55) |
| 6 | 639 | 89.460 | 3.600 | BKL 3: 1.5 · steel 3.3 · CLT 2.5 | 173.007 (62) | 174.751 (59) | 177.273 (57) | 178.155 (56) |
| 7 | 548 | 76.720 | 4.200 | BKL 3: 1.5 · steel 3.3 · CLT 2.5 | 162.052 (64) | 163.820 (61) | **166.054 (58)** | 166.955 (57) |
| 8 | 479 | 67.060 | — | — | not allowed (32 m > 28 m) | | | |

The suggested responses (R12) are the same in every concept:

- **E4 accept** and **E5 reduce** (a tie, broken by lower expected delay).
- **E2:** reduce at 5 floors or more (p ≥ 25 %; at 25 % it is a tie broken by lower expected delay), accept at 3–4 floors.
- **System risk:** E3 accept; E9 reduce (a tie broken by lower expected delay); E10 reduce.

These choices, plus the reserve rule, give the plan weeks and costs in R14's puzzle table.
