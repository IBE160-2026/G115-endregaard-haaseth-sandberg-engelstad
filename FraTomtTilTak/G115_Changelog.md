# Changelog – G115 simulator

Major iterations of G115's project management simulator, newest first. Up to 2026-11-05 the project was the v0.x game *Regjeringskvartalet Light* (kept as git tag `v0.5`); from then on it is *Fra tomt til tak*. Each entry has a summary of at most four lines, and names the pull requests (PR) it comes from.

## Handed in – 2026-12-15

The project has been handed in, and the README status says so. Trond closed nine of his open points in the session log; one stays open (#203 and #204 were merged without review). `G115_FinalPrompt.md` now says that Rådgiver may answer general building questions in words, with every figure taken from the approved facts. The adviser evaluation was not run again after the prompt change in PR #264 (PR #281).

## v1.0, the hand-in version – 2026-12-14

Version 1.0.0 is the version handed in (PR #146). Since v0.5 the app was rebuilt as *Fra tomt til tak* in epics 0 to 7, from the rule gaps to the rebuild after test round 1; the entries below give each step. All 38 FRs are built; FR-33's decision-log record of the capacity was the last, added the same day. CI runs lint, the 2062 tests with coverage, the build, the bundle scan and the browser tests, manual test rounds R2 to R4 passed (R3 with follow-ups, retested in R4), and in round R5 a tester outside the group played the published app.
Story 6.6: the README says what is built, how to run and play it, and where the process evidence is; PRD §13 names the stories each assignment item is built in; the architecture document follows the build (AD-13, AD-15, AD-19, Deferred). A scan of the tree and the whole git history found no real key. Spec: `implementering/spec-6-6-readme-and-hand-over.md`.
Small fixes after the requirement check: the first time hiring reaches the site capacity is a row in the decision log and the CSV (FR-33), Rådgiver's reserve-share fact says it is the base share before the expected delay, and every 502 from Rådgiver logs which call failed and why, without the key or the question. Spec: `implementering/spec-prd-small-fixes.md`.

## Reflection report and housekeeping before hand-in – 2026-12-13 to 2026-12-14

The group wrote the reflection report `G115_Refleksjonsrapport.md` section by section: Elisabeth (PR #229, #231, #234, #242), Hedda (PR #241, #255), Oskar (PR #238, #245, #246) and Trond (PR #247, sections 1, 6, 7.3 and 7.4), with the group's input quoted word for word in 7.4 (PR #232) and the appendices in section 8 (PR #254). PR #258 cut it from 8677 to 4955 words in sections 2–7, within the 3000–5000 in the template, by taking out AI-written fact lists and whole sentences; 7.4 is unchanged. `refleksjon-prd.md` (the answers to Bård's PRD feedback) is final, with every member's input and approval (PR #233, #249).
Housekeeping: resolved items ticked in every member's `issues.md` and the model named as Sonnet in the documents that describe the current state (PR #257, #267, #271); `.mailmap` joins Trond's two commit identities (PR #272); Trond's reflection note moved from the repository root to `.logs/trond-engelstad/` (PR #273). No app code.

## Traceability and coverage – 2026-12-14

The rebuild after test round 1 is now in the plan, not only in specs and PRs: `epics.md` has Epic 7 "Rebuild after test round 1", with one story per spec (7.1–7.14), each with traces, the spec, the PR and acceptance criteria, and `sprint-status.yaml` and the architecture document follow (PR #243). `npm run coverage` measures how much of the code the tests reach: about 89 % of the lines in the whole app and 99,5 % in `src/engine`; CI fails if the engine falls below a floor 3 points under today's figures (PR #244). Spec: `implementering/spec-coverage-measurement.md`.

## An independent tester (round 5) – 2026-12-14

Trond Skistad, who is not in the group, tested the app on 2026-12-14 at 20:35. His feedback, passed on by Trond Engelstad: the app was impressive and easy to understand, every function he tried worked, and Rådgiver gave different answers to different questions. He used the latest version on Production on an HP EliteBook with Chrome, played through on the easiest and the hardest difficulty, and tried Rådgiver, the 3D view and the download; he also looked at the repository. Manual checks: `app/docs/manual-test-plan.md` (PR #270).

## Known gap: screen reader announcements in Safari – 2026-12-14

With VoiceOver in Safari, Rådgiver's messages and the event title are not read out on their own (WCAG 4.1.3); in Chrome the free-text answer is. Hedda found it in screen reader rounds 1 and 2 (rows 2 and 5). The group chose to document it as a known gap rather than merge an untested fix the day before hand-over: it is in the README's Status section and in the reflection report (3.1, Utfordring 4). No code changed (PR #269).

## Five code points before hand-over – 2026-12-14

A shown dialog pauses the run, «Bekreft valg» resets hiring, the view's walk button is a pointer shortcut only, and a test pins the S-values in the rules to `params.ts`. In stage 2 the 3D card keeps its footer from 1280 × 680 up. The thresholds from the scaling fix (PR #252) were lowered to the compact walk bar, so the footer is hidden only where it does not fit. Spec: `implementering/spec-fix-final-code-points.md` (PR #253).

## Manual test round 4: retest of F13–F15 – 2026-12-14

Trond retested the three follow-ups from round 3 after PR #264 was merged: the seven rows under "R3 follow-ups F13–F15" in the manual test plan all passed, six on a local build without a key (main `9f16160`) and the general building question on Production with the live model. Not covered: the automatic drop to the lowest quality step on Trond's machine, which was the likely cause of F15, and the adviser evaluation. Manual checks: `app/docs/manual-test-plan.md` (PR #266).

## Follow-ups from manual test round 3 (F13–F15) – 2026-12-14

Round 3 (Trond, local build without a key) left three follow-ups. F13: free text now reaches two new prepared answers, the cheapest load-bearing system and the response with the lowest expected cost for each risk, and the live model may answer general building questions in words (FR-17 revised; the figure check is unchanged; the fact limit is 120). F14: «Plan så langt» stays in view on Risiko og reserve and says what is still missing. F15: on the lowest quality step the walk buttons stay, disabled, with the reason. Spec: `implementering/spec-r3-follow-ups.md` (PR #264).

## Manual test round 3 – 2026-12-14

Trond ran round R3 of the manual test plan on a local build (`a266100`, no API key): the full playthrough passed in about 8 minutes with no console errors. Three follow-ups: Rådgiver's prepared answers could not say what is cheapest or which risks to accept (F13), the budget is out of sight further down the risk list (F14), and the «Gå rundt på byggeplassen» button was not found in step 8 (F15, cause not found). Manual checks: `app/docs/manual-test-plan.md` (PR #263).

## «1 uke», not «1 uker», from the calculator – 2026-12-14

The after-run for PR #259 showed «massivtre er 1 uker raskere»: the calculator kept the first fact's unit, so 6 uker − 5 uker gave «1 uker». A count of weeks now takes «uke» for exactly one and «uker» otherwise (also with decimals, «0,9 uker»), and «1 uke» and «6 uker» count as the same unit, so they can be added. The server copy (`api/_lib/calc.js`) and the client copy (`src/ai/calc.ts`) change together; `calc.test.js` checks both (PR #261).

## Rådgiver sees the fact ids it calculates with – 2026-12-14

The calculation questions (22 and 23) gave 502 after 4–5 s on Production. Vercel's function log had no model error: the calculate tool asks for fact ids, but the prompt listed only label and value, so the model guessed ids, every calculation was refused, and the server gave up after three rounds. Each fact line now starts with its id (`- [cost.steel] Byggekostnad, Stål: 73,1 MNOK`), and the prompt says to keep ids out of the reply. A 502 the model call did not cause now logs its reason (`[adviser] reply rejected (tool rounds | stop reason | bad reply)`). The 13 December model change could not have fixed this. The after-run on Production (PR #259, `implementering/adviser-eval/2026-12-14-1757.md`): 32 of 32 answered, 22 and 23 included, with no guard discards; median 6,4 s, max 11,9 s (PR #260).

## Manual test round 2 and the live adviser with `vercel dev` – 2026-12-14

Elisabeth ran round R2 of the manual test plan on Production: the full playthrough passed in 21 minutes with no console errors, Rådgiver answered from the live model, and all twelve follow-ups from round 1 (F1–F12) passed on retest. Story 3.8 row 4 passed too: `vercel dev` with the key gives `{"live":true}` and a live answer. It reads the key from `app/.env`, not `.env.local`, so the README, `.env.example` and the test plan now say `.env`. Manual checks: `app/docs/manual-test-plan.md` (PR #256).

## 3D card at display scaling, walk button and front door – 2026-12-13

The manual check round 2 found three faults. At Windows scaling 125 % and 150 % the 3D card was too low, and the line «Høyde … · tomt …» was cut. Now the line gives way only where it does not fit, and in a very low card the walk bar sits on the picture. The call-out bubble covered the «Gå rundt på byggeplassen» button, which now lies above it. A column stood in the middle of the front door while walking; it is gone. Manual checks: `app/docs/manual-test-plan.md`.

## The PRD says what is delivered – 2026-12-13

Before hand-in, three agents checked every requirement in the PRD against the code on `main`. All 38 FRs are built; where the PRD text lagged behind, it now says what the app does (FR-2, FR-4, FR-10 to FR-15, FR-17, FR-18, FR-27, UJ-2, §7 and §8.3, including the walking mode as an optional view). FR-33's decision-log record, NFR-3, NFR-4 and the success metrics stay as written, because the app or the measurements do not meet them yet (PR #250).

## Rådgiver on Sonnet 5.5, 30 s per question – 2026-12-13

The after-run for story 3.14 against Production (PR #236, `implementering/adviser-eval/2026-12-13-1943.md`) had seven of 32 answers past the server's 7 s limit and both calculation questions failing. Oskar raised the limit to 30 s and chose a stronger model: Rådgiver now runs on `claude-sonnet-5-5` at effort medium, with the API's server-side fallback if a request is refused. The client waits 31 s, and 45 s with the 3.17 retry, before it shows a prepared answer (PR #237). Recorded in G115_Dilemmas.md. Measured again on Production (PR #239, `implementering/adviser-eval/2026-12-13-2026.md`): 30 of 32 answered against 23 of 32 before, no timeouts, and stage 2 answered 4 of 4; the two calculation questions still gave 502, which PR #259 fixed. The README got the right model and time limit, and a section on playing with and without the live adviser (PR #248).

## AI-veien as the AI's own run, and plan against actual (F7, F9) – 2026-12-13

PR #220 replaces draft PRs #214 and #216 and settles F7 and F9 from test round 1. F9 (simulation rules revision 15): Prosjektering og tillatelse needs at least 12 weeks in the plan, the municipality's processing time under plan- og bygningsloven § 21-7 (S20); a lower value is refused with the reason. The debrief sets the approved plan's finish week, with and without the reserve, against the actual one, and gives estimating advice only when an estimate was under its reference. F7 (revision 16): AI-veien is the AI opponent's own run, the reference plan (7 floors steel) on the same plot and draws with the best option at each event; Rådgiver still follows the student. The debrief shows the AI's plan and choices. Playtest rounds 2–4 clarified the debrief's lines, made the bridge's shown changes add up to the shown result, and let Rådgiver quote those same shown values. Tests: `src/conflictMarkers.test.ts` stops leftover merge-conflict markers. Manual checks: `app/docs/manual-test-plan.md`, section "AI-veien and plan against actual".

## Prepared answers for «Hva betyr …?» – 2026-12-13

Without a key, «Hva betyr målet for kostnad?» on Oppdrag got the MNOK explanation, and other «Hva betyr X?» questions got the MNOK or %BYA chip, because «hva betyr» matched the term chips. Matching now counts content words first and treats «betyr» as a filler word, so an unknown X steers back to the step. The goals answer and the reserve chip have new keywords (PR #227).

## 3D fixes from test round 1 – 2026-12-11

The window panes stood in the same plane as their frames and flickered (z-fighting); they now sit in front of the frames, in clear blue glass (PR #213). A large gold "Gå rundt på byggeplassen" button on the 3D view shows that walking is possible (PR #215). Not yet checked in a browser with a real GPU.

## Rebuild after manual test round 1 (R1) – 2026-12-11

Trond's test round 1 (story 6.3) gave twelve follow-ups, F1–F12. Legg frem says plainly when the whole schedule cannot hold (F1, PR #192); the learning goals show at the start and under «Læringsmål» in the top bar (F11, PR #194); Space pauses the run with focus on a dotted term (F2, PR #202, #212).
In stage 2 the 3D view has a caption, a "Nå" frame round the part being built and can be turned, zoomed and explored (F3, F4, F6, PR #203). Every event gets a concrete text, and Rådgiver sees the event and its options (F5, F8, PR #204). The debrief compares the result with the student's own plan as well as the targets, in good/bad colours, and the hut reacts (F9, F10, F12, PR #205).
F7 (what AI-veien starts from) got a third reference path in PR #195 and was settled in PR #220 (see above), together with F9. Retest of the R1 findings (round 2) has not been run yet. Specs: `implementering/spec-r1-*.md`.

## Fixes before hand-over – 2026-12-11

Six small fixes (PR #176): shadows, the adviser history cut at the server's 2000-character limit, one line under a prepared answer saying why it was used (FR-17), landmarks and dialog focus. The approval dialog below 1024 px and the term popover across its gap (PR #163), walking drag and focus (PR #168, #211), `aria-disabled` and one derive per state (PR #198).
The live test in Production found that Rådgiver did not see the student's own estimates; the facts now include them and the plan against the targets (PR #197, #193). The R9 warning cites its sources (retro B1, PR #172), the six part names come from one source (PR #186), and the 3D card frames the roof at every height (PR #187).

## Simulation rules revisions 10–14 – 2026-12-07 to 2026-12-11

Revision 10: "the reserve ran out" is judged once, on the final result (R13, PR #64). Revision 11: the cost of hiring is kept, and the AI ranks hiring at 12 workers (R21, R27, PR #68). Revision 12: a height premium of 2 % per floor above the 2nd (S44), with targets unchanged at 171 MNOK and week 67 (story 2.13, PR #91).
Revision 13: R30 names the Konsept pair it compares (retro B2, PR #178). Revision 14: the epic 5 readings of R26, R27 and R30, so the rules say what the code does (PR #185). All decided by Oskar; the decisions are in `G115_Dilemmas.md`.

## Epic 6: tests, accessibility and measuring – 2026-12-08 to 2026-12-13

Sara's playthrough (story 6.1, PR #122) and the warned-plan and no-key flows (story 6.2, PR #125) run as DOM click flows from the start screen to the debrief. Story 6.4 runs axe-core on 13 surfaces and adds a manual accessibility plan (PR #127). Story 6.5 adds a measuring panel (`&maaling`) with time per stage and frame rate, and a test protocol (PR #138). Code reviews of 4.13, 6.1, 6.2 and 6.4 in PR #147–#149 and #151.
Playwright browser tests, axe and screenshots run in CI (PR #81). The landing page now opens the real game (`?spill`), and the old static prototype is deleted (retro A5, PR #137). Story 6.3 (manual test plan and round 1, Trond, 11 Dec) is done in PR #136, with where each R1 follow-up was handled; story 6.6 (README and hand-over) was finished on 14 Dec (PR #146, see v1.0).
On 13 Dec the manual test plan got the live checks for 3.8 and 3.9 without a key (PR #223, into #136), and a check with a real GPU, 125 % Windows scaling, target size and story 4.13, with 21 screenshots (PR #225, #228). Oskar's checks on a real GPU (PR #240) passed F7/F9 rows 1–11 and the keyboard rows; 2.12 row 7 and performance round 1 failed, because the 3D card measures its frame rate only once. Hedda's screen reader round 1 with VoiceOver (PR #221) found that Safari does not read out Rådgiver's messages (the known gap above). `vercel dev` with the key passed in round 2 (PR #256).

## Epic 5: the debrief – 2026-12-07 to 2026-12-11

The engine computes the budget bridge (R26) and AI-veien (story 5.1, PR #76), AI trust (R27) and the learning goals (R28) (story 5.2, PR #77), and which decisions mattered most (R30) (story 5.3, PR #78).
Stage 3 shows Resultat, Budsjettbroen and Det som betydde mest (story 5.4, PR #121), Plan mot faktisk with a Gantt overlay and past warnings (story 5.5, PR #112), and the risks, Din vei against AI-veien, trust and a conclusion (story 5.6, PR #142). The decision log can be read in every stage and downloaded as CSV (story 5.7, PR #110). Rådgiver has its own chips in the debrief (PR #188).

## Epic 4: execution – 2026-12-07 to 2026-12-09

The engine selects events from the plan and seed (story 4.1, PR #63), replays the six parts into the full and the visible forecast (story 4.2, PR #66), and prices overtime, heavy overtime and hiring (story 4.3, PR #71), the options at risks, change requests and opportunities (story 4.4, PR #72), and the AI's recommendation and AI-veien (story 4.5, PR #75).
Stage 2 plays the build week by week with forecasts in the top bar (story 4.6, PR #79), an event card with the decision (story 4.7, PR #82), Din vei against AI-veien (story 4.8, PR #92) and milestone states (story 4.9, PR #97); with 4.9 every rule has a running test. Rådgiver speaks about the build, and "Hendelser så langt" lists the decided events (PR #114).
The 3D card follows the run (story 4.10, PR #104) with a working site: crane, excavator, scaffolding and workers (story 4.11, PR #113, #116, #117). The student can walk round the site, and the meetings are held in the site hut (story 4.12, PR #101, #139), inside the prototype's building with stairs and offices (story 4.13, PR #143).

## Epic 3: Rådgiver – 2026-12-02 to 2026-12-09

Rules suggest (story 3.1, PR #36) and warn with reference values (story 3.2, PR #38). The adviser window shows the greeting, suggestions and warnings from one source (story 3.3, PR #53, #54); «Bruk forslaget» fills in the schedule (story 3.4, PR #59), with suggested questions and prepared answers (story 3.5, PR #58) and free text without a server (story 3.6, PR #60).
The live adviser client calls the server function from story 3.7 when a key exists, and falls back to a prepared answer (story 3.9, PR #61). Deploy tests and a bundle scan check that the key never reaches the browser (story 3.8, PR #56).
After Oskar's testing, Rådgiver argues for each duration (story 3.10, PR #96) and teaches in a larger window (story 3.11, PR #99). It gets the targets as facts (3.12, PR #109), a quality test with the 20 SM-5 questions (3.13, PR #115), the whole plan (3.14, PR #120), a calculator (3.15, PR #126), the game's intent and terms (3.16, PR #124), and one self-correction when the figure check fails (3.17, PR #134).

## Epic 2: the plan stage and the look – 2026-11-29 to 2026-12-08

One playthrough state changed only by commands, with a decision log (story 2.1, PR #32); the frame, design tokens and app shell (story 2.2, PR #20); the start screen and the meeting in the site hut (story 2.3, PR #34). The plan steps: Konsept (2.5, PR #41), Tidsplan with a Gantt chart (2.6, PR #43), milestones (2.7, PR #45), Risiko og reserve (2.8, PR #47), and Legg frem with approval (2.9, PR #49). Eight terms are explained in plain Norwegian (2.10, PR #51).
The app is restyled to the dark and gold "Filmisk" direction (2.11, PR #67, #80). The 3D card shows a real-looking building and city block (2.12, PR #88), and the building takes shape step by step, from an outline to the chosen system (2.14, PR #103). Floors above the 2nd cost more, and Rådgiver works out whether one more floor pays (2.13, PR #91). The app works on laptops with display scaling, down to 1024 × 600 (PR #111).

## 3D card with a parametric building, story 2.4 – 2026-11-30

The frame's 3D card shows the site, and later the chosen building, in realistic daylight: photo-scanned CC0 materials per structural system (render, precast concrete, glass curtain wall, timber), gravel, grass and asphalt, under a CC0 HDRI sky with soft shadows and ambient occlusion. `three` and the 5 MB of textures load only with the card.
Look-only (AD-15), with the v0.5 quality drop, a skeleton while loading, and a drawing plus text when 3D is unavailable. `view3d.ts` is un-parked and rewritten; `world`, `props`, `cast` stay parked for their own story.

## Risks, reserve, targets and bands, story 1.13 – 2026-11-30

`engine/risks.ts` gives each concept its four known risks (R10), prices accept, reduce, transfer and avoid (R11), and suggests responses and a reserve (R12), comparing exactly before rounding. The R11 factors are a table in `params.ts`. `engine/targets.ts` derives the targets from the reference plan, week 67 and 171 MNOK (R14), and judges results in bands (R29).
Example (a) step 5–7 passes cell by cell, the whole R14 table (20 concepts with week, cost and band marks) matches the document, and example (j) passes. With this story every Epic 1 story is implemented (1.11–1.13 await review); pending is down to 19.

## Building-block model, story 1.12 – 2026-11-30

`engine/concept.ts` turns a concept (floors, system) into plot area and cost, building cost, reference durations, site overhead, base cost and the plan sums (R1–R8), and the schedule-estimate warning (R9). Money is rounded to 1,000 NOK per rule, durations leave a rule as whole weeks.
All 20 allowed concepts in Appendix A (read from the document) match, 8 floors gives a height breach as data, and the R2–R9 answers of examples (a), (b) and (c) run (R1 is tested in `concept.test.ts`). Pending is down to 23.

## Worked examples as tests, story 1.11 – 2026-11-30

`engine/worked-examples.test.ts` holds all eleven examples of rules §4 as fixtures, money as the document's MNOK strings. The R15 draws of example (i) run against `drawAll(115)`; all 102 answers are `it.todo`, titled by rule id, and every MNOK amount is checked against its example's text.
`engine/rule-coverage.test.ts` reads the 34 rules and fails for any without an executed test (`it`/`test`, not todo, skip or describe) that is not on `pending` (32 today), or for a pending rule that now has one. Stories 1.9 and 1.10 are done.

## Seeded table and purity checks, story 1.10 – 2026-11-30

`engine/draws.ts` holds the v0.5 mulberry32 and `drawAll(seed)`: all 17 R15 slots drawn once into a frozen table, read by named groups. Seed 115 gives example (i) to 4 decimals.
Two scans run as tests: purity over `src/engine` (AD-1, incl. performance, crypto, timers) and the spine arrows over `src` and `api`. Imports from the archive or a parked file fail; parked files are skipped as sources. A seed outside 0 to 2^32 − 1 throws. `FallbackReason` moved to `content/adviser.ts`, because content may not import ai.

## Units, parameter file and references, story 1.9 – 2026-11-30

The engine gets its base in `app/src/engine`. `units.ts` has `roundDiv` (half away from zero) and `floorDiv`, the only rounding helpers (rules §0, AD-3). `data/params.ts` holds S1–S43 and the R10 risk table in integer units, each with source and flag.
`data/references.ts` holds the six addendum §2 projects with figure, source and year. Tests read `simulation-rules.md` and the addendum, so a new S-id or project fails until the code follows. No rule or figure changes.

## Linter and continuous integration, stories 1.7 and 1.8 – 2026-11-29

Biome checks lint and format, and the code was reformatted once (story 1.7, PR #15). GitHub Actions runs lint, tests and build on every pull request and push to `main`; a deliberately broken commit proved that CI turns red (story 1.8, PR #16, #18). Lint tests are skipped locally when Windows blocks Biome (retro A7, PR #33), and line endings are LF on Windows (PR #23).

## Adviser server function, story 3.7 – 2026-11-25

Rådgiver can answer free-text questions with Claude (`claude-haiku-5-5`) through `POST /api/adviser` on Vercel (FR-17). The key is read only from `FTTT_API_KEY` on the server and is never sent to the browser. Every figure in a reply is checked against the engine's facts, and the game still works fully without a key, with prepared answers (PR #14).

## Rule gaps closed, story 1.5 – 2026-11-25

No rule or figure changes. Story 1.5 is checked against `main`: examples (i), (j) and (k), the amended R30 and S41–S43 have been in the rules since revision 4. Seed 115 was run again from tag `v0.5` and gives all 17 values, and the sums in (j) and (k) and the closeness figures hold.
Example (i) now names the generator file at `v0.5` correctly (`ByggAPP/src/engine/game.ts`). §5 item 20 adds R34, so it lists no rule gap. Spine Open Questions 1–3 are closed, and the rule-gap phase of Epic 1 is done.

## R34 visible forecast, story 1.4 – 2026-11-24

Simulation rules revision 8 (5–7 belong to stories 1.1–1.3). The forecast gets two views of one replay: R24 stays as the full forecast, and the new R34 counts unstarted parts at the student's estimate and drives everything shown in stage 2. R13 uses R34.
Worked example (h) follows example (c): 163.354 and week 49 at week 0, where R24 already says 168.154 and week 65. The ranking of options is the same in both. The spine's Open Question 1 is closed, and AD-6 names R34.

## R33 opportunities, story 1.3 – 2026-11-23

Simulation rules revision 7. Positive events get a rule, R33: O1 *Gjenbruk av steinmasser* and O2 *Rabatt mot senere fasadeleveranse* save money for one idle week (S39, S40). At most one occurs: never with 4 other events, at 30 % with 3 (S38), always with fewer. R15 adds slots 15–16, and R17/R18 point to R33.
Worked example (g) takes O1 in example (d)'s playthrough, re-based to 171 MNOK: 173.454 in week 70, bridge +2.454. The spine's Open Question 2 no longer lists FR-35.

## R32 site capacity, story 1.2 – 2026-11-22

Simulation rules revision 6. R21 is generalised: the student hires 4 to 16 workers in steps of 4 (default 12, S32, S37), and `h = 12` gives the old R21, so example (c) is unchanged. The new R32 caps the site at 40 workers at once (S36), so FR-33 can fire.
Worked example (f) shows every crew size at example (c)'s overrun: hiring 4 or 8 misses "resources have limits". `EXPERIENCE.md` no longer calls 40 a placeholder, and the spine's Open Question 3 is closed.

## R31 milestones, story 1.1 – 2026-11-22

Simulation rules revision 5. Milestones get a rule, R31: a fixed name per main part, 2 or 3 kept, *Råbygg ferdig* and *Tett bygg* pre-filled, and four states (*Planlagt*, *I fare*, *Nådd*, *Ikke nådd*). They change no cost or time.
Worked example (e) follows the playthrough of examples (c) and (d): both milestones end *Ikke nådd*, 12 and 14 weeks late. The spine's Open Question 2 no longer lists FR-32.

## v0.5 code removed, story 1.6 – 2026-11-22

The old game's engine, story layer, HUD, tabs and walking are deleted (the game stays as git tag `v0.5`). The 3D scene and Gantt files are parked: kept, but outside type-check and tests in one list in `tsconfig.json` and `vite.config.ts`, until the stories that adapt them. `main.ts` starts through `mountApp(root, deps)`, which shows the landing page as before; `format.ts` moved to `src/content/`, and `BASE_PATH` is gone.

## One project folder – 2026-11-18

The repo is reorganised around the chosen project. `FraTomtTilTak/` holds the app (`app/`, formerly `ByggAPP/`), the plans (`planlegging/`, formerly `01. Admin/planning-artifacts/`), `implementering/` for stories, and these G115 files. AI_BYGGplant, its agents and the ByggAPP v0.x specs moved to `02. Arkiv/`. BMAD and all current documents point to the new paths.

## Earlier plans archived – 2026-11-18

The earlier brief and the PRDs for ByggAPP v0.5 and AI_BYGGplant moved to `02. Arkiv/planning-artifacts/`, so they cannot be mistaken for the current documents. README links to them, and `CLAUDE.md` says the archive is history.

## R30 fixed, story 1.5 – 2026-11-18

Simulation rules revision 4. Estimates in the debrief ranking are measured by what they hid from the plan (0.300 × weeks), so they sum to bridge step 2 and get their own wording ("Planen skjulte …"). "Small" is under 0.900 MNOK and under 3 weeks (S43); the adviser keeps 2 % (S42) and the bands 5 % (S41).
Worked examples (i) R15, (j) R29 and (k) R30 are added, re-based to the 171 MNOK target; the seed-115 stream was checked by running mulberry32.

## PRD revised after Bård's feedback – 2026-11-18

PR #3 answers the instructor's PRD feedback (12 Nov): FR-17 has a decided provider and testable consequences, FR-32 to FR-36 and NFR-10 have consequences, every requirement is must/should/could with a vertical slice and a cut order, the glossary has Norwegian display names, and UJ-2, SM-5 and SM-6 are added.
The group confirmed the priorities and cut order, R31–R34 (milestones, at most 40 workers, opportunities, visible forecast), the FR-19 two-event edge case and the SM-5 bar of 16 of 20.
Draft answers to Bård's two reflection questions are in `refleksjon-prd.md`; every member adds input before submission (reminder in `CLAUDE.md`).

## Repo structure restored – 2026-11-18

The merge on 2026-11-10 archived more than intended. AI_BYGGplant and its three agents are back at their earlier paths, the earlier brief and PRDs sit next to the new ones in `01. Admin/planning-artifacts/`. `README.md` and `CLAUDE.md` stay at the root, where GitHub shows the README and Claude Code loads the instructions. `02. Arkiv/` is removed; v0.5 is kept as the git tag `v0.5`.

## Fra tomt til tak (planning) – 2026-11-05

The group chose a new direction: a 20-minute simulator in three stages (plan, execute, debrief) for an office building for 100 employees in central Oslo. New brief, two research reports, PRD (FR-1 to FR-38) with simulation rules R1–R30 and worked examples, UX (DESIGN.md, EXPERIENCE.md), architecture (AD-1 to AD-20) and a clickable demo.
AI_BYGGplant and the earlier planning documents moved to `02. Arkiv/`, with v0.5 copied there and tagged. The new app is not built yet; this file continues with its versions.

## Repo structure – 2026-10-29

The repo is split into folders. `ByggAPP/` holds everything for the game (source code, icons, build setup, the BMAD specs), the G115 files and the deploy workflow (`ByggAPP/.github/`, where GitHub does not run it). `01. Admin/` holds `README.md`, `CLAUDE.md`, the brief and the instructor's feedback.
The BMAD framework (`_bmad/`), `.claude/`, `.logs/` and `.gitignore` stay at the root. Run the game locally with `cd ByggAPP`, then `npm install` and `npm run dev`. 187 tests pass.

## v0.5 – 2026-10-27

You walk the site: the player (Statsbygg) moves with WASD, the arrow keys or a click on the ground, with Elisabeth (prosjektleder) and Hedda (site manager) following. A foreman with a challenge stands with a «!» over their head; you walk there (or press G), and the camera cuts to a meeting of the four round a table with a 3D model of the challenge.
Meetings instead of a dialog box: the foreman explains and Elisabeth names the dilemma. The foreman's view goes to Elisabeth and Hedda as input to the AI and is not shown to the player as a recommendation; Hedda and Elisabeth give their proposals, and the decision shows each one on the option it backs. The foremen are called «Formann VVS», «Formann Elektro», «Formann Heis» and so on; Oskar (HMS) stops you at the gate for missing safety glasses and checks your gear again as the chapters open.
The plan is reviewed before the clock runs: a start-up meeting goes through every discipline's estimated hours with the foreman's pitch, and each new chapter opens a staffing review (crew, mode, Elisabeth's proposal, the forecast against both targets). The left rail shows the objective, the team and what each panel has to say.
3D: articulated people and workers (legs and arms swing, workers hammer), a mobile crane and a concrete pump, a tower crane from the basement on, scaffolding that climbs with the tower, a material yard, floodlights, a pit railing and a signboard; bloom and environment lighting. Demo links `?scene=hms`, `?scene=kickoff&steg=9`, `?uke=60&hendelse=change-security&steg=9`. 184 tests. The assessment against the goals is updated in G115_Recommendations.md.
Revised after the first test round: the camera moves in on whoever speaks; less text (the AI roles give short reasons in words, and each option shows one short change instead of the full forecast); the site offices moved, and the start-up meeting is filmed with them behind the people; at most 9 challenges per game (4 strategy choices included); Byggene shows only A-blokka and Kjelleranlegget; crew and work mode can be changed while a challenge waits (the meeting's forecasts follow); Oskar checks twice (the gate and the blasting).
Second test round: Oskar walks his rounds in the background and tells off the crane driver, the flagman, the yard crew and others (speech bubbles). From the second challenge on, the meeting opens straight on the summary, the recommendations and the options; after the choice comes the conclusion with the revised budget and schedule (before → after, against the targets). 186 tests.
Third round (space, progression, people, consequences, camera, light, performance): a minimap you can click to walk, a marked driving road and walkways, signs at the gate, the site offices, the stores and the pit; nobody walks through the pit, huts, stores or machines (routes go round them); each floor is cast slab first, then the columns; workers keep a place in their work area and work in the manner of their trade; machines have marked working zones; the task tags give the cause of a stop, the floor or facade reached, and overtime, hired workers or a changed crew; the camera never hides the player behind the building, comes back behind the player facing the site after a meeting, and shows the work area during a dilemma; the scene panel can be folded; brighter nights and winter, closer fog for depth, fewer shadows, and an automatic low-quality mode on a weak PC (or `?kvalitet=lav`). 187 tests.
`G115_FinalPrompt.md` describes the whole game in text: the people, the scenario, the simulation rules, the challenges, a full game step by step, the screen, the 3D site, the technology and how it was made. It can be read as the specification of v0.5, or used as a prompt to rebuild it.
Published for testers as a Claude Artifact (https://claude.ai/artifact/Nh9p4q3T5mbQaphKD9iSdY; it works, and it is shared from the Share menu). The GitHub Pages workflow is in place (https://ibe160-2026.github.io/G115-endregaard-haaseth-sandberg-engelstad/), but the repo admins (bipa, TesAgi-HiMolde) must turn Pages on first. Local development (npm run dev) is unchanged.

## v0.4 – 2026-10-27

Makeover: the 3D site now fills the whole screen and is the game. The HUD sits on top as glass panels in the Fluent colours (week and gauges for money and time, a panel rail, the message feed, a play dock). The Windows desktop, window frame and taskbar are gone.
A living site: progress grows week by week; the crane slews and lifts, workers move in hi-vis (hired workers in blue), trucks drive past, rock is blasted, welders spark, snow falls in winter, and day turns to night with lit floors. The city and Høyblokka surround the site.
Events can be seen: the camera flies to the decision, with a beacon coloured by kind, water in the pit, the crane swaying in wind, red beacons over stalls, and choices that show on the building (solar panels, prefab, pump, bollards). The AI roles speak in speech bubbles where they stand.
Kai hired Vera (🎨, 3D art director and game designer). Shortcuts (space, N, 1/2/4, C, M, Esc) and a demo link (`?uke=40&hendelse=water`). 171 tests (9 new for the scene state).

## v0.3 – 2026-10-27

More story: six chapters opened by the Prosjektleder, 4 strategy choices that always come when C, F, H and N start, change requests, follow-ups and delayed consequences (16 new events, about 12–15 decisions per game).
Visible consequences: every option shows its cost and delay now and later, plus the forecast week and MNOK with Δ against the recommendation; a fork card after each choice shows your path next to the Prosjektleder's.
Bigger AI roles: three voices (Prosjektleder, Site manager, foreman) recommend and disagree at every decision, and a message feed reports starts, finishes, chapters, consequences and forecast changes.
The final report compares your result with the full AI path and the story solution, decision by decision. 156 tests.

## v0.2 – 2026-10-22

Playable: the player is the project owner and runs the build week by week to completion (play/pause, 1×/2×/4×) against 283.10 MNOK and 114 weeks. Every game is a story with a known solution.
Rule-based AI roles in an interactive org chart: events are dilemmas (money against time), the advice is scored against both targets, and the project manager offers a staffing plan.
Easy/medium/hard sets how reliable the advice is. Scenario buttons (e.g. "Vann i kjeller") and opportunities; crew choice where crowding applies to own and hired workers.
A 3D window shows A-blokka as built (11 floors); Byggene has real facts; the version is shown in the game. 79 tests. Prompts and replies are logged in G115_Dilemmas.md; the assessment against the goals is in G115_Recommendations.md.

## v0.1 – 2026-10-22

First runnable version: a Windows 11-style desktop with five tabs (Menneskene, Byggene, Disiplinene, Budsjett, Fremdriftsplan) and icons in Fluent style.
A pure simulation engine computes durations, the critical path and cost for 13 disciplines, with normal time 1.0, overtime 1.3 and extra hire 1.5.
Budget in MNOK with 2 decimals and a generated Gantt chart that update immediately when the work mode changes. A-blokka and the basement complex are simulated.
24 tests check the worked examples in Appendix A of the brief. Not yet included: AI advisor, decision points, risks and forking.
