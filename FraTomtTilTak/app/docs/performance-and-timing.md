# Performance and session timing (story 6.5)

This is the protocol and the results sheet for measuring speed and session length, so that NFR-3, NFR-4,
SM-1 and SM-2 are measured instead of assumed. Each round fills in the tables below. The manual test plan
(story 6.3) is in [manual-test-plan.md](manual-test-plan.md).

## The measuring panel

Add `&maaling` to the game's address. Use `?ramme&maaling`, or `?spill&maaling` once the landing page opens
the game at `?spill` (PR #137). A small "Måling" button then shows at the bottom left. It is folded, so the tester does not play against a running clock. The observer clicks it to see the rows:

| Row               | What it shows                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| Planlegging       | Time from Start until "Start byggingen"                                                             |
| Gjennomføring     | Time in stage 2, until the last event is decided and the run ends                                   |
| Evaluering        | Time in the debrief so far                                                                          |
| Totalt            | The three together                                                                                  |
| Bilder per sekund | The 3D card's frame rate over the last second, and the lowest second so far; "ikke målt" without 3D |
| Kvalitet          | The 3D card's quality step: høy, middels or lav (it steps down by itself below 32 fps)              |

"Kopier" puts all the rows on the clipboard as one line, which you paste into the results sheet. Nothing is
stored or sent: closing the tab loses the figures, so copy them first. Without `&maaling` the game looks as
usual.

## Playback speed

Stage 2 plays one week every `WEEK_MS` milliseconds, now 2000, in `src/ui/surfaces/execution.ts`. If stage 2
runs too long or too short against about 6 minutes, change that one constant and nothing else (AC 3). The tests
use the same constant.

## Round 1: frame rate on a student laptop (NFR-4)

1. Use an ordinary student laptop on mains power. Use Chrome or Edge, with the window maximised.
2. Open the game with `&maaling`, play stage 1 and start the build.
3. Let stage 2 play for at least 2 minutes, and decide the events as they come.
4. Note the frame rate, the lowest second and the quality step. Press "Kopier" and paste the line below.

Pass: at least 30 fps in stage 2, or the quality steps down by itself and then holds at least 30 fps.

| Date | Laptop (model, GPU) | Browser | Window size, display scaling | fps (last / lowest) | Step at the end | Pass? | Copied line |
| ---- | ------------------- | ------- | ---------------------------- | ------------------- | --------------- | ----- | ----------- |
|      |                     |         |                              |                     |                 |       |             |

## Round 2: five testers outside the group (NFR-3, SM-1, SM-2)

The testers are at least 5 people outside the group who have not seen the game. Each plays alone, on their
own or a group laptop, with `&maaling` in the address.

1. Say only: "Du er prosjektleder for et kontorbygg. Spill til du kommer til evalueringen, og si fra når du er
   ferdig." Then do not help. A question you answer counts as help, so note it.
2. When the tester says they are done with the debrief, press "Kopier" and paste the line into the table.
3. Then ask the four questions below, without the game on screen, and note right or wrong for each.

Targets:

- **NFR-3:** about 10 minutes planning, 6 execution and 4 debrief, about 20 in all.
- **SM-1:** at least 4 of 5 finish all three stages unaided in 25 minutes or less.
- **SM-2:** a tester passes with at least 3 of 4 correct.

| Tester | Date | Planlegging | Gjennomføring | Evaluering | Totalt | ≤ 25 min? | Unaided? | Q1  | Q2  | Q3  | Q4  | Correct (of 4) |
| ------ | ---- | ----------- | ------------- | ---------- | ------ | --------- | -------- | --- | --- | --- | --- | -------------- |
| T1     |      |             |               |            |        |           |          |     |     |     |     |                |
| T2     |      |             |               |            |        |           |          |     |     |     |     |                |
| T3     |      |             |               |            |        |           |          |     |     |     |     |                |
| T4     |      |             |               |            |        |           |          |     |     |     |     |                |
| T5     |      |             |               |            |        |           |          |     |     |     |     |                |

**Summary:**

- Unaided in 25 minutes or less: _ of 5 (SM-1 passes at 4 or more).
- Median per stage: _ / _ / _ (against about 10 / 6 / 4).
- Testers with at least 3 of 4 correct: _ of 5 (SM-2).

## The four questions (SM-2)

One question per learning goal. They are asked in Norwegian, and the answer key says what counts as right. A
partly right answer counts as right when it contains the core in bold. **Draft by Claude, 2026-12-09: the group
approves or changes these in the PR.**

| #   | Learning goal               | Question (asked aloud)                                                                                             | Counts as right                                                                                                                                                 |
| --- | --------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Time costs money            | «Byggingen tar fire uker lenger enn planlagt. Hvorfor blir prosjektet dyrere, selv om ingenting annet endrer seg?» | **Byggeplassen koster penger hver uke den står** (rigg og drift, 0,3 MNOK per uke i spillet), så flere uker gir høyere kostnad.                                 |
| Q2  | Resources have limits       | «Du ligger etter. Hvorfor kan du ikke bare leie inn så mange arbeidere du vil?»                                    | **Det er plass til et begrenset antall på byggeplassen** (40 i spillet), og **innleie og overtid koster mer** per uke du sparer. Tid kan ikke kjøpes fritt.     |
| Q3  | Risk is managed             | «Når lønner det seg å betale for å redusere en risiko i stedet for å akseptere den?»                               | **Når tiltaket koster mindre enn det risikoen forventes å koste** (sannsynlighet × konsekvens). Å akseptere er greit når tiltaket er dyrere enn det det sparer. |
| Q4  | AI advice is worth weighing | «Rådgiver anbefaler et valg. Hvordan avgjør du om du skal følge rådet?»                                            | **Se på grunnlaget og tallene bak rådet** og vei dem mot egen plan, fordi **Rådgiver kan ta feil**. Verken «alltid følge» eller «aldri følge» er riktig.        |

## Results

| Round | Date | Who ran it | Result | Follow-up |
| ----- | ---- | ---------- | ------ | --------- |
| 1     |      |            |        |           |
| 2     |      |            |        |           |
