# G115 — Fra tomt til tak

Group project in **IBE160 Programming with AI** at Molde University College, autumn 2026 (15 ECTS credits).

This repository contains the group's application and the documentation of how it was developed, tested and quality-assured with AI.

## The project

*Fra tomt til tak* ("From plot to roof") is a 20-minute web simulator in which a newcomer runs a construction project as its project manager: an office building for 100 employees near the centre of Oslo, for a fictional client.

1. **Plan (the main part).** The student chooses the number of floors and the structural system, estimates the schedule, and chooses how to meet the known risks, with an AI adviser beside them.
2. **Execute.** The plan is put to the test. A few unforeseen events hit, and the student chooses a response. Each choice is compared with the AI's path from the same state.
3. **Debrief.** A budget bridge shows where the deviation came from, the decisions are ranked by how much they mattered, and a short conclusion ties the result to the learning goals.

### Why

Building projects run on average 32 % over schedule and 62 % over cost. Project management is usually taught through static artefacts, so learners rarely see how a plan breaks. Here the student's own plan is tested, which makes the consequences theirs.

## Status

**The project has been handed in** (status recorded 15 December 2026). The group chose this direction after comparing three proposals. **Version 1.0 is the hand-in version.** All three stages can be played from the start screen to the debrief, with or without a Claude key. Epics 0 to 5 and epic 7 (the rebuild after test round 1) are done. In epic 6 (quality and hand-over), stories 6.1 to 6.5 are done, the manual test plan has had four rounds (R1 to R4, 11 to 14 December 2026), and this README with the hand-over (story 6.6) is done; see [sprint-status.yaml](FraTomtTilTak/implementering/sprint-status.yaml). On 14 December, Trond Skistad, who is not in the group, played two full playthroughs on the published app and looked through the repository on GitHub; see round R5 in the [manual test plan](FraTomtTilTak/app/docs/manual-test-plan.md). The previous game (v0.5, *Regjeringskvartalet Light*) was removed in story 1.6 and is kept as the git tag `v0.5`. The published app is at <https://g115-endregaard-haaseth-sandberg-en.vercel.app>.

![Tidsplan, step 3 of the plan: an estimate for each main part, the Gantt chart against the target week 67, and Rådgiver warning that groundworks is far below the reference](FraTomtTilTak/app/docs/skjermbilder/2026-12-13/1440-tidsplan.png)

*Tidsplan in stage 1, on a build without a key (Rådgiver shows "Forberedte svar"). The top bar holds the budget and the finish week against the client's targets, 171 MNOK and week 67.*

### How to play

1. Open the app and press «Start spillet», then «Start ny gjennomspilling». The client's order is read in the site hut; «Hopp over» goes straight on.
2. **Konsept:** choose the number of floors and the structural system. The top bar shows the cost and finish week against the targets.
3. **Tidsplan:** estimate whole weeks for each of the six main parts, or press «Bruk forslaget», and pick two or three milestones.
4. **Risiko og reserve:** choose a response to each known risk, and set a reserve in weeks and MNOK. Ask Rådgiver about any step in the box at the bottom right.
5. **Legg frem:** read the warnings, then «Godkjenn planen».
6. **Stage 2:** «Start byggingen». At each event, choose an option; your path is compared with AI-veien, the AI's own plan. Space pauses the run when no button or field has focus.
7. **Stage 3:** the debrief shows the result, the budget bridge, what mattered most and your plan against the actual. «Last ned beslutningsloggen» gives the decision log as CSV.
8. A full playthrough took about 30 minutes in round 1, 21 in round 2 and 8 in round 3 of the manual tests. The game needs a window at least 1024 px wide.

**Known gap: zoom at 200 %** (WCAG 1.4.4 Resize text, 1.4.10 Reflow). The game is made for desktop (NFR-7), and its layout needs at least 1024 px (UX-DR25). At 200 % zoom on a laptop the window is narrower than that, so the game shows a notice asking for a wider window, and it cannot be played. A narrow layout is out of scope; see the accessibility part of `FraTomtTilTak/app/docs/manual-test-plan.md`.

**Known gap: screen reader announcements in Safari** (WCAG 4.1.3 Status Messages). With VoiceOver in Safari on macOS, Rådgiver's messages (the greeting, the Forslag on entering a step, the answer to free text) are not read out on their own, and the event title is not read when the run stops at an event. The text is on screen and can be read by moving to it. With VoiceOver in Chrome the free-text answer is read out on its own, so the gap is specific to Safari. Hedda Endregaard found it with real VoiceOver on 11 and 12 December; see "Screen reader round 1" and "Screen reader round 2" in [`FraTomtTilTak/app/docs/manual-test-plan.md`](FraTomtTilTak/app/docs/manual-test-plan.md) (rows 2 and 5). The group chose not to merge an untested fix the day before hand-over. The likely fix is one hidden status region that exists from page load, plus moving focus after the new content is drawn; it must be rerun in Safari and Chrome before it counts as fixed.

**Known gaps left at hand-in (2026-12-14).** The group drew the line here, and these stay as found:
- Performance (NFR-4): the 3D card checks its quality only once per card, so a heavy part later in stage 2 does not step the view down. The first CLT choice after loading pauses for about 0,9 s. The frame-rate measurement on an ordinary laptop was not passed.
- Layout: at 150 % zoom (1272 × 588) «Bruk forslaget» is cut off by 38 px in the Tidsplan card. The duration fields are a `<fieldset>`, which never gets narrower than its content, and the Prosjektering row's «hele uker, minst 12» does not wrap; `min-inline-size: 0` on the fieldset plus letting that text wrap fixes it in the browser. At the same size every screen scrolls 12 px, because the frame's minimum height (`--frame-min-height`) is 600 px. The stage 2 3D view is 129 px high there and hides its footer, as the thresholds from PR #253 intend, but the «Gå rundt på byggeplassen» button covers part of the worker's speech bubble at an event. At 125 % (1536 × 730) the 3D card is fine (stage 184 px, footer shown). At 1024 px the «Plan mot faktisk» figure is wider than its column and scrolls sideways. Checked on 14 December; there was no time to fix these before hand-in.
- Not measured: the playthrough time with five testers outside the group (SM-1), SM-2, SM-4 and NFR-3. Round R5 had one outside tester.

## With or without a live adviser

The game runs in two modes. They differ only in how Rådgiver answers a question the student writes in free text; suggestions, warnings, events and the debrief come from the rules in the engine and are the same in both.

|                          | Without a key (the default)                                                                    | With a key (live Rådgiver)                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Where                    | `npm run dev`, `vercel dev` without a key in `.env`, and any deploy without `FTTT_API_KEY` | The published app (Production), pull-request previews, and `vercel dev` with `FTTT_API_KEY` in `.env`                   |
| What you need            | Node.js                                                                                        | A Claude API key (`FTTT_API_KEY`) on the server. The group's key is stored in Vercel and is not shared                           |
| A free-text question     | A prepared answer, marked *Forberedt svar*                                                     | Claude (`claude-sonnet-5-5`) answers freely about the student's own plan. Every number in the reply is checked against the engine |
| When something goes wrong | Nothing can: no call is made                                                                 | An error, a timeout or a figure that does not match gives the prepared answer instead                                            |

**For the examiner.** To see the live adviser, open the published app at <https://g115-endregaard-haaseth-sandberg-en.vercel.app>; the key is set in Production. A clone of this repository has no key, so `npm run dev` answers free-text questions with prepared answers, and the rest of the game is the same. To run the live adviser locally, you need your own Claude API key: copy `FraTomtTilTak/app/.env.example` to `FraTomtTilTak/app/.env`, set `FTTT_API_KEY`, and run `npx vercel dev` (this needs a Vercel login; see *Kjøre lokalt* below).

## Run locally

Requires [Node.js](https://nodejs.org/) 22.12 or newer. No API keys or accounts are needed.

```bash
cd FraTomtTilTak/app
npm install
npm run dev           # serves the app at http://localhost:5173; open it and press «Start spillet»
npm test              # runs the unit and DOM tests (Vitest)
npm run coverage      # runs the same tests and measures coverage; report in coverage/index.html
npm run build         # type-checks and builds to dist/
npm run preview       # serves the built dist/ at http://localhost:4173
npm run check:bundle  # after a build: fails if dist/ holds the key name, the SDK or process.env
npm run lint          # checks lint rules and formatting (Biome); fails on any error or warning
npm run format        # rewrites files to the shared format
npm run e2e           # browser tests (Playwright with axe) in Chromium, desktop and phone size
npm run shot          # screenshots of / and /?spill&seed=1 at desktop and phone size, to .shots/
npm run icons         # writes the icon set in assets/icons/ again from generate.mjs
npm run eval:adviser  # Rådgiver's quality test; without a key it prints how to set one and stops
```

`npm run e2e` and `npm run shot` need Chromium for Playwright once: `npx playwright install chromium` (on Linux, `npx playwright install --with-deps chromium`, as in CI). Both start their own Vite server. `npm run eval:adviser` calls Claude only with `FTTT_API_KEY` or `ADVISER_URL` set, writes its report to `FraTomtTilTak/implementering/adviser-eval/`, and is never part of `npm test` or CI.

On every pull request and every push to `main`, GitHub Actions runs two jobs on Node 22 ([ci.yml](.github/workflows/ci.yml)): `npm run lint`, `npm run coverage`, `npm run build` and `npm run check:bundle` in one, and `npm run e2e` in the other. A red check means one of them failed. Vercel only builds (which includes the type check) and runs neither lint nor tests.

CI runs the tests through `npm run coverage`, which fails if `src/engine` (the simulation rules) drops below the thresholds in `vite.config.ts`; measured on 2026-12-13 at commit `69bfe64`, the whole app had 89 % line and 85 % branch coverage, and `src/engine` had 99.6 % line, 96.8 % branch and 100 % function coverage.

> **Windows 11 with Smart App Control:** Windows may block `biome.exe` ("En programkontrollpolicy har blokkert denne filen" / "An Application Control policy has blocked this file"). Then `npm run lint` and `npm run format` do not run. `npm test` notices that Biome cannot start and skips the 7 lint tests in `src/lint.test.ts` with a message, so the local suite stays green; all other tests and the app itself are unaffected. CI (where `CI=true`) never skips them: it runs lint and tests on Linux for every pull request and push to `main`, so see the CI result on GitHub.

### Kjøre lokalt

There are two ways to run the game locally, and they differ only in how Rådgiver answers free-text questions.

- **Prepared answers: `npm run dev`.** Vite serves the game but does not run the server function in `app/api/`. `GET /api/adviser/status` therefore returns the game's HTML page instead of JSON, the client reads that as "no live adviser", and every question gets a prepared answer marked *Forberedt svar*. Nothing shows as an error. This needs no key and no account.
- **Server functions: `vercel dev`.** This runs the game and the functions in `app/api/` together. It needs access to the group's Vercel project, whose Root Directory is `FraTomtTilTak/app` (checked 2026-12-07, retro item B7):

  ```bash
  cd FraTomtTilTak/app
  npx vercel link   # once: pick the group's project
  npx vercel dev    # GET /api/adviser/status gives {"live":false} without a key
  ```

  Without a key the functions answer as on a deploy with no key: the status route gives `{"live":false}`, and every question gets a prepared answer. `vercel env pull` cannot give you the key, because it is stored as a *Secret* (see below). For a live adviser locally, the key owner copies `.env.example` to **`.env`** (not `.env.local`) and fills in `FTTT_API_KEY` by hand on its own line, with no quotes; then the status route gives `{"live":true}`. `vercel dev` (CLI 69) does not read `.env.local`: with a key there, the status route still gave `{"live":false}`, and with the same key in `.env` it gave `{"live":true}` (checked 2026-12-14). Delete the key from `.env` when you are done.

  On **Windows**, turn on Developer Mode (Settings → System → For developers) first. Without it `vercel dev` stops with `EPERM: operation not permitted, symlink` while it installs its builders.

  `.env` and `.env.local` are ignored by git (the root `.gitignore` ignores `.env` and `.env.*` and keeps only `.env.example`). Never commit them, and never give the key a `VITE_` prefix. `vercel` is not a dependency of the app; `npx` fetches it. If `vercel link` writes a `.gitignore` in `app/`, delete it: the root `.gitignore` already covers `.vercel` and `.env.*`, and its `.env*` line would also hide `.env.example`.

**The key per environment.** `FTTT_API_KEY` is set in Vercel for **Production and Preview**, not Development, as a *Secret* (`npx vercel env ls`). Production and pull-request previews run the live adviser (previews need a Vercel login); `npm run dev` and `vercel dev` run on prepared answers unless you put the key in `.env`. Decided on 2026-12-11 (F-3, see `FraTomtTilTak/G115_Dilemmas.md`). The key is set by hand in the Vercel dashboard; no code reads it outside `app/api/_lib/adviser.js`.

The simulation engine lives in `FraTomtTilTak/app/src/engine/` (built from story 1.9) and has no UI code.

## Architecture at a glance

*The architecture as built in version 1.0. The full rules (AD-1 to AD-20) are in the [architecture document](FraTomtTilTak/planlegging/architecture/architecture-fra-tomt-til-tak-2026-11-05/ARCHITECTURE-SPINE.md), and its Structural Seed maps each folder to the stories that built it.*

**Parts.** A static web app in TypeScript, built with Vite, with the 3D site in three.js. It runs entirely in the browser. The only server code is one small function on Vercel that calls Claude.

| Part | Folder | Does |
|---|---|---|
| Engine | `app/src/engine` | All figures: cost, time, risks, events, the AI path and the debrief. Pure and deterministic, so the same seed and choices always give the same result. |
| Adviser rules | `app/src/engine/adviser` | Suggestions, warnings and recommendations, computed by rules, never by the language model. |
| Content | `app/src/content` | Norwegian text and prepared answers, filled with figures from the engine. |
| AI layer | `app/src/ai` | Sends a free-text question to the server, checks the reply, and falls back to a prepared answer. |
| View | `app/src/ui` | Screens, Gantt chart and the 3D site. Holds the state and shows it. |
| Server function | `app/api` | Holds the Claude key and calls the Claude API. Nothing else. |

**Data flow.** The student's choice becomes a command. The command changes the one playthrough state, and the engine recalculates everything from that state. The view and the 3D site only read the state; they never change figures. Every choice is recorded in the decision log.

**Where Claude is called, and how the key is protected.** Only free-text questions to the adviser go to Claude (FR-17). The browser sends the question and the approved facts to `/api/adviser` on Vercel. The server function adds the key from a Vercel environment variable and calls Claude (`claude-sonnet-5-5`). The key is never in the repository or the browser; the repository has only `.env.example` without values. The function limits calls per playthrough and per IP address, and a spend limit on the Claude account is the hard cap. Before a reply is shown, every number in it is checked against the engine's figures; if one does not match, the reply is discarded.

**Without a key.** The whole game works with no key, no account and no server: suggestions and warnings are rules, and every question gets a prepared answer, marked *Forberedt svar*. This is the default with `npm run dev` and `vercel dev`; Production and pull-request previews have the key (see *Kjøre lokalt*). With a key, a failed or slow call also falls back to a prepared answer: the server gives the model 30 seconds, and the whole question, one retry included, takes at most 45 seconds.

```mermaid
graph LR
  student[Student] --> view[View and 3D]
  view -->|command| engine[Engine and adviser rules]
  engine -->|figures| view
  view -->|free-text question + approved facts| fn["/api/adviser on Vercel<br/>key in environment variable"]
  fn --> claude[Claude API]
  claude --> fn
  fn -->|reply, checked against the figures| view
  view -. no key, error or timeout .-> prepared[Prepared answer in the browser]
```

## Folder structure

Everything for *Fra tomt til tak* is in one folder:

- `FraTomtTilTak/` — the project
  - `app/` — the application and its build setup. Vercel builds from here.
    - `src/` — the game: `engine/`, `content/`, `ai/` and `ui/` (see the table above), with each test beside its code
    - `api/` — the server function that calls Claude, with its helpers and tests in `api/_lib/`
    - `assets/` — the 3D environment maps, models and textures (`hdri/`, `models/`, `textures/`), and the icons in `icons/`, written by `assets/icons/generate.mjs`
    - `e2e/` — browser tests (Playwright with axe)
    - `eval/` — Rådgiver's quality test (`npm run eval:adviser`)
    - `test/` — test harnesses, seeded draws and the shared source scan
    - `scripts/` — `check-bundle.mjs` (no key in the built bundle) and `shot.mjs` (screenshots)
    - `docs/` — the manual test plan, the performance and timing sheet, and screenshots from the manual checks
  - `planlegging/` — the plans: brief, PRD, simulation rules, research, UX, architecture and `epics.md`
  - `implementering/` — one spec per story or fix, the epic contexts and retrospectives, the sprint status, the deferred work and the adviser evaluations
  - `G115_*.md` — the group's G115 files (changelog, dilemmas, final prompt, recommendations, reflection report)
- `.github/workflows/ci.yml` — CI: lint, tests with coverage, build, bundle scan and browser tests
- `01. Admin/` — course material: the instructor's feedback on the brief
- `02. Arkiv/` — what *Fra tomt til tak* replaces, kept as a source of ideas: the earlier plans, the v0.x specs, and AI_BYGGplant with its agents (see its README)
- `_bmad/` — the BMAD framework, with its Claude Code skills in `.claude/skills/`
- `.logs/` — session logs per group member

## Process evidence

How the app was planned, built, reviewed and tested with AI, in the order a reader may want it:

- **Plan to code.** The [PRD](FraTomtTilTak/planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/prd.md) §13 maps each item in the assignment to its FRs and the stories that built them; [epics.md](FraTomtTilTak/planlegging/epics.md) maps every FR and NFR to stories.
- **Specs.** One spec per story or fix in [`implementering/`](FraTomtTilTak/implementering/) (`spec-*.md`), each with its intent, tasks, acceptance criteria, implementation notes, review triage log and verification.
- **Sprint status.** [sprint-status.yaml](FraTomtTilTak/implementering/sprint-status.yaml): every story's state and the retro action items.
- **Retrospectives.** [Epic 1](FraTomtTilTak/implementering/epic-1-retro-2026-11-30.md) and [epic 3](FraTomtTilTak/implementering/epic-3-retro-2026-12-07.md); retrospectives were held for epics 1 and 3 only; the [deferred work](FraTomtTilTak/implementering/deferred-work.md) holds what reviews and retros left for later.
- **Decisions and dilemmas.** [G115_Dilemmas.md](FraTomtTilTak/G115_Dilemmas.md): the choices Claude Code put to the group, with the replies word for word; [G115_Changelog.md](FraTomtTilTak/G115_Changelog.md): the major iterations, with their pull requests.
- **Session logs.** [`.logs/`](.logs/): what each member did in each working session with Claude Code, and their open points in `issues.md`.
- **Manual tests.** The [manual test plan](FraTomtTilTak/app/docs/manual-test-plan.md), with rounds R1 to R4 and their follow-ups, and the [screenshots from the checks by hand](FraTomtTilTak/app/docs/skjermbilder/2026-12-13/README.md).
- **Adviser evaluation.** Rådgiver's quality test runs 32 questions against the live model; the reports are in [`adviser-eval/`](FraTomtTilTak/implementering/adviser-eval/), the newest [2026-12-14-1757.md](FraTomtTilTak/implementering/adviser-eval/2026-12-14-1757.md).
- **Performance.** The [performance and timing sheet](FraTomtTilTak/app/docs/performance-and-timing.md): time per stage and frame rate, measured with the `&maaling` panel.

### Review examples

Before merge, a story's change was reviewed by AI reviewers with different lenses (blind, edge case, verification gap), and each finding was triaged in the spec's Review Triage Log: patched, deferred or rejected, with the reason. Three findings that changed the code:

- **A purity scan that missed code** ([spec 1.10](FraTomtTilTak/implementering/spec-1-10-seeded-table-and-purity-checks.md), finding 1, medium). The scan that keeps the engine free of the clock and the DOM stripped comments before strings, so code after `'a//b'` and code in `${…}` in a template string was never scanned. It was replaced by a one-pass scanner, and planted cases now turn it red.
- **A test that passed with nothing checked** ([spec 2.11](FraTomtTilTak/implementering/spec-2-11-restyle-the-app-to-the-filmisk-direction.md), finding 10, high). The parser in the design-token value test skipped colours starting with `#`, so the test passed vacuously. A count check now fails an empty parse.
- **Keywords that let an off-topic question through** ([R3 follow-ups](FraTomtTilTak/implementering/spec-r3-follow-ups.md), finding 1, high). New prepared-answer keywords («bør», «lønner», «pris») sent «Bør jeg ha en reserve?» to the wrong answer and let «Bør jeg spise pizza?» be answered. The keywords were narrowed, with routing and off-topic tests.

## Planning documents

All in `FraTomtTilTak/planlegging/`:

- [Product brief](FraTomtTilTak/planlegging/briefs/brief-G115-tre-stadier-2026-10-29/brief.md)
- [PRD](FraTomtTilTak/planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/prd.md), with [simulation rules and worked examples](FraTomtTilTak/planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md)
- [Research: figures](FraTomtTilTak/planlegging/research/research-fra-tomt-til-tak-2026-10-31/research.md) and [research: reference projects](FraTomtTilTak/planlegging/research/research-referanseprosjekter-2026-10-31/research.md)
- [UX: EXPERIENCE.md](FraTomtTilTak/planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/EXPERIENCE.md) and [DESIGN.md](FraTomtTilTak/planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/DESIGN.md)
- [Architecture](FraTomtTilTak/planlegging/architecture/architecture-fra-tomt-til-tak-2026-11-05/ARCHITECTURE-SPINE.md)
- [Clickable demo of the proposal](FraTomtTilTak/planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/mockups/demo-fra-tomt-til-tak.html): download and open in a browser

### Earlier ideas

*Fra tomt til tak* replaces the earlier plans, but they hold ideas and data the group builds on. They are kept in `02. Arkiv/`, apart from the current documents so that nobody works on the wrong one:

- [Earlier product brief](02.%20Arkiv/planning-artifacts/briefs/brief-G115-2026-10-29/brief.md) (Regjeringskvartalet Light)
- [PRD for ByggAPP v0.5](02.%20Arkiv/planning-artifacts/prds/prd-G115-endregaard-haaseth-sandberg-2026-11-03/prd.md) and [PRD for AI_BYGGplant](02.%20Arkiv/planning-artifacts/prds/prd-AI_BYGGplant-2026-11-05/prd.md)
- The v0.5 game itself is kept as the git tag `v0.5`

Development follows the [BMAD framework](https://bmadcode.com/).

## Members

- Hedda R Endregaard
- Oskar Lia Haaseth
- Elisabeth Sandberg
- Trond Engelstad
