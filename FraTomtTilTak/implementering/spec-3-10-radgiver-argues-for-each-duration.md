---
title: 'Story 3.10: Rådgiver argues for each duration'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: '95f61079c468e448c1b1350e1fd46f93a0edd9c3'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** In Tidsplan, Rådgiver gives only a number per part ("Grunnlag: referansevarighetene … i simuleringsreglene"), so the student learns nothing about how a schedule is estimated (Oskar, 2026-12-07).

**Approach:** Give each duration a short reason from the sources the rules already name, and say plainly when a figure is an estimate: design and permit 12 weeks = the statutory processing time for a building permit (pbl § 21-7, S20); frame = floors × weeks per floor for the system (S23: steel 1.0–1.3, CLT about 1.0 with Valle Wood slower than planned, cast-in-place 2.0, precast in between); groundworks, envelope, interior and handover = shares of a 52-week reference period (S21–S22) from one project, Elvebredden in Kongsvinger. The prepared answer compares the total with listed projects (Statens hus 11 months, Youngs gate about 21 months planned). Story 3.10 in `epics.md`.

## Boundaries & Constraints

**Always:** figures only from params, engine results or `references.ts`; name only listed projects; "anslag" wherever the rules mark a figure [ESTIMATE]; each message still ends in "Grunnlag: …"; Norwegian, *du*, no rule ids.

**Never:** no new figures, rules or projects; no change to the durations themselves, the R9 warning or the layout.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Forslag on Tidsplan | 7 floors steel | the six weeks, then three reasons: permit (12 weeks, pbl § 21-7), frame (7 × 1,2 = 8 weeks, steel 1,0–1,3 per floor, anslag), the four shares (of 52 weeks, Elvebredden, anslag) | N/A |
| Each system | cast, precast, steel, CLT | the frame reason names that system's rate and source; CLT mentions Valle Wood | N/A |
| Taken suggestion | "Bruk forslaget" on a row | the row note gives the weeks and a short reason for that part | N/A |
| Prepared answer | "Hvor kommer referansevarighetene fra?" | a reason per part and the total compared with Statens hus and Youngs gate | no key, no network |
| Live answer | free text about durations, with a key | the facts include the reasons and the reference projects; the figure check still passes or falls back | 3.9's fallback |

</frozen-after-approval>

## Code Map

- `app/src/engine/concept.ts:111` `referenceDurations` -- S20 permit, S22 shares of S21, S23 × floors; reuse, do not change.
- `app/src/engine/data/params.ts:78-83` S20–S23 values; `app/src/engine/data/references.ts` the listed projects (name, place, areaM2, floors, system, durationMonths, durationKind).
- `app/src/content/adviser.ts:205` `scheduleText(records)` -- the Forslag; `BASIS.schedule` :90.
- `app/src/content/schedule.ts:63` `USE_SUGGESTION.basis(weeks)` -- the row note; caller `app/src/ui/surfaces/schedule.ts:68` `basisNote(state, part)`.
- `app/src/content/prepared.ts:112` `tidsplan-referanse` -- render from facts with `factValue`; tests require every figure from facts.
- `app/src/ai/facts.ts:101` `tidsplan(state)` -- facts sent to the model and used by prepared answers; limits 100 facts, 200 characters each (`api/_lib/contract.js`).
- Research behind the wording: `planlegging/research/research-referanseprosjekter-2026-10-31/research.md` (V1, V8–V10, [14] Oslo kommune pbl § 21-7).

## Tasks & Acceptance

**Execution:**
- [x] `app/src/content/durations.ts` (new) + test -- `durationReason(part, concept)` and a short form for the row note, built from params; the frame text per system; "anslag" where the rules say estimate.
- [x] `app/src/content/adviser.ts` + test -- `scheduleText` adds the three reasons (permit, frame, the four shares together).
- [x] `app/src/content/schedule.ts`, `app/src/ui/surfaces/schedule.ts` + tests -- the row note with the part's short reason.
- [x] `app/src/ai/facts.ts` + test -- Tidsplan facts: permit statute, weeks per floor and range for the system, the shares, the 52-week period, the reference total in weeks and months, and Statens hus and Youngs gate.
- [x] `app/src/content/prepared.ts` + test -- `tidsplan-referanse` renders the reasons and the comparison from facts.
- [x] `app/docs/manual-test-plan.md` -- rows for the Forslag, a row note, the prepared answer and a live question.

**Acceptance Criteria:**
- Given `npm test`, `tsc`, `npm run lint`, `npm run build` and `npm run e2e`, then all pass, and the existing prepared-answer and guard tests still pass.

## Implementation Notes

- Implemented in the session (no subagents) in worktree `../G115-3-10`, branch `feat/3-10-duration-reasons` from `main` (`95f6107`).
- `content/durations.ts`: `durationReasons(floors, system, weeks)` gives four sentences (permit, frame, shares, sharesSource; the shares sentence is split so each fits one 200-character fact), `shortReason(part, system)` for the row note, `projectLine(id)` for a listed project, `monthsOf(weeks)`. Figures come from params (S20, S21, S22, S23) and `references.ts`; the wording of the sources from research V8 ([14] Oslo kommune, pbl § 21-7), V9, V10 and the Valle Wood note.
- `engine/adviser/suggest.ts`: the R12 frame record also carries `floors` and `system`, so the Forslag can say floors × weeks per floor; the R12 test is updated.
- `content/adviser.ts` `scheduleText`: the six weeks, then the four reason sentences. `content/schedule.ts` `USE_SUGGESTION.basis(weeks, reason)` and `ui/surfaces/schedule.ts` `basisNote` add the part's short reason.
- `ai/facts.ts` Tidsplan: `reason.*`, `referenceConstruction`, `referenceMonths`, `project.statensHus`, `project.youngsGate`; the guard allows "§ 21-7" and the project figures because they are in the facts. `content/prepared.ts` `tidsplan-referanse` renders all of them through `factValue` (no digit in the template).
- Verified: `npm test` 1173 passed and 13 todo; `tsc`, `lint`, `build`, `check:bundle` clean; `npm run e2e` 8 passed with one smoke test over its time while the machine was busy; that test passed alone (16 s).

## Spec Change Log

## Review Triage Log

Review in the session through the three lenses (blind, edge case, verification gap), no subagents.

| # | Lens | Finding | Verdict | Route / evidence |
|---|------|---------|---------|------------------|
| 1 | Verification gap | Nothing checked that the prepared answer contains the reasons and the projects, or that it passes the figure check | medium | patched: `ai/facts.test.ts` "Tidsplan reasons", every system |
| 2 | Edge | A reason longer than 200 characters would make the server reject the whole request (`factChars`) | medium | patched before review: the shares sentence is split; `durations.test.ts` checks every reason for floors 3–8 × four systems, and the facts test every Tidsplan fact |
| 3 | Edge | "1 880 m²" uses a no-break space from `formatInt`; a test with a plain space failed | low | patched: the test uses `formatInt` |
| 4 | Blind | The Forslag is now about 700 characters, long for the adviser window | low | rejected: the story asks for the reason with each number; the three reasons are short and in a fixed order |
| 5 | Blind | "forskales og støpes etasje for etasje" and "monteres raskt" are general statements, not from a numbered source | low | rejected: they carry no figure and every rate still says "anslag"; the figures come from params |
| 6 | Edge | A taken suggestion's note after a change of system | false | `suggestionBasis` already returns null when the concept changed since it was taken (story 3.4), so no stale reason shows |
| 7 | Verification gap | `referencePeriod` strips ",0" by text | low | rejected: S21 is a whole number of weeks (520 tenths); `durations.test.ts` pins "52 uker" |

## Verification

**Commands:**
- `npm test`, `npx tsc --noEmit -p .`, `npm run lint`, `npm run build && npm run check:bundle`, `npm run e2e` -- all pass

**Manual checks:**
- `?ramme`, Tidsplan with steel and with CLT: read the Forslag, take one suggestion, ask "Hvor kommer referansevarighetene fra?".
