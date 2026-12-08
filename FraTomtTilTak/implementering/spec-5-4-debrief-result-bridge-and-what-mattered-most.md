---
title: 'Story 5.4: Debrief: result, bridge and what mattered most'
type: 'feature'
created: '2026-12-07'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'a120039ed29c74f2dfe906ccaa97294f09374e2e'
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Stage 3 has no screen. The student never sees the result, the budget bridge or the decisions that weighed most, and that is where the product's thesis lands. The engine behind it (stories 5.1, 5.3, Epic 4) is not built yet.

**Approach:** Define the debrief's data shape as engine types (`engine/debrief/types.ts`) and build the page's first three sections (*Resultat*, *Budsjettbroen*, *Det som betydde mest*) as pure HTML functions over that shape. Feed it a fixture copied from worked examples (d) and (k) in `simulation-rules.md` until 5.1 and 5.3 produce the real data.

## Boundaries & Constraints

**Always:**
- Figures come from `simulation-rules.md` (d) and (k), not epics.md story 5.1: causes −7.646 / +4.800 / +5.646 / +0.554, target 171.000, final 174.354, week 69 vs 67, reserve 3.000 of 3.000 used; ranked impacts as in (k) table, rows 4–10 small.
- Money in whole NOK in the types; bands from `costBand`/`weekBand` (`engine/targets.ts`), never recomputed in UI.
- Only *På mål*, *Litt over*, *Klart over* (`BAND_NAME`) as result wording; no pass/fail, praise or exclamation marks.
- Waterfall: target → four causes in FR-24 order → final; increases `--bad`, decreases `--good`, totals `--ink-secondary`; each bar labelled in MNOK; reserve as a text line below, not a bar. Status never colour-only (signed values in labels).
- "Vis som tabell" as native `<details>` like `ui/gantt.ts:132`, same figures; chart SVG has `role="img"` and an aria-label.
- Top bar on the debrief shows final cost and week, each with its band badge.
- All strings in `src/content/debrief.ts` (AD-16); formatting only via `content/format.ts`.
- **Decision (2026-12-07):** the page opens with the URL switch `?ramme&debrief`, showing the fixture, locally and on Vercel. Remove the switch when stage 2 hands over real data.
- **Decision (2026-12-07):** *Det som betydde mest* shows only the top three rows; no "Vis alle" list.
- **Decision (2026-12-07):** non-estimate rows read "Med {alternative} i stedet: {MNOK} og {weeks} {mindre|mer}", e.g. "Med Redusere i stedet: 1,0 MNOK og 2 uker mindre". Stage 1 rows compare with the reference choice, stage 2 rows with Rådgiver's choice.

**Never:**
- No bridge or impact calculation, no replay, no change to `Playthrough`, `reduce` or `derive` (5.1, 5.3, Epic 4).
- No sections 4–9 (5.5–5.7).
- Nothing imported from `02. Arkiv/`; no files outside the architecture layers (no `src/fixtures/`).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Example (d) result | fixture | *Resultat*: "174,4 MNOK" *Litt over*, "uke 69" *Litt over*; top bar the same | N/A |
| Bridge (d) | fixture | bars in order −7,6 / +4,8 / +5,6 / +0,6 MNOK, start 171,0, end 174,4; reserve line "3,0 av 3,0 MNOK brukt" | N/A |
| Table toggle | "Vis som tabell" opened | table rows equal the bar labels, plus sum +3,4 | N/A |
| Impact (k) | fixture | top three: grunnarbeid estimate "Planen skjulte 6 uker og 1,8 MNOK", teknisk/innredning "…5 uker og 1,5 MNOK", E5 response with its cost and weeks | N/A |
| Small row in top three | fixture variant with a small row at rank 3 | that row reads "liten betydning" instead of figures | N/A |
| On target | variant final ≤ target | *På mål*; decreases render green | N/A |

</frozen-after-approval>

## Code Map

- `src/engine/targets.ts:63-79` -- `Band`, `costBand`, `weekBand`, `targets()`. Reuse.
- `src/engine/playthrough.ts:23` -- `Stage` already has `'debrief'`; nothing reads it. Do not change.
- `src/engine/concept.ts` `Part`; `src/engine/risks.ts` risk ids and `Response`. Use in impact row types.
- `src/content/frame.ts:9,59` -- `STAGE_LABEL`, `BAND_NAME`. Add a stage 3 label if the frame needs one.
- `src/content/schedule.ts` `PART_NAME`, `GANTT.showTable`; `src/content/risk.ts` `RISK_NAME`, `RESPONSE_NAME`.
- `src/content/format.ts` -- `formatNokAsMnok` (1 dec.), `formatDelta`, `formatWeek`, `formatWeeks`.
- `src/ui/surfaces/present.ts:24` `badge()`, `concept.ts:96` `BAND_CLASS` -- reuse the badge pattern (move to a shared spot if two surfaces need it).
- `src/ui/frame.ts:59-90` -- `frameView`, `keyFiguresHtml`; cards have no badge today.
- `src/ui/gantt.ts:106,132` -- SVG aria and `<details>` table pattern.
- `src/ui/app.ts:108-111,157,209,374` -- `?ramme` switch, `mountApp`, `surface()`, `render()`.
- `src/styles.css:7-80` tokens (`--good`, `--bad`, `--ink-secondary`), `.badge*` :706, :907.
- Tests: `src/ui/text.test.ts` (no literal words in ui), `src/architecture.test.ts:29` (layers), `src/engine/purity.test.ts`, DOM pattern in `src/ui/app.test.ts` (`// @vitest-environment jsdom`, `setUrl`, `newRoot`, `q`).
- `src/engine/worked-examples.test.ts:335-390,563-611` -- (d) and (k) figures to copy.

## Tasks & Acceptance

**Execution:**
- [x] `src/engine/debrief/types.ts` -- `DebriefView` types: final/targets/bands, `Bridge` (four `{cause, nok}` in fixed order, reserve `{budget, used}`), `ImpactRow` (decision ref by code, `nok`, `weeks`, `small`, estimate vs result) -- the contract 5.1/5.3 will fill.
- [x] `src/ui/surfaces/debrief.fixture.ts` -- examples (d)+(k) as a `DebriefView`, comment naming the source lines.
- [x] `src/content/debrief.ts` -- section titles, bar and table labels, reserve line, impact wordings, "liten betydning".
- [x] `src/ui/surfaces/debrief.ts` -- `debriefHtml(view)`: three sections with the waterfall SVG, `<details>` table, top-three list.
- [x] `src/ui/frame.ts` + `src/ui/app.ts` -- debrief top bar with band badges; route `?ramme&debrief`.
- [x] `src/styles.css` -- debrief section and waterfall styles with existing tokens.
- [x] `src/ui/surfaces/debrief.test.ts` + `src/content/debrief.test.ts` -- one test per I/O row; fixture causes sum to final − target.
- [x] `implementering/sprint-status.yaml` -- 5-4 per sync; epic-5 `in-progress`.

**Acceptance Criteria:**
- Given `npm test`, `npm run build`, `npm run lint` in `FraTomtTilTak/app`, then all pass, including the text, architecture and purity tests.
- Given the debrief page, when read with a screen reader, then each section has a heading, the chart has a text alternative, and the table is reachable by keyboard.

## Design Notes

The fixture lives in the view layer because only the preview uses it; when 5.1 and 5.3 land, `derive` returns a `DebriefView` and the fixture stays as test data. Bars: an inline SVG like the Gantt, so the same rows drive chart and table.

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test && npm run build && npm run lint` -- expected: all pass.

**Manual checks:**
- Open the debrief in the browser with `?ramme&debrief` and compare figures with example (d).

## Implementation Notes

- `formatNokAsMnokNumber` (no unit, for "3,0 av 3,0 MNOK") and `formatNokDeltaAsMnok` (signed 1-decimal MNOK) added to `content/format.ts`; `formatNokAsMnok` now builds on the first.
- `bandBadge` moved next to `BAND_CLASS` in `ui/surfaces/concept.ts`; Legg frem, the debrief and its top bar share it.
- Event ids and option codes (`EventId`, `EventOption`) live in `engine/debrief/types.ts` until Epic 4 defines its own; the option names in `content/debrief.ts` (`EVENT_ALTERNATIVE`) are provisional and should follow the event card's wording when 4.3/4.4 land.
- Response alternatives use the infinitive ("Redusere") per the decision example, not `RESPONSE_NAME` ("Reduser").
- Wording beyond the decision: when cost and weeks move in opposite directions each gets its own word ("0,4 MNOK mindre og 2 uker mer"); a zero week or cost change reads "samme ferdigstillelse" / "samme kostnad".
- Waterfall axis is truncated (it sits 60 % of the figures' span below the lowest running total) so the four causes are readable; every bar carries its value label.
- A cause that rounds to 0,0 MNOK is a neutral `wf-zero` bar (`--track`); a cost that rounds to 0,0 is left out of the impact wording ("Planen skjulte 4 uker", "…, samme kostnad"). The bridge intro says the Mål and Resultat bars do not start at zero.
- The debrief frame has no adviser zone or skip link yet; the rail links to the three sections.

## Spec Change Log

## Review Triage Log

| # | Source | Finding | Verdict | Evidence | Route |
|---|---|---|---|---|---|
| 1 | verification-gap | Waterfall running totals (`from`/`to`) and bar geometry untested | medium | Pre-verified: no test reads `from`/`to`/`y`; dropping `running += nok` passes every test | patch |
| 2 | verification-gap | Empty state of *Det som betydde mest* never rendered | low | Pre-verified: `IMPACT.empty` only appears in the voice test | patch |
| 3 | verification-gap, blind, edge | A 0 cause is drawn green ("down"); a cause rounding to 0,0 gets red/green under an unsigned "0,0 MNOK" | medium | `kind: nok > 0 ? 'up' : 'down'` (`debrief.ts` bridgeBars); cause 4 is exactly 0 whenever the student matches the AI path, so likely in real play | patch |
| 4 | blind, edge, verification-gap | Cost that is or rounds to 0,0 is printed: permit estimate rows ("skjulte 4 uker og 0,0 MNOK"), result rows ("0,0 MNOK mindre og 4 uker mer") | medium | Permit estimate cost is 0 by R30; a ≥3-week permit row is not small (S43), so `estimateWording` reaches it; `resultWording` checks `nok === 0`, not the rounded value | patch |
| 5 | blind | Truncated waterfall axis not marked; total bars exaggerate 171 vs 174 | low | Axis at `min − 0.6 × span` (`bridgeSvgHtml`); every reader meets it; fix is one sentence of content | patch |
| 6 | blind | Voice test covers only part of the debrief text | low | `content/debrief.test.ts` omits `RESULT`, `DEBRIEF_SECTIONS`, `DEBRIEF_FIGURES`, `BRIDGE_LABEL` and generated wordings; trivial to widen | patch |
| 7 | blind | Fixture `small` flags not tied to S43; tie-break rule missing from `ImpactRow` docs | low | Flags are hand-written booleans; types doc says only "largest absolute cost impact first" | patch |
| 8 | blind | `types.ts` says "types only" but exports unused `BRIDGE_CAUSES` | low | No reference to `BRIDGE_CAUSES` in the diff; deletion is direct | patch |
| 9 | blind | Fixture comment cites source line numbers that go stale | low | Comment cites "lines 649–719", "846–866"; example names already identify the source | patch |
| 10 | blind | Small negative change may print "−0,0 MNOK" | false | `roundDiv` returns `0` (not `−0`) when the result is 0 (`engine/units.ts:27`) | reject |
| 11 | blind | `IMPACT.intro` says "De tre" even with 1–2 rows | low | Real data always carries six estimate rows; reaching 1–2 rows is unlikely and the fix adds branching | reject |
| 12 | blind | "Med Alternativet i stedet" is uninformative | low | Only rank 8 in the fixture; top three never shows it now; real names come from Epic 4 (noted in Implementation Notes) | reject |
| 13 | blind | Debrief frame lacks adviser zone/skip link; log button disabled | low | Preview route only; stage 1 frame has the same `aria-disabled` log button (`ui/frame.ts:170`); the adviser has no debrief messages yet, so a zone is a later story's work | reject |
| 14 | blind, edge | Spec says `in-review` while sprint-status says `in-progress` | false | Step 5 syncs sprint status to review when the build is presented | reject |
| 15 | blind | Code Map paths stale; second signed-delta formatter | low | Fixing the Code Map edits the spec; `formatDelta` has 2 decimals and no unit, so it does not fit | reject |
| 16 | blind, edge | Table sum computed in UI; rounded cause labels may not add up to rounded sum | false | The sum row is the exact sum, rounded once; the 5.1 test owns causes = final − target; a 0,1 rounding gap is normal for rounded tables | reject |
| 17 | blind | Keyboard test only calls `focus()` | low | `summary` is natively focusable; jsdom cannot test tab order | reject |
| 18 | edge | Result row with `nok === 0 && weeks === 0` but not small | false | Both 0 is under S43 on both axes, so such a row is always small | reject |
