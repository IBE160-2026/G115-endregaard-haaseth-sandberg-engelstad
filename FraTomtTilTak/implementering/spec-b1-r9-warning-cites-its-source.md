---
title: 'B1: the R9 schedule warning cites its source'
type: 'feature'
created: '2026-12-11'
status: 'done'
route: 'dispatch'
baseline_commit: '19e9ae0d91b33db1193d21f19ab9ea068d4cd1dc'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The R9 warning says only "referansen er N uker". It does not say what the reference rests on, so two story 3.2 ACs are unmet: steel or CLT cites a project with its figure and source year, and cast-in-place gives a generic reference with its source. Epic 3 retro F1/B1 (`deferred-work.md`, "Citations for the R9 schedule warning").

**Approach:** Oskar's decision of 2026-12-11 is option A, the same sources as story 3.10 (`content/durations.ts`). Each R9 record carries a source id. The adviser's Varsel, the Tidsplan InfoBar and the debrief's Plan mot faktisk say the source in Norwegian.

| Part | System | Source |
|---|---|---|
| permit | all | Oslo kommune's statutory 12 weeks, pbl § 21-7 (generic) |
| ground, envelope, interior, handover | all | Elvebredden phase shares (reported, Byggeindustrien 2025), an estimate from one project |
| frame | steel, precast | Elvebredden: about 3 weeks per ~1,400 m² floor (reported, Byggeindustrien 2025), with the game's floor size beside it (research §D.3) |
| frame | clt | Valle Wood: 2.5 weeks per ~960 m² floor planned, and it took longer (TU 2018) |
| frame | cast | generic: cast-in-place frames take about twice as long as timber (TU, 2015; Moholt 50\|50) |

## Boundaries & Constraints

**Always:** Records stay ids, whole numbers and flags (AD-10). The source is a string id in `values.source`. Figures are read from `references.ts`, never typed into text. Text follows research §D: name, figure, kind (rapportert/planlagt/anslag), source and year. Norwegian, "du", no exclamation marks.

**Never:** No new project in `references` (its test pins it to the addendum §2 table). No change to when R9 fires, to the reference values or to the other warnings. Do not edit `02. Arkiv/`.

## I/O & Edge-Case Matrix

| Scenario | Input | Expected |
|---|---|---|
| Steel frame | 7 floors steel, frame 5 (ref 8) | `source: 'elvebredden'`; Varsel names Elvebredden, 3 uker per etasje på om lag 1 400 m², rapportert, Byggeindustrien 2025, and the student's floor of 329 m² |
| CLT frame | clt, frame far off | `source: 'valle-wood'`; text says 2,5 uker planlagt per ~960 m², took longer, TU 2018 |
| Cast frame | cast, frame far off | `source: 'tu-2015'`; generic text with "TU, 2015", no project name |
| Precast frame | precast | `source: 'elvebredden'`, same as steel |
| Share part | any system, ground 10 (ref 13) | `source: 'elvebredden'`; text says the share is an estimate from Elvebredden (Byggeindustrien 2025) |
| Permit | permit far off | `source: 'pbl-21-7'`; text names plan- og bygningsloven § 21-7 |

</frozen-after-approval>

## Code Map

- `app/src/engine/data/references.ts` -- `references` (6 projects, test-pinned). Add `frame?: { weeksPerFloor (tenths), floorAreaM2, kind, source, year }` to Elvebredden (30, 1 400, reported, Byggeindustrien, 2025) and Valle Wood (25, 960, planned, TU, 2018), replacing `frameWeeksPerFloor`. Add `genericSources` (`tu-2015`, `pbl-21-7`) and `scheduleSource(part, system)` that returns the id.
- `app/src/engine/adviser/warn.ts:24-31` -- R9 adds `source`. Update the header comment at line 3.
- `app/src/engine/debrief/planActual.ts:31-40,89-95` -- the estimate `PastWarning` gets `source`, from `scheduleSource(part, plan.concept.system)`.
- `app/src/content/durations.ts` -- holds the 3.10 reasons and `project()`. Add `scheduleSourceText(source, concept)` (full sentence) and `scheduleSourceShort(source)` (e.g. "Elvebredden, Byggeindustrien 2025"). `footprint(concept)` in `engine/concept.ts:56` gives the floor size.
- `app/src/content/adviser.ts:263-268` -- R9 `varselText` appends the full sentence.
- `app/src/content/schedule.ts:121-129` -- InfoBar text appends the short source.
- `app/src/content/debriefPlan.ts:32-36` -- the estimate line appends the short source.
- Tests with literal R9 records or texts: `engine/adviser/warn.test.ts`, `engine/debrief/planActual.test.ts`, `engine/data/references.test.ts`, `content/adviser.test.ts`, `content/schedule.test.ts`, `content/debriefPlan.test.ts`, plus any `toEqual` on R9 values found by `vitest`.

## Tasks & Acceptance

**Execution:**
- [x] `references.ts` + test -- frame figures, generic sources, `scheduleSource` for all 6 parts × 4 systems.
- [x] `warn.ts`, `planActual.ts` + tests -- carry `source`.
- [x] `content/durations.ts`, `adviser.ts`, `schedule.ts`, `debriefPlan.ts` + tests -- the wording in the matrix.
- [x] `../planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/addendum.md` §2 -- one sentence under the table naming the generic sources (TU 2015 Moholt 50|50, tu.no 2015-11-02; Oslo kommune, pbl § 21-7).
- [x] `implementering/deferred-work.md` -- set the R9-citation entry to resolved. `sprint-status.yaml` -- `epic-3-retro-item-10-b1-…` to `done`. `G115_Dilemmas.md` -- the prompt and Oskar's reply word for word: «A: som story 3.10 (anbefalt)».

**Acceptance Criteria:**
- Given steel or CLT, when an R9 warning fires, then the Varsel cites a project from `references.ts` with its figure and source year.
- Given cast-in-place, when R9 fires, then the reference is generic and states TU 2015.
- Given a plan approved with an R9 warning, when the debrief shows Plan mot faktisk, then the line names the source.

## Implementation Notes

- `scheduleSourceText(source, part, concept)` takes the part too: `elvebredden` is the source both for the frame (steel, precast) and for the share parts, and the two read differently.
- `varselText(r, concept)`: the Varsel needs the floor size, so the `varsel` message in `ui/store.ts` keeps the concept it was raised on (set in `app.ts` `postOpenedWarnings`), as `svar` keeps its facts.
- The short source uses the frame figure's own publisher where there is one (Valle Wood: TU 2018, not NCC 2019).
- `deferred-work.md`: the story 1.9 entry on Elvebredden's floor size is set resolved too, since `frame.floorAreaM2` now holds it.
- There is no `content/debriefPlan.test.ts`; `pastWarningText` is tested in `engine/debrief/planActual.test.ts`.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Evidence | Route |
|---|---|---|---|---|---|
| 1 | blind | Frame sentence ("3 uker per etasje") reads as contradicting "referansen er 8 uker"; game rate never said | medium | `scheduleSourceText` frame branch gives only the project figure and the floor sizes | patch |
| 2 | blind | Game's frame figure (S23, estimate) not called "anslag" | medium | same branch; only the project's kind is shown | patch (with 1) |
| 3 | blind | Precast cites Elvebredden without saying it is steel + hollow-core | low | text has no system; one-word correction | patch (with 1) |
| 4 | blind, edge | Share-part sentence has no figure (share, period) | medium | spec Always: name, figure, kind, source, year | patch |
| 5 | blind | 3.10 Forslag frame reasons name other sources than the Varsel | medium | `frameSource()` still says "bransjetall"/"referanseprosjekter" | patch |
| 6 | blind, edge, verif. | Legg frem `warningText` and AI `openWarning` facts word R9 without a source | medium | `present.ts:51`; feeds `ai/facts.ts` | patch |
| 7 | verif. | No test proves a Varsel keeps the concept it was raised on | medium | app tests compare against the live concept only | patch |
| 8 | blind | Citation format "(TU, 2015)" differs from "Publisher Year" | low | direct correction | patch |
| 9 | blind | deferred-work resolved entries keep stale target/evidence | low | "none does today"; "citation field in record.ts" | patch |
| 10 | edge | Open R9 key keeps the old Varsel after a system change | false | by design: a Varsel is history; its record (estimate, reference) is frozen too, and the concept now matches it | reject |
| 11 | blind, edge | Record without `values.source` crashes render | false | `warn()` always sets it; no reachable path builds an R9 record without it | reject |
| 12 | edge | Source/part mismatch gives unrelated text | false | ids come only from `scheduleSource(part, system)` | reject |
| 13 | edge | Import cycle `schedule.ts` ↔ `durations.ts` | low | works today (no load-time use); fix is a module move | reject |
| 14 | blind | Store a floor-area number in the record instead of the concept | low | design alternative, no named harm | reject |
| 15 | blind | Tracking says done while spec in review | false | the PR that merges B1 sets it done (retro B6) | reject |
| 16 | edge | AC1/AC2 read literally: share/permit parts and cast non-frame parts | false | ACs concern the frame figure per system; frozen table sets the other parts | reject |
| 17 | blind | Debrief DOM not tested for the source | low | `pastWarningText` is tested and the DOM renders it | reject |

## Verification

**Commands:**
- `npm test` (in `FraTomtTilTak/app`) -- all pass
- `npm run lint` and `npx tsc --noEmit` -- clean
