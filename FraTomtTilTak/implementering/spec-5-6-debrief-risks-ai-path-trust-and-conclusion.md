---
title: 'Story 5.6: Debrief: risks, AI path, trust and conclusion'
type: 'feature'
created: '2026-12-09'
status: 'ready-for-dev'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'dfb5e20461fa5a6eea2d697f1478e3d015607798'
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
- [ ] `engine/debrief/types.ts`, `engine/derive.ts`, `engine/derive.debrief.test.ts` -- extend `DebriefView` by composing existing functions; test example (d): AI week 67 / 173.690, trust 9/1/7/6.
- [ ] `content/debriefClose.ts`, `content/debrief.ts` -- text and section keys.
- [ ] `ui/surfaces/debrief.ts`, `ui/surfaces/debriefClose.ts` + `debriefClose.test.ts` -- the four sections; unit-test every row of the matrix.
- [ ] `ui/app.ts`, `styles.css` -- wire in and style.
- [ ] `ui/surfaces/debrief.fixture.ts`, `debrief.test.ts`, `ui/app.run.test.ts`, `ui/app.flow.test.ts`, `e2e/stage2.spec.ts` -- update the pinned section lists to eight sections.
- [ ] `FraTomtTilTak/implementering/sprint-status.yaml` -- 5-6 `done` in the merging PR (B6).

**Acceptance Criteria:**
- Given a finished run, when stage 3 opens, then the rail and the page show eight sections in order, the last four being *Risikoer*, *Din vei mot AI-veien*, *AI-tillit* and *Konklusjon*, followed by the log download.
- Given the conclusion, when the student reads it, then the main text is 2–3 sentences and names exactly the goals `goals()` marks as missed.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Design Notes

Goal names and «Neste gang» advice (mockup `:246`, in §4.10 order):
- `time`: **Tid koster penger.** «En uke forsinkelse koster 0,3 MNOK i rigg og drift. Sammenlign det med prisen for å hente den inn.»
- `resources`: **Ressurser har grenser.** «Innleie gir mindre per person. Prøv overtid først, innenfor lovens grenser.»
- `risk`: **Risiko kan styres.** «Se på forventet kostnad når du velger tiltak, og sett av nok reserve.»
- `ai`: **KI-råd bør veies.** «Bruk Rådgiver mer bevisst: følg rådet når begrunnelsen holder, og overstyr når den ikke gjør det.»

Read 0,3 MNOK from S14 (params), not as a literal. Conclusion, for example: «Du endte Litt over på kostnad og På mål på tid. Du bommet på to læringsmål: tid koster penger og risiko kan styres. Reserven tok slutt før bygget var ferdig.», followed by one «Neste gang: …» line per missed goal.

## Verification

**Commands** (in `FraTomtTilTak/app`):
- `npm test` -- all pass (Biome's lint tests may skip locally because of Smart App Control; CI runs them).
- `npm run build && npm run check:bundle` -- succeeds.
- `npm run e2e` -- stage 2/3 specs pass.

**Manual checks:** play to stage 3 and read the four sections. Check that the rail links reach them.
