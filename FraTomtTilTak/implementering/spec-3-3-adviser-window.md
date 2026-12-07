---
title: 'Story 3.3, part 1: Adviser window with greeting, suggestions, assessment and current warnings'
type: 'feature'
created: '2026-12-06'
status: 'done'
baseline_commit: '41d4c0f7f16cbee153d080aa4e930a51e434e414'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-3-context.md'
  - '{project-root}/FraTomtTilTak/planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/EXPERIENCE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The frame reserves an adviser zone (`<aside data-region="adviser">`) that is empty, and `suggest()` (story 3.1) is shown nowhere. The student gets no greeting, no *Forslag*, no *Varsel* in the window and no *Vurdering*.

**Approach:** Fill the adviser zone with a message list held in `UiState`: the greeting at the site office, one *Forslag* on entering a stage 1 step, a *Varsel* when one of today's warnings first appears, and a *Vurdering* at Legg frem, each worded in `src/content` from engine data and ending "Grunnlag: …".

## Decisions (Hedda, 2026-12-06)

- **Split.** This is part 1. Part 2 makes `warn()` the one source for the top-bar count, yellow InfoBars, the approval dialog and the log, so R9 and FR-36 warnings are shown, counted and logged (in `deferred-work.md`). Until then the AC "a non-blocking warning: yellow InfoBar, count rises, logged once" and "the dialog lists every open warning" stay with part 2.
- **Vurdering, option A:** at Legg frem entry, the plan's cost and week bands and the number of open warnings, pointing to the approval dialog, e.g. "Planen er *På mål* på budsjett og *Litt over* på ferdigstillelse. Du har 2 åpne varsler; de står i godkjenningen. Grunnlag: målene og båndene i simuleringsreglene." With no open warnings it says so.

## Boundaries & Constraints

**Always:**
- **Window:** open bottom-right on every surface after the start screen; no close or minimise control; covers no figure or button. Header "Rådgiver". History persists across steps and scrolls to the newest. Messages are appended (the list is never re-rendered) in an `aria-live="polite"` log; focus never moves into the window.
- **Greeting** once, when the site office opens: "Hei, jeg er Rådgiver. Jeg foreslår, advarer og svarer – men du bestemmer."
- **Forslag:** one per entry into Konsept, Tidsplan and Risiko og reserve, from `suggest(state, step)`; slider ticks and field edits add none; re-entering a step posts it again.
- **Varsel, part 1 scope:** only for the warnings the frame already counts (`derive().warnings`: zoning R4 and missed targets FR-13), using the matching `warn()` record for its figures. Posted when the warning opens (was not open on the previous render), again only after it closed and reopened.
- **Vurdering:** per the Decision; its count equals the top-bar count.
- All text in `src/content` (the `ui/text.test.ts` scan holds); Norwegian, first person, calm, no exclamation marks; results only as *På mål* / *Litt over* / *Klart over*; no rule id visible — "Grunnlag" names the source in words.

**Never:**
- No change to the top-bar count, InfoBars, approval dialog or decision log (part 2); no R9 or FR-36 *Varsel* (part 2).
- No chips, free text, model calls, "Bruk forslaget" or citations (stories 3.4–3.6, 3.9, 3.2 follow-up).
- No re-render of `.app-frame`, `view3d` or mounted inputs; no engine or planning-document change.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Start screen | before "Start" | no adviser window | N/A |
| Site office | meeting opens | greeting only | N/A |
| Enter Konsept | from meeting | one Forslag (7 floors: both work, about 1 MNOK), ends "Grunnlag: …" | N/A |
| Slider | 3 → 7 → 3 floors | no new message | N/A |
| 8 floors | slider to 8, then 8 → 7 → 8 | one Varsel naming 28 m, then a second after it reopened | N/A |
| Re-enter step | back to Tidsplan | Forslag posted again; no warning re-posted | N/A |
| Legg frem | complete plan | one Vurdering with both bands and the open-warning count | N/A |
| New message | any | announced politely; `document.activeElement` unchanged | N/A |

</frozen-after-approval>

## Code Map

- `ui/frame.ts:142` `frameHtml` -- empty `aside.adviser-zone#radgiver[data-region=adviser]`; skip link :122. Render the window shell (header + empty `role="log"` list) once, then append messages.
- `ui/store.ts:8-18` -- `UiState { step, meetingLine, seenLines }`; add `messages` (kind + record data, no text) and the open warning codes seen on the last render. UiState never feeds a calculation.
- `ui/app.ts` -- `render` :325 (new step detected at :337: post Forslag/Vurdering there; diff `derive().warnings` there for Varsel), `runPlaythrough` :157 / `endMeeting` :393 (greeting), `onInput` :617 (slider), `openDialog` :502 (frame `inert` — fine).
- New `ui/adviserWindow.ts` -- pure HTML for one message; append-only writer, like the meeting lines (app.ts:353-365).
- `engine/adviser/suggest.ts` `suggest(state, step)`; `engine/adviser/warn.ts` `warn(state)` (figures for R4/FR-13 records); `engine/derive.ts` `warnings`, `bands`, `plan`.
- `content/adviser.ts` -- today only free-text fallbacks; add header, greeting, kind labels and wording. Reuse `formatInt`, `formatNokAsMnok`, `formatWeek` (`content/format.ts`), `SYSTEM_LABEL`, `MILESTONE_NAME`, the risk and response labels used by the risk step, and the band labels used by the top bar.
- `styles.css:377` `.adviser-zone` -- message list styles from DESIGN.md tokens.
- Tests to keep green: `app.test.ts:98` (adviser region), `:165` (skip link), `:520` (frame never re-rendered), `:627` (slider writes no log).

## Tasks & Acceptance

**Execution:**
- [x] `content/adviser.ts` + test -- greeting, Forslag per step (Konsept from the R30 record, Tidsplan the six reference durations, Risiko responses and reserve), Varsel for R4 and FR-13, Vurdering; each ends "Grunnlag: …".
- [x] `ui/store.ts`, `ui/adviserWindow.ts`, `ui/app.ts`, `ui/frame.ts`, `styles.css` -- message list and posting rules.
- [x] `ui/app.test.ts` (jsdom) -- one flow per I/O row.

**Acceptance Criteria:**
- Given any message in the window, then it ends "Grunnlag: …" and no rule id is visible.
- Given `npm test`, `npm run build`, `npm run lint`, then all pass.

## Implementation Notes

- Built on `feat/3-3-adviser-window` from `main` (`41d4c0f`). Part 2 is in `deferred-work.md` (added at planning).
- New: `ui/adviserWindow.ts`, `content/adviser.ts` wording (+ `adviser.test.ts`); `UiState` gains `messages` (kind + record data) and `openWarnings`. The greeting is posted at mount (the playthrough opens on the site office). Forslag/Vurdering are added in `goTo` with the step change; Varsels are posted at the top of `render` by diffing `derive().warnings`, which stores the open codes and renders again (the outer render stops). Messages are appended only.
- Varsels carry `data-severity`: R4 blocking (red), FR-13 non-blocking (yellow). No entry message is posted once the plan is approved.
- The greeting also ends with a "Grunnlag" line ("slik Rådgiver arbeider i denne simuleringen"), so every message follows the rule; the greeting text itself is word for word.
- The Vurdering count equals the top-bar count (four codes). Part 2 must widen both to `warn()`, or the Vurdering may say "ingen åpne varsler" while an R9/FR-36 warning is open.
- Sprint status keeps 3.3 `in-progress` (not `review`): part 2 belongs to the same story.
- Not done: the manual `npm run dev` and screen-reader check.
- Verified 2026-12-06: `npm test` 744 passed, 58 todo (45 files); `npm run build` and `npm run lint` clean.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | blind, edge | Every Varsel is styled as an error, also non-blocking FR-13 | medium | patch | True: one `--bad` style for all. EXPERIENCE.md: non-blocking warnings are yellow. Severity per record (R4 blocking, FR-13 not). |
| 2 | edge | After approval, rail re-entry still posts a Forslag/Vurdering on the locked plan | low | patch | True and reachable (done steps stay clickable). No entry message once approved; tested. |
| 3 | verification-gap, blind | The cost-target Varsel is never checked at app level | low | patch | True: only kinds and a band name are asserted, so a swapped code→record mapping passes. Each FR-13 Varsel text now equals its record's wording. |
| 4 | blind | Slider test compares node structure, not identity; 8-floor test re-focuses before checking focus | low | patch | True; identity and the focus check moved before any re-focus. |
| 5 | blind | Height Varsel inserts the numbers unformatted | low | patch | Heights are whole metres today, but footprint uses `formatInt`; same formatter now. |
| 6 | blind | "Ingen åpne varsler" while R9/FR-36 from `warn()` are open | low | reject | Matches the Decision (count equals the top-bar count, which knows four codes). R9/FR-36 are invisible everywhere until part 2 (`deferred-work.md`), which must update the Vurdering count too. |
| 7 | blind, edge | A code without a matching `warn()` record is never posted | false | reject | `warn()` builds R4 from `derive().breaches` and FR-13 from `derive().warnings` (story 3.2), so every code has a record. |
| 8 | blind | Legg frem without bands posts no Vurdering | false | reject | Legg frem is reachable only when every earlier step is valid, so the plan and its bands exist. |
| 9 | blind | Risk Forslag malformed with no known risks; joins with `;` | low | reject | Every concept has four known risks (R10); the separator is a style choice. |
| 10 | blind | "rundt 0,0 MNOK" for a tiny difference; cost vs time unclear | low | reject | The smallest best-pair gap is 0.981 MNOK (story 3.1); wording only. |
| 11 | blind | Band labels capitalised mid-sentence, "på mål på budsjett" | low | reject | Labels are the top bar's own names, as the decision's example; wording can be polished with the group. |
| 12 | blind, edge | Message text inserted without escaping | low | reject | All text comes from `src/content` and engine ids/integers, like every other `setHtml` region. |
| 13 | blind | The log scrolls to the newest even when the student scrolled up | low | reject | EXPERIENCE.md: "the window scrolls to the newest". |
| 14 | blind | `render` relies on the synchronous subscription; reorder triggers an extra render | low | reject | `render` runs after `subscribe`; an extra render is harmless. |
| 15 | blind | App test bans fewer patterns than the content test | low | reject | The content test covers every wording function. |
| 16 | blind | Footprint Varsel has no flow test | low | reject | Unreachable: no concept breaks the footprint limit (story 3.2). |
| 17 | blind | Spec, sprint status and line references disagree | false | reject | Status syncs at presentation; line references are planning aids; old deferred entries are not edited. |
| 18 | edge | Re-entering Legg frem before approval posts another Vurdering | low | reject | Matches the spec: re-entering a step posts its entry message again. |
| 19 | edge | An unknown response id breaks `toLowerCase` | false | reject | Records carry engine ids only (AD-10 test in story 3.1). |
| 20 | verification-gap | An empty message is counted and scrolled | low | reject | Unreachable: entry messages are posted only when `suggest()` returns records. |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test && npm run build && npm run lint` -- expected: all pass.

**Manual checks:**
- `npm run dev`: start → meeting → Konsept (to 8 floors and back) → Tidsplan → Risiko → Legg frem; check the window, its messages and that a screen reader announces them without moving focus.
