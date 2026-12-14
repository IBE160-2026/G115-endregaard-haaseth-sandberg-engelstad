# Recommendations – G115 simulator

An assessment of how well the simulator meets its goals, measured against the instructor's feedback (`01. Admin/tilbakemelding-product-brief.md`, the part 1 criteria of the grading guide) and the brief's success criteria, with recommended next steps. One section per simulator version (newest first). Each entry has at most four lines.

## Fra tomt til tak – 2026-12-11

**Overall:** the app is built. Epics 1 to 5 are done, epic 6 (quality and hand-over) is under way, and all three stages can be played from start to debrief, with or without a key.

**Evidence:**
- **Tests and CI:** 1663 tests pass (1734 on 2026-12-11), every worked example runs as a test, and CI on `main` is green.
- **Process:** every story has a spec, a branch, a pull request and a review.

**The gap** has moved from building to proving and handing over. The user tests have not been run, the reflection is a skeleton, and the README still says the app is not built.

1. **Run the user tests (top priority).** Neither round in `app/docs/performance-and-timing.md` has been run: round 1 is the frame rate on a student laptop (NFR-4), and round 2 is five testers outside the group (SM-1, SM-2). The manual test plan (story 6.3, draft PR #136) has many rows no one has checked by hand.
   Run both rounds and fill in the results sheet. These rounds are the only evidence for the 20-minute session and the learning goals.
   Affects criterion 3, Quality assurance (15 %), and criterion 4, Design and user experience (10 %).
2. **Write the reflection.**
   - `G115_Refleksjonsrapport.md` is a skeleton (3000–5000 words), and no section has an owner.
   - In `refleksjon-prd.md`, three of four members have not approved the final answers.

   Divide the sections at the next meeting, and let each member write their own 7.4. Affects criterion 1, Process and AI governance (30 %).
3. **Finish the README and the hand-over (story 6.6, draft PR #146).** The README's status still says *"the new app is not built yet"*. An examiner who reads that first gets the wrong picture before running anything.
   Also note the known gaps: zoom at 200 % (WCAG 1.4.4/1.4.10), and the walking view still in review (story 4.12). *Update 2026-12-11:* 4.12 is done.
   Affects criterion 6, README and runnability (10 %).
4. **Take the open group decisions, or record why they stay open.**
   - **A8/B2:** the R30 closeness pair. Closed 2026-12-11 (PR #166): option A and S42 = 2 % stand, decided by Oskar on 2026-12-08 and recorded in `G115_Dilemmas.md`. R30 in `simulation-rules.md` names the pair since revision 13.
   - **F-3:** the key in Production or in Preview. Decided 2026-12-11: both, recorded in `G115_Dilemmas.md`.
   - **A1:** the PRD wording for FR-32 to FR-35. Done: `prd.md` points FR-32 to FR-35 at R31 to R34 (commit `c223ec3`).

   An honest *"decided by Oskar, not yet confirmed"* in `G115_Dilemmas.md` is better than a silent gap. Affects criterion 1 (30 %).
5. **Measure the live adviser (SM-5, NFR-10).** The 20 answers in `implementering/b7-sm5-live-round-2026-12-07.md` still need two members to judge them independently. Cost per playthrough and response time have not been recorded either.
   Judge them, and run round B now that stories 3.11 to 3.17 have changed the adviser.
   *Update 2026-12-11:* Trond and Elisabeth judged round B. The cost (0,0017 USD for 20 questions) and the response times are recorded in the same file.
   Affects criterion 2, Functionality (20 %), and the AI part of criterion 1.
6. **Tidy the tracking files.**
   - **Sprint status:** epics 2 and 3 are still `in-progress` with every story done, story 3.10 is missing from `sprint-status.yaml`, and 4.12 and 6.5 are in `review`. *Update 2026-12-11:* fixed; epics 0 to 5 are `done`, 3.10 is in, and 4.12 and 6.5 are `done`.
   - **Branches:** many merged branches remain on GitHub.

   Fix the sprint status in one pull request, delete the merged branches, and turn on «Automatically delete head branches». Affects criterion 7, Repo tidiness (5 %).
7. **Spread the work visibly.** The commit history is uneven across the members. In the reflection, describe who did what, including review, testing and decisions that do not show as commits.
   Affects criterion 1, Process (30 %).
8. **What is going well, and should be kept.**
   - **The engine:** pure, deterministic and separate from the view and the AI layer.
   - **The rules:** every rule has a worked example with an answer that runs as a test.
   - **Rådgiver:** rule-based, with a figure check on every model reply, and it works without a key.
   - **Traceability:** specs, retros, `deferred-work.md` and the session logs.

   `G115_FinalPrompt.md` now describes the app as built (PR #152).

## Fra tomt til tak – 2026-11-05

**Overall:** the planning chain from brief to architecture now exists and describes the app the group intends to deliver. The gap has moved from planning to building: no code for the new app exists yet.

1. **Build through stories.** One story per issue, branch and pull request, with a member as owner, so the history shows steady work by the whole group. Affects criterion 1, Process (30 %).
2. **Start with the worked examples as tests.** They are the group's own check that the AI-written engine is right. Affects criterion 3, Quality assurance (15 %).
3. **Have the group approve the estimates** in §5 of the simulation rules, the 5 % band and the fire-cost rule before the engine is written.

## v0.5 – 2026-10-27

**Status estimate (2026-10-27):** brief about 75 %, the part 1 grading criteria about 74 % weighted, the BMAD flow about 35 % (brief and specs exist; no PRD, architecture or epics). The whole game is described in `G115_FinalPrompt.md`, which can be the starting point for a PRD written after the fact.

**Overall:** the app is now a game you walk through. As Statsbygg you go to a foreman with a «!», meet with Elisabeth and Hedda round a 3D model of the challenge, and review the hours at the start-up meeting and at each chapter. The core from the feedback, the fork and the comparison with the AI's path, has been in place since v0.3. The engine is unchanged in v0.5: walking, meetings and HMS are presentation only. The biggest gaps now are the planning documents and tests of the click flow.

1. **Update the brief, the PRD and the architecture for v0.5 (top priority).** The documents still describe a dialog-based simulator without walking, meetings, HMS or staffing reviews.
   Describe the story layer (`src/ui/story.ts`) and the scene (`src/ui/scene/`) as their own parts beside the pure engine, and add the group's choices: Statsbygg as the player, the foremen's titles, and the foreman's view as input to Elisabeth and Hedda.
   Affects criterion 1, Process (30 %), and criterion 5, Architecture (10 %).
2. **Tests of the click flow.** The new logic is pure and tested (walking, routes, meeting scripts, HMS, Oskar's rounds, objectives; 186 tests), but `main.ts`, which also decides that only the first meeting is played line by line,, which drives the clock and the scenes, has no tests.
   Add DOM tests (Vitest + happy-dom) for: arrive → meeting → choice → fork → resume, the staffing review, and the HMS check that pauses and resumes the clock.
   Affects criterion 3, Quality assurance (15 %).
3. **Play it on a real GPU, and keep the pace.** v0.5 has only been checked in headless Chrome with software WebGL. It now drops to low quality by itself below about 32 fps (or with `?kvalitet=lav`); check that this is enough on the weakest PC in the group. Bloom, up to 160 workers and the cast must hold a good frame rate on a student laptop.
   Time a full game: if walking and meetings make it too long, keep «Hopp over intro», G (walk there) and «Hopp over» in the meetings as the fast route, and consider a setting that starts meetings without walking.
4. **Clarify the AI part.** The AI roles are still rule-based. In v0.5 the foreman's view is input to Elisabeth and Hedda, and the player only sees their proposals.
   Explain this in the brief as a deliberate choice (testable, no key needed), or add an optional LLM layer for the reasoning text, with a demo mode of saved answers.
5. **Decisions that are still open.** Is 9 challenges per game the right pace (the story solutions now reach about 8–9)? Should the HMS checks or the replies cost money or time? Are the foremen's titles right (e.g. «Formann Betong» for E)? Are the v0.3 event prices and chances right?
   Answer them in `G115_Dilemmas.md` and update the scenario.
6. **Publishing.** Testers play the Claude Artifact (https://claude.ai/artifact/Nh9p4q3T5mbQaphKD9iSdY), which has to be shared from the Share menu and republished by hand.
   Ask the repo admins (bipa, TesAgi-HiMolde) to turn on GitHub Pages, so that every push to main publishes itself after the tests, at a fixed link anyone can open without logging in.
7. **The fork in 3D.** The fork card and the final report show the AI's path in numbers, but the site does not show it.
   A ghost building for the AI's path (Kai's roadmap) would make the comparison visible where the player is.
8. **What is going well, and should be kept.** The engine is pure and deterministic, and v0.5 left it untouched. The new story and walking logic is pure and tested. Demo links make presentations easy.
   `G115_Changelog.md`, `G115_Dilemmas.md` and the session logs give traceability. Keep updating them with every change.
## v0.2 – 2026-10-22

**Overall:** the app is playable, tested and runs without an API key, but it has drifted away from what the instructor called the core of the project (forking and side-by-side comparison). The planning documents (brief → PRD → architecture → stories) have not kept up. The task description itself is not in the repo, so these parts were assessed against the feedback and the brief.

1. **Forking and side-by-side comparison (top priority).** Missing, although the instructor called it "det som gjør prosjektet unikt" and part of the minimal version.
   At each event, run both the player's choice and the AI's recommendation forward, and show weeks, MNOK and the Gantt chart next to each other. The engine already supports it (clone + forecast).
   Affects criterion 2, Functionality (20 %), and the brief's second success criterion.
2. **Update the brief.** Scope and success criteria still describe four decision types, five outputs, an LLM scenario and forking.
   Set Scope to the minimal version that has been built. Move the v0.2 rules (crowding, event prices, the game engine) into Appendix A as the group's own rules, and check the numbers the AI proposed.
   Affects criterion 1, Process (30 %), and the instructor's next steps 1 and 2.
3. **Catch up on the PRD and the architecture.** The BMAD path skipped from the brief straight to build specs, so the trail from plan to code has a gap.
   Write a PRD (`bmad-prd`) and an architecture document (`bmad-architecture`) that describe what has actually been built, then break any further work into epics and stories.
   Affects criterion 1, Process (30 %), and criterion 5, Architecture (10 %).
4. **Clarify the AI part.** The AI roles are rule-based: no key is needed and they are testable, but it is not "KI-styrt" in the usual sense.
   Either add an optional LLM layer (reasoning text from Claude) with a demo mode of saved answers, or justify rule-based AI in the brief.
   Covers the instructor's next step 3 (choose a model, plan a demo mode).
5. **Two decision types of four.** Risk response and resource allocation are in place, which is the instructor's minimum.
   Planning strategy and change requests can come later as separate stages. Make sure the brief says so.
6. **Tests of the click flow and the 3D view.** There are 79 tests of the engine and the tab renderers, but none of `main.ts` or `view3d.ts`.
   Add DOM tests (Vitest + happy-dom) for play, pause, decision and resume, and pull the 3D floor and water counts out into a pure helper. Already recorded in `deferred-work.md`.
   Affects criterion 3, Quality assurance (15 %).
7. **README and repo tidiness.** The README's scope and success criteria do not match the app, and the planning documents are spread across the root and `.docs/`.
   Update the README, and gather the planning documents in one folder as the instructor suggested.
   Affects criterion 6, README (10 %), and criterion 7, Repo tidiness (5 %).
8. **What is going well, and should be kept.** The engine is pure, deterministic and separate from the UI. The hand-calculated examples are the tests' expected answers. Three independent reviews have triage logs. The game runs without a key.
   `G115_Dilemmas.md` and `G115_Changelog.md` give traceability. Keep writing in them on every change.
