# Epic 6 Context: Prove it and hand over

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Show that the finished simulator works and that an outsider can run it. Epic 6 builds no new game features: it locks the main and edge journeys in automated DOM click flows, records what automation cannot reach in a manual test plan, checks accessibility, measures frame rate and session length with real testers, and leaves a README that gets an examiner from a clean clone to a full playthrough with no key. It is where session length, performance, accessibility and documented manual testing are proven rather than assumed, and where "runs without keys" and "no secrets in the repo" are checked.

## Stories

- Story 6.1: DOM click flow: Sara's playthrough
- Story 6.2: DOM click flows: warned plan and no key
- Story 6.3: Manual test plan and first round
- Story 6.4: Accessibility check
- Story 6.5: Performance and session timing
- Story 6.6: README and hand-over

## Requirements & Constraints

- **Runs without keys.** The whole must-have scope (game, tests, adviser on prepared answers) runs from the README with no key, account, backend or network. `npm test` passes offline.
- **No secrets.** The model key (`FTTT_API_KEY`) is never committed, never `VITE_`-prefixed, never reaches the browser; `.env.example` has no value. A secret scan of repo and history must find nothing.
- **No-key / failed-call behaviour.** Chips and free text always get an answer; without a key, or on failure or timeout (client abort at 8 s), the nearest prepared answer is shown, captioned "Forberedt svar", with no error text. The student is never told something is broken.
- **Session length.** About 20 minutes: ~10 planning, ~6 execution, ~4 debrief. Success bar: at least 4 of 5 testers outside the group finish all three stages unaided in 25 minutes or less, and answer at least 3 of 4 learning-goal questions correctly. Do not optimise for the shortest session or for a high rate of following the AI.
- **Performance.** 3D holds at least 30 fps on an ordinary student laptop, or the automatic quality drop gets it there. Results are recorded, not assumed.
- **Accessibility.** WCAG 2.2 AA for the 2D interface; every choice by keyboard; readable contrast; a text alternative for the 3D view. Findings are fixed or listed in the manual test plan with a reason.
- **Manual test records.** Each flow has steps, expected result and a result column; each round records date, tester, build, pass/fail per flow and follow-ups; a failed flow links to the fixing story or issue. The first live round also records model response time and cost per playthrough, and the answer-quality check (20 typical questions, no figure outside approved facts, at least 16 of 20 judged useful by two members independently).
- **Traceability.** Every assignment item in the PRD's traceability table must still map to a built FR; every FR has a story. Update the table if the build has changed.
- **Language.** UI is Norwegian; documentation (README, test plan) is English.

## Technical Decisions

- **Three test layers.** (1) Vitest in Node for engine, content, ai (fake `fetch`) and api (injected client), no network or key. (2) DOM tests under jsdom, set per file, driving click flows through `mountApp(root, deps)` with a fake `View3d` and fake adviser port, one test per UX flow including the no-key path. (3) The manual test plan at `FraTomtTilTak/app/docs/manual-test-plan.md` (it already exists with per-story sections; extend it, do not replace it).
- **Injection points.** `mountApp` takes the 3D factory, adviser port, clock and seed source in `deps`; use these for determinism. Same seed, plan and decisions give the same result, so a fixed seed lets the test compare on-screen figures with the engine's.
- **Decision log** is the single append-only record; one entry per decision. The debrief is a pure function of plan, draws and log.
- **3D** reads only `SceneState`; `three` loads lazily; no WebGL gives a static illustration; `describeScene` is the text alternative. The automatic quality drop is the performance fallback.
- **Accessibility tooling.** `axe-core` under jsdom in the DOM tests (an assumption, not yet a dependency), with no serious or critical findings. Contrast cannot be measured in jsdom, so check `DESIGN.md` tokens against WCAG AA in a Node test.
- **Playback speed** must be tunable via one named constant, not scattered across the surface.
- **Deployment.** Vercel is the only deployment (Root Directory `FraTomtTilTak/app`, functions from `api/`). Local `npm install && npm run dev` needs nothing and stays on prepared answers; `vercel dev` with `.env.local` from `vercel env pull` runs the live model locally. Status route reports `live: false` with no key; POST answers 503. Model `claude-sonnet-5-5` (`claude-haiku-5-5` until 2026-12-13); key owner Elisabeth.
- **Purity and coverage gates** already run in layer 1 (engine purity scan, a test per rule id); new tests must not weaken them.

## UX & Interaction Patterns

- **Flow 1 (main journey):** start, site-office meeting (skippable), Konsept, Tidsplan, Risiko og reserve, Legg frem, execution with events and "Din vei" / "AI-veien", debrief with budget bridge, conclusion and log download. 8 floors exceeds the height limit: "Neste" is blocked with a visible reason.
- **Flow 2 (warned plan):** keep a frame estimate well below reference despite the *Varsel*; the approval dialog lists the open warning; it is logged with its time; the debrief shows the warning beside what actually happened.
- **Keyboard:** tab order follows reading order (top bar, step rail, form, consequence card, primary action, adviser); skip link "Gå til Rådgiver" first on each surface; Space pauses stage 2 outside text fields; no drag-and-drop. Controls to cover: floors slider, system radios, event card, crew stepper, approval dialog (focus starts on "Gå tilbake"), term popover (Esc closes).
- **Screen reader:** polite, debounced announcements for figure changes and new adviser messages; assertive for blocking warnings; focus moves to the event title when the run stops; focus never moves into the adviser automatically; disabled primaries use `aria-disabled` and stay focusable.
- **Never colour-only status;** "Vis som tabell" for Gantt and bridge; 2 px accent focus ring; reduced motion cuts highlights and 3D transitions.
- **Platform:** desktop only, minimum 1024 × 600, notice below that width.

## Cross-Story Dependencies

- 6.1 needs the run and debrief surfaces finished (stories 4.8, 5.6, 5.7). Story 5.6 is still backlog, so 6.1 cannot fully pass until it merges.
- 6.2, 6.3 and 6.4 build on 6.1 and can run in parallel after it.
- 6.5 builds on 6.3 (uses the manual test plan to record results).
- 6.6 needs the Vercel setup (3.8) and 6.2; its clean-machine run and secret scan come last.
- 6.3 must list the live adviser check (from story 3.9) as open until the Vercel key variables exist.
