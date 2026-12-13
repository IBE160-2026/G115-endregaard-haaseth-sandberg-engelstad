---
title: 'Story 5.6: Debrief: risks, AI path, trust and conclusion'
type: 'feature'
created: '2026-12-09'
status: 'done'
route: 'dispatch'
review_loop_iteration: 2
baseline_commit: 'a6dbca95a253eeff1d0f637c5301c335eed94eef'
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The stage 3 debrief stops after *Plan mot faktisk*. The student never sees which risks hit, how the AI's path ended, how far to trust the AI, or what to do differently next time (FR-25 to FR-28, story 5.6 in `epics.md`).

**Approach:** Add four sections after *Plan mot faktisk* and before the log download: *Risikoer*, *Din vei mot AI-veien*, *AI-tillit* and *Konklusjon*. They are fed by engine functions that already exist (`aiPath`/`bridge`, `trust`, `goals`, `knownRisks`, the decision log). Elisabeth owns the story (agreed with Trond, 2026-12-09).

## Boundaries & Constraints

**Always:**
- Show what the engine computes. AI-path figures follow R26 as coded (173.690, not the document's 173.800), as the bridge already does (`deferred-work.md`).
- Text lives in `content/`. Engine code returns data only (AD-10). Voice follows UX-DR29: *du*, plain Norwegian, facts not blame, bands only, no exclamation marks.
- The empty-state sentences are word for word from `EXPERIENCE.md:128`: «Ingen av risikoene inntraff.» and «Du bommet ikke på noen læringsmål.»
- The goal names and the "Neste gang" advice come from the UX mockup (`mockups/demo-fra-tomt-til-tak.html:246`). The advice texts are listed in Design Notes.
- **Decision (Elisabeth, 2026-12-09):** *AI-tillit* shows the figures `trust()` computes now, including Hedda's proposal for R27: when a swap removes a later choice, the event's first option is used. The group's confirmation stays open in `deferred-work.md`, and a later change touches only `trust.ts`.
- The sections use the existing `section(id, body)` helper and `DEBRIEF_SECTIONS`, so the rail and the headings follow automatically.

**Never:** no change to engine rules (`bridge`, `impact`, `replay`, `trust`, `goals`, `aiPath`); no second cost calculation in the UI; nothing in `ui/scene/*`; no change to the log download (5.7).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior |
|---|---|---|
| Risks | Finished run with known risks | One row per known risk in R10 order: name, chosen response (missing = *Aksepter*), «Inntraff» / «Inntraff ikke»; one row per decided event: name and option chosen (hire with *h*) |
| No risk occurred | No known risk among the run's events | «Ingen av risikoene inntraff.» above the rows |
| AI path | Any finished run | *Din vei* and *AI-veien*: final week and cost, each with its band against the targets |
| Trust | Example (d) state | Anbefalinger 9 · Fulgt 1 · Riktige 7 · Riktige, men ikke fulgt 6 |
| Trust, no recommendations | 0 recommendations | The four figures show 0; no division |
| Missed goals | Two of four goals missed | One sentence names exactly those two; one «Neste gang:» line each, in §4.10 order |
| Reserve ran out | `risk` missed with `ranOut` | The conclusion says the reserve ran out |
| No missed goals | All four kept | «Du bommet ikke på noen læringsmål.» and no «Neste gang» |

</frozen-after-approval>

## Code Map

Paths under `FraTomtTilTak/app/src/`.
- `engine/debrief/types.ts:65` `DebriefView` -- extend with `ai {cost, week}`, `aiBands`, `trust: Trust`, `goals: readonly Goal[]`, `risks` (id, response, occurred) and `events` (id, option, h).
- `engine/derive.ts:388` `deriveDebrief` -- already builds `decided` (:395-398) and calls `bridge`. Expose `b.runs.ai` (`bridge.ts:33-37,63`), and call `trust(...)` (`trust.ts:167`) and `goals(...)` (`goals.ts:86`) with the same `decided`. "Occurred" means the risk id is among `selectEvents(plan, draws).events` (`events.ts:84`). The responses come from `plan.choices[riskId]`, and the events from `eventDecided` log entries (`playthrough.ts:85`, `decisionsOf` :180). Bands come from the same function as `view.bands`.
- `content/debrief.ts:16` `DEBRIEF_SECTIONS` -- add `risikoer`, `ai`, `tillit`, `konklusjon` after `plan`. Reuse `RISK_NAME`/`RESPONSE_NAME` (`content/risk.ts`), `OPTION_NAME`/`OPPORTUNITY_TITLE` (`content/events.ts`), the private `EVENT_NAME` (:78), and `targetWeek`/`targetCost`.
- New `content/debriefClose.ts` -- labels, empty sentences, goal names, advice, the conclusion sentence builders.
- New `ui/surfaces/debriefClose.ts` -- `debriefCloseHtml(view)`, the four sections. Export `section`/`heading` from `ui/surfaces/debrief.ts:141-147` instead of copying them. Style ideas: `pathsHtml` (`ui/surfaces/execution.ts:295`).
- `ui/app.ts:642` -- `debriefPlanHtml(...) + debriefCloseHtml(debriefView()) + debriefLogHtml()`.
- `styles.css` -- new rules at the end only.
- Tests that pin the section list: `ui/app.run.test.ts:419-422`, `ui/app.flow.test.ts:164-169` (also `deferred-work.md:158`), `e2e/stage2.spec.ts:46,76-77`, `ui/surfaces/debrief.test.ts:24-28,215-222` (stand-in `after`), `ui/surfaces/debrief.fixture.ts`, `engine/derive.debrief.test.ts`. The a11y test (`ui/a11y.test.ts`) must stay free of axe findings.

## Tasks & Acceptance

**Execution:**
- [x] `engine/debrief/types.ts`, `engine/derive.ts`, `engine/derive.debrief.test.ts` -- extend `DebriefView` by composing existing functions; test example (d): AI week 67 / 173.690, trust 9/1/7/6.
- [x] `content/debriefClose.ts`, `content/debrief.ts` -- text and section keys.
- [x] `ui/surfaces/debrief.ts`, `ui/surfaces/debriefClose.ts` + `debriefClose.test.ts` -- the four sections; unit-test every row of the matrix.
- [x] `ui/app.ts`, `styles.css` -- wire in and style.
- [x] `ui/surfaces/debrief.fixture.ts`, `debrief.test.ts`, `ui/app.run.test.ts`, `ui/app.flow.test.ts`, `e2e/stage2.spec.ts` -- update the pinned section lists to eight sections.
- [x] `FraTomtTilTak/implementering/sprint-status.yaml` -- 5-6 `done` in the merging PR (B6).

**Acceptance Criteria:**
- Given a finished run, when stage 3 opens, then the rail and the page show eight sections in order, the last four being *Risikoer*, *Din vei mot AI-veien*, *AI-tillit* and *Konklusjon*, followed by the log download.
- Given the conclusion, when the student reads it, then the main text is 2–3 sentences and names exactly the goals `goals()` marks as missed.

### Review Findings

Pass 2 (2026-12-09): blind hunter, edge-case hunter, verification gap and acceptance auditor, on `a6dbca9..3fe3acd`.

- [x] [Review][Decision] «Inntraff» always gets `badge-warn` — A risk that occurred is coloured as a warning even when she reduced or transferred it in stage 1. Resolved by Elisabeth (2026-12-09): the colour follows the response. `badge-warn` only when the risk was accepted and occurred, `badge-neutral` when it occurred but was handled, `badge-ok` when it did not occur. Became the patch below.
- [x] [Review][Patch] «Inntraff» colour follows the response (accepted → warn, handled → neutral) [app/src/ui/surfaces/debriefClose.ts:31]
- [x] [Review][Patch] No test checks that the log download follows *Konklusjon* (AC1 «followed by the log download») [app/src/ui/app.run.test.ts:435]
- [x] [Review][Patch] The «no recommendations» test's `/%\s*$/` cannot match, since the text ends with the note; drop the dead pattern [app/src/ui/surfaces/debriefClose.test.ts:155]
- [x] [Review][Patch] The S25 test is a tautology: `TRUST.note` is built from `params.S25.value`, so `toContain` always passes; check the rendered `.debrief-note` instead [app/src/ui/surfaces/debriefClose.test.ts:159]
- [x] [Review][Patch] `deferred-work.md` says the flow test checks «AI path week»; it also checks the AI path cost and all four trust counts [implementering/deferred-work.md:160]

Rejected:
- false: E1/E8 named differently from the event card. FR-25's «named as on the event card» is about opportunities, and O1/O2 match; E1/E8 use the same names as *Det som betydde mest*.
- false: `fired` from `selectEvents` is a second source of truth. `playthrough.ts:185` builds the event list from the same `selectEvents(approved, draws)`, so the two cannot diverge.
- false: imports in `engine/derive.ts` are unsorted and Biome will complain. Biome `assist` is off (`biome.json:55`), and `biome check` passes.
- low: test helpers (`nbsp`, `q`, `texts`, `render`) are copied from `debrief.test.ts`. Developers only; the fix is a refactor.
- low: e2e checks only headings and rail links for sections 5–8. Unit and flow tests cover the content; a deeper e2e is more than a direct fix.
- spec edit: the open points (R26 run 3, R27 fallback) are not shown to the student. The spec puts them in `deferred-work.md`, where they are.
- spec edit: Implementation Notes say `content/debriefClose.ts` imports `content/debrief.ts`; it is `ui/surfaces/debriefClose.ts` that does. Also `review_loop_iteration` is still 0 and the pass 1 patches are not logged as applied.

## Implementation Notes

- `DebriefView` gained `ai`, `aiBands`, `trust`, `goals`, `risks` (`RiskRow`: id, response, occurred) and `events` (`EventRow`: id, option, h). `deriveDebrief` sorts the `eventDecided` entries once and feeds the same choices to `impact`, `trust` and `goals`; no engine rule changed.
- `EVENT_NAME` in `content/debrief.ts` is now exported, so `ui/surfaces/debriefClose.ts` names events as *Det som betydde mest* does. `content/debriefClose.ts` does not import `content/debrief.ts`.
- Hire shows as «Leie inn arbeidere (8 arbeidere)», reusing `LOG_TEXT.hired` so it reads as in the decision log. The path cards reuse `PATHS` (Din vei, AI-veien, Ferdig, Sluttkostnad) from stage 2.
- The conclusion's band sentence uses the band names as written («Du endte Litt over på kostnad og På mål på tid.»), as in Design Notes. The goal count is a word (ett, to, tre, fire).
- The fixture's story 5.6 fields are example (d) as the engine computes it (AI path 173.690), while its bridge keeps the document's causes (5.646 / 0.554); the comment says so.
- The CSS uses class selectors on cells (`debrief-col`, `debrief-cell`, `debrief-trust-value`, `debrief-path-value`) to satisfy Biome's `noDescendingSpecificity`.
- `deferred-work.md`: the 6.1 item about extending `app.flow.test.ts` with the 5.4/5.6 sections is marked resolved.

## Spec Change Log

## Review Triage Log

Pass 1 (2026-12-09): blind hunter, edge-case hunter and verification gap. The six `patch` rows (#1, #3, #9, #12, #14, #16) were applied and verified in `3fe3acd`. Pass 2 is under *Review Findings* in Tasks & Acceptance.

| # | Layer | Finding | Verdict | Evidence | Route |
|---|---|---|---|---|---|
| 1 | verification-gap | No test checks a stage-1 response other than `accept` through `deriveDebrief` | medium | Every derive fixture choice is `accept`. The flow test compares ids only, so a hard-coded `accept` would pass. | patch |
| 2 | verification-gap | The flow test checks events by count and the AI path by week only | false | `derive.debrief.test.ts` pins the event ids, options, `h`, `ai` and `aiBands`. Nothing ships unverified. | reject |
| 3 | edge-case | An empty `view.events` renders a heading over a header-only table | low | `selectEvents` forces a risk only when one is eligible (`events.ts:38`). If every risk is avoided and there is no overrun, no event fires. The fix is a direct guard. | patch |
| 4 | edge-case | An empty `view.risks` says «Ingen av risikoene inntraff.» over an empty table | false | `knownRisks` always returns four risks (R10: E4, E5, E2 and the system's risk). | reject |
| 5 | edge-case | Zero recommendations mark the `ai` goal as missed | false | `trust` always counts a stage 1 duration suggestion per part, so `records` is never empty. | reject |
| 6 | edge-case | Duplicate `eventDecided` index gives duplicate rows | false | The reducer ignores a decide whose index is not the pending one (`playthrough.ts:235`). | reject |
| 7 | blind | Sprint status is `done` before review ends | false | B6 says `done` goes in the PR that merges the story, and this branch is that PR. | reject |
| 8 | blind | «KI-råd bør veies» mixes KI with the sections' «AI» | low | The goal names are taken from the mockup, as the spec says. Changing them means changing the spec. Reported to the human. | reject |
| 9 | blind | `TRUST.note`: «ble høyst N % fra forslaget» is ungrammatical | low | It is a real wording error, and the fix is a direct correction. | patch |
| 10 | blind | Band names are capitalised mid-sentence | low | The spec example writes «Du endte Litt over på kostnad», and band names are terms elsewhere in the app. | reject |
| 11 | blind | «Leie inn arbeidere (8 arbeidere)» repeats the word | low | It is the same wording as the decision log (`decisionLog.ts:80`). Changing it in one place only would make the two disagree. | reject |
| 12 | blind | The S25 test asserts the literal «20 %» | low | The test would break the wrong way if S25 changed. The fix is direct. | patch |
| 13 | blind | Fixture trust records and goal evidence are not checked against the engine | low | It affects test realism only. The derive test pins the counts and the missed goals. | reject |
| 14 | blind | The flow test checks fewer trust and AI figures than its note claims | low | It checks only two of four trust counts and no AI cost. The fix is two direct assertions. | patch |
| 15 | blind | The four trust columns have no narrow-screen rule | false | The minimum supported screen is 1024 × 600 (epic 5 context), and no layout below it is supported. | reject |
| 16 | blind | The risks and events tables have no accessible name | low | Screen readers announce unnamed tables, which users meet on every debrief. The fix is direct `aria-labelledby`. | patch |
| 17 | blind | `COUNT_WORD` gives «undefined» for a fifth goal | false | `GoalId` is a closed union of four. A fifth goal cannot occur. | reject |
| 18 | blind | `heading` is exported but unused | low | The spec's Code Map says to export both helpers. The harm is negligible. | reject |
| 19 | blind | `TRUST.note` restates R27 and may go stale | false | The open R27 point is about the fallback when a choice disappears, not about what «riktig» means. The note follows FR-28, which is settled. | reject |

## Design Notes

Goal names and «Neste gang» advice (mockup `:246`, in §4.10 order):
- `time`: **Tid koster penger.** «En uke forsinkelse koster 0,3 MNOK i rigg og drift. Sammenlign det med prisen for å hente den inn.»
- `resources`: **Ressurser har grenser.** «Innleie gir mindre per person. Prøv overtid først, innenfor lovens grenser.»
- `risk`: **Risiko kan styres.** «Se på forventet kostnad når du velger tiltak, og sett av nok reserve.»
- `ai`: **AI-råd bør veies.** «Bruk Rådgiver mer bevisst: følg rådet når begrunnelsen holder, og overstyr når den ikke gjør det.»

Read 0,3 MNOK from S14 (params), not as a literal. Conclusion, for example: «Du endte Litt over på kostnad og På mål på tid. Du bommet på to læringsmål: tid koster penger og risiko kan styres. Reserven tok slutt før bygget var ferdig.», followed by one «Neste gang: …» line per missed goal.

## Verification

**Commands** (in `FraTomtTilTak/app`):
- `npm test` -- all pass (Biome's lint tests may skip locally because of Smart App Control; CI runs them).
- `npm run build && npm run check:bundle` -- succeeds.
- `npm run e2e` -- stage 2/3 specs pass.

**Manual checks:** play to stage 3 and read the four sections. Check that the rail links reach them.
