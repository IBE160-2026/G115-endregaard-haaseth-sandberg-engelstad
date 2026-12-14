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

| Date       | Laptop (model, GPU)                                 | Browser                                  | Window size, display scaling                                                                                                       | fps (last / lowest)                                    | Step at the end | Pass?         | Copied line                                                                                                               |
| ---------- | --------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | --------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-13 | Lenovo 83DJ (Core Ultra 5 125H), Intel Arc Graphics | Edge 159 through Playwright, in a window | 1272 × 668 CSS px at 150 % (the maximised window of the 1920 × 1200 laptop screen); stand-in on a 60 Hz external screen, see below | 61 / 3 (panel); in stage 2 median 34, lowest second 10 | høy             | No (stand-in) | `Planlegging 0:08 · Gjennomføring 2:43 · Evaluering 0:01 · Totalt 2:53 · Bilder per sekund 61 (laveste 3) · Kvalitet høy` |

Round 1, 2026-12-13, Claude for Oskar Lia, build `ba0024b` (`npm run dev`), seed 115, plan (c), the first option at
each event about 5 s after it showed. WebGL ran on the laptop's own GPU (ANGLE, Intel Arc Graphics, Direct3D 11), on
mains power. Stage 1 was scripted (8 s), so only the frame rate counts here, not the times.

- **On the laptop screen (not valid):** the maximised window at 150 % gave 54–61 fps for the first 24 s of stage 2,
  then 1–2 fps to the end. The page stayed "visible" and its main thread idle; the laptop screen had VS Code in front
  of the Edge window, and a covered window gets almost no frames. A rerun started behind VS Code and gave 2 fps from the
  start. So this machine's figure on its own screen is still open.
- **Stand-in:** the same window size and pixel ratio (1272 × 668 CSS px, device pixel ratio 1,5, so the same pixels to
  draw) on the 60 Hz external screen, driven by the same GPU, 2 min 43 s of stage 2. Before the groundworks (weeks
  0–12) 54–61 fps; from the groundworks on mostly 25–38 fps, with dips to 10–17 fps around the events. Over the 160
  seconds of stage 2: median 34, 10th percentile 26, lowest 10; 35 seconds under 30. The quality stayed on høy all the
  way: the card samples its frame rate once, in the first seconds it shows, and here those fell before the groundworks,
  at about 60 fps. The panel's lowest second (3) is from the load in stage 1.
- **Fail:** stage 2 is under 30 fps a fifth of the time, and the view does not step down. **Follow-up:** the automatic
  step down only looks at the first seconds the card shows (3 s wait, 4 s sample), so the heavier site later in stage 2
  never triggers it (the same as City block row 7 in the manual test plan). Rerun by hand on the laptop screen with
  nothing in front of the window.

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

| Round | Date       | Who ran it           | Result                                                                        | Follow-up                                                                                                |
| ----- | ---------- | -------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1     | 2026-12-13 | Claude for Oskar Lia | Fail (stand-in): median 34 fps in stage 2, 35 of 160 s under 30, stays on høy | The step down samples only once per card; rerun on the laptop screen with nothing in front of the window |
| 2     |            |                      |                                                                               |                                                                                                          |
