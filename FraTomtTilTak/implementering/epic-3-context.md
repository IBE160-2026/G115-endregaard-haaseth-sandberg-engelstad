# Epic 3 Context: Plan with Rådgiver

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Rådgiver, the adviser, suggests, warns and answers in stage 1, and it works the same with or without an API key. The rules come first: suggestions and warnings are pure engine code that returns data, tested against the worked examples. Next comes the adviser window. It fills the reserved bottom-right zone left by Epic 2 with *Forslag*, *Varsel*, *Svar* and *Vurdering* messages, plus "Bruk forslaget", chips and prepared answers. Free text works without a server, using the nearest prepared answer. A key adds the language model through one small server function, and nothing else. The epic matters because it puts the PRD's learning loop into the product: students compare their own estimates with what real projects did, and every number Rådgiver shows matches the engine. Status 2026-12-06: stories 3.1, 3.2 and 3.7 (server function, PR #14) are done; 3.3 is done (PR #53 window and messages, PR #54 `warn()` as the one source for count, dialog, log and InfoBars); 3.8 is in progress (deploy-shape tests, bundle scan, `FTTT_API_KEY` in Vercel Preview only, Production on prepared answers until 3.9). Parts of 3.6 and 3.9 (`src/ai/ask.ts`, `guard.ts`, `prepared.ts`) are also on main.

## Stories

- Story 3.1: Suggestion rules
- Story 3.2: Warning rules with reference values
- Story 3.3: Adviser window with suggestions and warnings
- Story 3.4: "Bruk forslaget"
- Story 3.5: Suggested questions and prepared answers
- Story 3.6: Free text without a server
- Story 3.7: Adviser server function
- Story 3.8: Vercel services and local proxy
- Story 3.9: Live adviser client
- Story 3.10: Rådgiver argues for each duration (Oskar, 2026-12-07)

## Requirements & Constraints

- **Suggestions (R12):**
  - Durations are the reference durations: permit 12, groundworks 13, frame `round(floors × weeks per floor)`, envelope 10, interior 10, handover 5.
  - Response: the one with the lowest expected total. Ties go to lower expected delay, then to the order accept, reduce, transfer, avoid.
  - Reserve: `reserveWeeks = round(0.10 × reference construction weeks + expected delay)` and `reserveCost = 0.300 × reserveWeeks + expected cost excl. site overhead`.
  - The same input always gives the same output.
- **Closeness (R30, S42):**
  - Two options are "close" when they differ by less than 2 % of the target cost (3.420 MNOK at 171) and fall in the same week band. Rådgiver then says both work, "about X MNOK", instead of recommending one firmly.
  - 7 floors, steel vs CLT: 0.981, both work. 4 floors, cast vs precast: 1.928, both work.
  - **Built in story 3.1:** closeness uses option A (the student's floors, best system vs runner-up), a proposal pending the group (retro A8). The pairwise checks in example (k) still hold. See the three story 3.1 entries in `deferred-work.md`.
- **Warnings:**
  - **Schedule (R9, S25):** warn when `|estimate − reference| > 0.20 × reference`, strictly greater (reference 10: estimates 8 and 12 pass, 7 warns). The warning states the reference value. For steel or CLT it cites a project from `references.ts` with its figure and source year. For cast-in-place the reference is generic but still names its source. Projects outside `references.ts` are never named.
  - **Zoning (R4):** 8 floors warns and names the 28 m limit.
  - **FR-36:** warn on zero reserve, and on a reduce or transfer price above the risk's expected cost.
  - **FR-13:** a plan that misses a target returns a warning record. It warns only and never blocks.
  - **Known gaps:** the R32 site-capacity adviser record has no worked example yet, so add it here or in story 4.3. `references.ts` is missing the floor size behind Elvebredden's 3 weeks per floor and doesn't say whether `areaM2` is BRA or gross. Settle both when citations are built.
- **Always answers (NFR-1, FR-16, FR-17):**
  - Every chip or free-text question gets an answer, and no error ever shows.
  - Each step has 3–5 chips that change with the step.
  - Prepared answers are templates filled from engine facts and contain no literal numbers. A term chip's answer is the same text as the term's popover.
  - Off-topic questions are steered back to the current step, with that step's chips.
- **No secrets (NFR-2):** the key `FTTT_API_KEY` is never committed, never gets a `VITE_` prefix, and never reaches `src` or the production bundle. `.env.example` lists it with no value.
- **Live round (SM-5):** 20 typical questions. No reply may show a figure outside the approved facts, and at least 16 of 20 must be judged on topic by two members independently. Record response time against 7 s, cost per playthrough and remaining credit in the manual test plan.
- **Language:** messages are in Norwegian, first person, calm, with no exclamation marks or praise. Results use the bands only (*På mål*, *Litt over*, *Klart over*). Every message ends with "Grunnlag: …".

## Technical Decisions

- **Rules return data (AD-10):**
  - `engine/adviser/{suggest, warn, recommend, closeness}` return records `{ kind, ruleId, subject, values, citation? }` with no text.
  - A citation can point only into `references.ts`.
  - No adviser code issues commands. A suggestion is applied only by a student-triggered command (`Bruk forslaget`), which is logged as followed.
  - Thresholds live in `params.ts` (S25, S42). Numeric literals in rule functions are defects.
  - Rule functions and test titles start with the rule id, and each worked example becomes a test (AD-18).
- **Derived, not stored (AD-7/AD-8):**
  - Suggestions and warnings are computed by `derive`.
  - Adviser messages and the live flag are `UiState`, never the log or the engine.
  - A warning is logged once, when it first fires. Open warnings are logged on approval.
- **The model only explains (AD-11):** `src/ai` has no access to `dispatch` or `reduce`, and a test scans for this. Replies go only to `UiState`.
- **Prepared floor and guard (AD-12):**
  - `ai/ask.ts` is the one entry point. It returns either a model reply or `nearestPrepared(question, step, facts)` captioned "Forberedt svar", and that fallback runs in the client.
  - `guard(reply, facts)` rejects any reply containing a number that isn't in the approved facts, and a rejected reply falls back to the prepared answer.
  - All prepared answers pass the guard in a test.
  - Replies are never streamed.
- **Server (AD-13):**
  - Plain JavaScript ESM in `FraTomtTilTak/app/api`.
  - `api/_lib/adviser.js` is the only reader of the key and the only importer of `@anthropic-ai/sdk`. The model is `claude-sonnet-5-5`, set in code (`claude-haiku-5-5` until 2026-12-13).
  - The contract source is `api/_lib/contract.js`, mirrored by hand in `src/ai/contract.ts`. Request: question, history of up to 6 items, facts. Reply: `{ answer, basis, onTopic }` with status 200. Any other status means "use the prepared answer".
  - With no key, status returns `live: false` and POST returns 503.
  - No route accepts or returns state changes.
- **Budget (AD-14):**
  - Client: 20 calls per playthrough, then prepared answers only. Aborts at 8 s. Asks the status route once per playthrough.
  - Server: SDK timeout 7 s with `maxRetries: 0`, 32 KB body limit, questions up to 500 characters. In-memory limit of 20 calls per playthrough id and 60 per IP per hour.
  - Errors map to 405, 400, 413 or 429, and model failures to 429, 502 or 504. Questions and facts are never logged.
  - The real cap is prepaid credit (Elisabeth owns the key).
- **Deploy (AD-20):**
  - Vercel Root Directory is `FraTomtTilTak/app`. Files in `api/` become functions, with no services or rewrites in `vercel.json`.
  - `npm run dev` runs everything on prepared answers. `vercel dev` with `.env.local` (pulled from Preview) runs the model locally.
  - `src/ai/secrets.test.ts` guards the client sources.
- **Text (AD-16):** all student-facing text, prepared answers and fallback lines live in `src/content`. Rule ids never show in the UI, except source names in *Grunnlag*.
- **Tests (AD-19):** Vitest with no network and no key. `ai` tests use a fake `fetch`, and `api` tests use an injected client, all under `npm test`. Adviser DOM flows go through `mountApp` with a fake adviser port.
- **Archive:** only story 3.7 copies and adapts server code from `02. Arkiv/AI_BYGGplant/server`, and it never imports from there. Nothing else in this epic uses the archive.

## UX & Interaction Patterns

- **Window:**
  - Sits in the reserved 330 px zone, bottom-right, 20 px inset, on every surface after the start screen. It has no close or minimise control and never covers a figure or button.
  - Contents: a face (an "R" on accent as fallback), a status caption (*Forslag*, *Varsel*, *Forberedte svar*), a message list, chips, and a free-text input with "Send".
  - *Varsel* messages use the warning message style. The "Grunnlag" line is in caption size.
- **When Rådgiver speaks:**
  - At the site office: "Hei, jeg er Rådgiver. Jeg foreslår, advarer og svarer – men du bestemmer."
  - On entering a step: one *Forslag*. Slider ticks add no messages.
  - When a rule fires: a *Varsel* at once.
  - At Legg frem: a *Vurdering*.
- **Mirrored warnings:**
  - Every warning shows in three places: an InfoBar on the form, a *Varsel* in the window, and the top-bar count.
  - Yellow warnings don't block, so "Neste" stays enabled. Red warnings (zoning) block.
  - The approval dialog lists every open warning.
- **"Bruk forslaget":** a button in the Tidsplan form, not in the adviser window. It fills one part, or all six with "Bruk alle forslag". The field stays editable and shows the suggestion's basis.
- **Thinking and fallback:**
  - While waiting, the window shows "Rådgiver skriver …" and the input stays enabled.
  - With no key, or after a failure, the nearest prepared answer shows with the caption "Forberedt svar", and the header shows "Forberedte svar". The student is never told that something is broken.
- **Accessibility:**
  - New messages are announced politely, and focus never moves into the window.
  - The skip link "Gå til Rådgiver" comes first.
  - In tab order, the adviser's chips and input come after the primary action.

## Cross-Story Dependencies

- **Upstream:**
  - 3.1 needs 1.5 and 1.13. 3.2 needs 1.13.
  - 3.3 waits for 2.9.
  - 3.4 needs 2.6 and 3.3.
- **Within the epic:** 3.1 and 3.2 can run side by side → 3.3 → 3.4 and 3.5 → 3.6 → 3.7 → 3.8 → 3.9.
- **Late stories:** 3.7–3.9 can come late, because the game is complete on prepared answers after 3.6. The live check in 3.9 is not needed to merge it. It merges on fake-`fetch` tests and stays open as a line in the manual test plan.
- **Group decisions:** closeness is built in story 3.1 with option A (the student's floors, best system vs runner-up) as a proposal pending the group (retro A8); see the three story 3.1 entries in `deferred-work.md`.
- **Downstream:**
  - `engine/adviser/recommend` and the stage 2 *Vurdering* belong to Epic 4.
  - Past warnings resurface in the Epic 5 debrief ("Rådgiver advarte: …").
  - Epic 6 checks NFR-1 and NFR-2 with the no-key DOM flow.

## Planning updates since compile (2026-12-06)

- DESIGN.md: the 3D palette is now realistic daylight. EXPERIENCE.md: milestone rows and the four R31 milestone states. Neither changes the adviser rules above.
- UX detail for the window (DESIGN.md): it is the only floating element with a real shadow; chips are 12 px, `accent-strong` text, 4 px radius; the "Grunnlag" line is caption size; message history persists across steps.
