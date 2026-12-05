---
title: 'Story 2.3: Start screen and site-office meeting'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '0974bcd165b7606d58f227e55142143fb7050263'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-2-context.md'
  - '{project-root}/FraTomtTilTak/planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/DESIGN.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The frame from 2.2 and the playthrough state from 2.1 exist, but nothing starts a playthrough: there is no start screen, no difficulty choice and no meeting where the student hears the order and the targets.

**Approach:** A start screen (title, one-line premise, difficulty *Lett / Middels / Vanskelig*, default *Middels*, "Start ny gjennomspilling") starts a playthrough with a valid `?seed=` or `deps.seed()`, turns on the leave guard and mounts the frame. The Oppdrag step shows the site-office meeting: the client gives the order in 4 short lines built from engine values, one line at a time, and the targets settle into the top bar. "Hopp over" or the end of the meeting logs `leaveStep('oppdrag')` and opens Konsept (a heading only until 2.5).

**Decisions (2026-11-30):**
- The landing page stays the default for the published site. The start screen and everything after it show only with `?ramme` until the plan is playable (story 2.9), which then removes the switch. Update the comments in `app.ts` that say the switch goes in 2.3.
- The meeting plays one line at a time: "Neste" shows the next line; on the last line the button reads "Gå til Konsept". No timers. "Hopp over" is there on every line.
- Build now, before PR #30 (story 2.4) merges; whichever merges second resolves the conflicts. 2.3 never re-renders the frame root or the 3D region.
- Each target appears in the top bar when the line that names it is shown (week on line 3, cost on line 4); "Hopp over" shows both at once. Once shown, they stay.
- Clicking a done step (Oppdrag after the meeting) reopens it: the current step is left (`leaveStep`, logged) and the meeting restarts at line 1; the targets stay shown.

**Housekeeping on this branch:** set `2-1-playthrough-state-commands-and-decision-log` to `done` in `sprint-status.yaml` (PR #32 merged) and tick the matching item in `.logs/elisabeth-sandberg/issues.md` ("sjekke at CI (lint) er grønn på PR #32 …") as `(løst 2026-11-30: PR #32 flettet)`.

## Boundaries & Constraints

**Always:** All student-facing text lives in `src/content` (the `src/ui` text scan must pass). Targets come from `derive(state).targets`, workplaces from `fixed.workplaces`; numbers are formatted only in `content/format.ts`. Every control works by keyboard; disabled controls use `aria-disabled`, stay focusable, and their handlers do nothing. Re-render only output regions (`setHtml` on the key figures, the step rail and the meeting lines), never `root`, the form controls being used, or `[data-region="view3d"]`.

**Never:** No Konsept controls, 3D content or adviser messages (2.4, 2.5, Epic 3). No storage, cookies or analytics. No engine changes. Do not edit `landing.ts`, `landing3d.ts`, `main.ts`, `api/`, `src/ai/` or parked files.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| No switch | URL without `?ramme` | landing page, as today | — |
| Start, defaults | `?ramme`, press Start | playthrough with `deps.seed()`, difficulty `medium`; frame shown; Oppdrag current; leave guard on (off before Start) | — |
| Start, chosen | select *Vanskelig* (keyboard or click), Start | difficulty `hard` (read from the checked radio at Start) | — |
| Seed from URL | `?ramme&seed=42`, `seed=0`, `seed=4294967295` | that seed | `seed=` empty, `-1`, `4294967296`, `1.5`, `1e3`, `0x2A`, `abc`, ` 42` → ignored, `deps.seed()` used (valid: `/^\d{1,10}$/` and ≤ 4294967295) |
| Meeting steps | Oppdrag open; press "Neste" 3 times | line 1 first, one more line per press; the last line's button reads "Gå til Konsept" | — |
| Targets settle | lines 1–2 / line 3 / line 4 shown | top bar Ferdigstillelse and Budsjett show `–` / `– / uke 67` / `– / 171,0 MNOK` (each target from line 3 resp. 4 on); Risikoeksponering stays `–` | — |
| Skip | "Hopp over" on any line | both targets shown; exactly one `stepLeft` for `oppdrag`, `at = deps.now()`; Konsept current, Oppdrag done | — |
| End | last line, "Gå til Konsept" | same as Skip | — |
| Reopen | on Konsept, click Oppdrag | one `stepLeft` for `konsept`; Oppdrag current, meeting at line 1, targets still shown | — |
| Rail, disabled | click an upcoming step or the current step | nothing happens, no log entry | — |

</frozen-after-approval>

## Code Map

- `app/src/ui/app.ts` -- `mountApp(root, deps)`, `mountFrame(root, handlers)`, `wantsFrame()`. Start flow lives here; `at` comes from `deps.now()` here. Call `mountFrame` with the same arguments it takes today (PR #30 adds a third, `view3d?`); add the new behaviour around it.
- `app/src/ui/frame.ts` -- `frameHtml()`. Wrap the key figures in a new `[data-region="key-figures"]` and render it and the step rail from data via new pure functions (`keyFiguresHtml(view)`, `stepsHtml(view)`); `frameHtml()` uses them for the first render.
- `app/src/ui/store.ts` -- `createStore`. Add `UiState { step: Step; meetingLine: number; seenLines: number }`, `getUi()`, `setUi(patch)`; change `subscribe` listeners to `() => void` (callers read `get()`/`getUi()`), called on a playthrough or UI change, not on a same-value `setUi`. Update `store.test.ts`.
- `app/src/engine/playthrough.ts`, `derive.ts` -- `start`, `reduce`, `leaveStep`, `derive(state).targets`. Read only.
- `app/src/ui/leaveGuard.ts` -- `setLeaveGuard(window, true)` at Start. Guard state is module-level, so tests reset it in `afterEach`.
- `app/src/content/format.ts` -- add `formatNokAsMnok(nok)` (NOK → MNOK, 1 decimal, half up: 170 229 000 → `170,2 MNOK`, NBSP before `MNOK`) and `formatWeek(week)` → `uke 67`. Existing `formatMnok` (MNOK in, 2 decimals, used by `content/adviser.ts`) stays.
- `app/src/content/frame.ts` -- frame strings, `EMPTY_VALUE`, `STEPS`. New `content/start.ts` (difficulty labels `satisfies Record<Difficulty, string>`) and `content/meeting.ts`.
- `app/src/ui/text.test.ts` -- scans `src/ui`; new surfaces must pass (all text, labels and `aria-label`s interpolated from content).
- `app/src/ui/app.test.ts` -- existing `?ramme` tests expect the frame right after `mountApp`; add a helper `startPlaythrough(root)` that presses Start and use it there; add `afterEach(() => setLeaveGuard(window, false))`. Add new `describe` blocks for 2.3.
- `app/src/styles.css` -- append a "Start screen and meeting (2.3)" block at the end; meeting heading uses the `display` type, buttons the DESIGN.md button tokens.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/content/format.ts` (+ test) -- `formatNokAsMnok`, `formatWeek`.
- [x] `app/src/content/start.ts`, `app/src/content/meeting.ts` -- copy in Design Notes.
- [x] `app/src/ui/store.ts` (+ test) -- `UiState`, `getUi`, `setUi`, new listener shape.
- [x] `app/src/ui/surfaces/start.ts`, `app/src/ui/surfaces/meeting.ts`, `app/src/ui/surfaces/concept.ts` -- pure HTML functions. Start: a `fieldset` radio group with legend. Meeting: `display` heading, speaker, a lines region with `aria-live="polite"`, "Hopp over" and the "Neste"/"Gå til Konsept" button. Concept: heading only.
- [x] `app/src/ui/frame.ts` -- key-figures region and step rail from data (done = steps with a `stepLeft` in the log, not current; current from `UiState`; upcoming `aria-disabled`).
- [x] `app/src/ui/app.ts` -- start flow, seed parsing, leave guard, meeting state, skip/end/reopen, focus management (Design Notes), comments updated.
- [x] `app/src/styles.css` -- start screen and meeting styles from DESIGN.md tokens.
- [x] `app/src/ui/app.test.ts` -- helper and reset; every I/O matrix row under jsdom with fake deps.
- [x] `FraTomtTilTak/implementering/sprint-status.yaml`, `.logs/elisabeth-sandberg/issues.md` -- housekeeping in Intent.

**Acceptance Criteria:**
- Given the meeting, when "Neste" is pressed, then focus stays on the same button element and the new line is in the `aria-live` region.
- Given `npm test`, `npm run lint` (CI) and `npm run build`, when run, then all pass.

## Implementation Notes

- `UiState.seenLines` counts lines shown at least once (starts at 1); a target shows when `seenLines > TARGET_LINE.<target>` (`content/meeting.ts`). Skip/End set it to 4.
- By the "done" rule, Konsept becomes done (clickable) after Reopen, since it now has a `stepLeft`. Clicking it leaves Oppdrag (logged) and opens Konsept again.
- Done steps carry `data-status="done"`, a CSS check mark and a visually hidden "ferdig" (`DONE_STEP` in `content/frame.ts`), so status is not colour alone.
- The start screen also carries the desktop notice and hides below 1280 px, like the frame.
- `seedFromUrl(search)` is exported from `app.ts` for a direct test. `app.test.ts` wraps (not replaces) `start` and `reduce` with `vi.fn` to read seed, difficulty and log.
- Biome cannot run on this machine (application control policy); formatting and lint were checked with the Biome 2.6.9 WASM build through `@biomejs/js-api` instead. CI is still the real check.

## Spec Change Log

## Review Triage Log

| # | Source | Finding | Verdict | Evidence | Route |
|---|---|---|---|---|---|
| 1 | blind, edge-case | Each "Neste" rewrites the whole `aria-live` lines region, so screen readers may re-read every earlier line | medium | `render()` calls `setHtml(shown, meetingLinesHtml(...))`; all `<p>` nodes are replaced, so all count as additions | patch |
| 2 | verification-gap, blind | `frameView`'s branch with a plan (`<plan> / <mål>`) is untested | medium | Pre-verified: no test reaches `frameView` with a non-null plan | patch |
| 3 | verification-gap | The hidden "ferdig" text on done steps is untested | low | Pre-verified; direct test addition | patch |
| 4 | blind | `styles.css` header says every rule is scoped under `.app-frame`/`.desktop-notice`; now also `.start-screen` | low | `styles.css:2-3`; direct comment correction | patch |
| 5 | blind | `formatNokAsMnok` says "half up"; `roundDiv` rounds half away from zero | low | `units.ts` `roundDiv`; same for non-negative amounts; direct doc correction | patch |
| 6 | edge-case | `goTo` sets UI after a refused `leaveStep` | low | Refusal only happens after approval (2.9); not reachable in 2.3 | reject |
| 7 | edge-case | `formatNokAsMnok` throws on non-integers | false | Inputs come only from the engine, which returns whole NOK (AD-3) | reject |
| 8 | blind | Start listener stays on `root` after Start | low | It handles only `start`, whose button is gone; `mountApp` runs once | reject |
| 9 | blind | `goTo` notifies twice with an intermediate state | low | Both renders run synchronously before paint; the first shows the old step as current | reject |
| 10 | blind | `EMPTY_VIEW` hardcodes figure ids | false | Typed `Record<KeyFigureId, string>`; a new id fails to compile | reject |
| 11 | blind | Difficulty from the DOM is only cast | low | The radios are rendered from `DIFFICULTIES`; `start()` throws on an unknown id anyway | reject |
| 12 | blind | `setUi` does not validate its input | low | Only `app.ts` calls it, with computed values; adding validation adds branches | reject |
| 13 | blind | Check-mark `content: … / ""` has no fallback | low | Desktop-only target; current Chrome, Edge, Firefox and Safari support it | reject |
| 14 | blind | `.visually-hidden` lacks margin/border/padding resets and is frame-scoped | low | Used only in the step rail; the missing resets do not change the hidden result there | reject |
| 15 | blind | No focus on the start screen; double Start untested | low | Normal page load; the Start button is replaced on first click | reject |
| 16 | blind | Tests build `lines` with seed 1 while the flow uses another seed | false | `targets()` takes no seed or difficulty by design (R14) | reject |

## Design Notes

Copy (plain Norwegian, *du*, no exclamation marks):
- Start: title "Fra tomt til tak"; premise "Du er prosjektleder for et nytt kontorbygg i Oslo. Planlegg det, bygg det og se hva valgene dine kostet."; legend "Vanskelighetsgrad"; "Lett", "Middels", "Vanskelig"; button "Start ny gjennomspilling".
- Meeting: heading "Møte på brakka"; speaker "Byggherren"; lines "Vi trenger nye kontorer i Oslo sentrum." · "Bygget skal ha plass til {workplaces} arbeidsplasser." · "Det må stå ferdig innen {uke 67}." · "Og hele prosjektet må holde seg innenfor {171,0 MNOK}."; buttons "Hopp over", "Neste", "Gå til Konsept".
- Konsept placeholder: the heading `STEPS.konsept`.

Focus: after Start, focus the meeting heading (`tabindex="-1"`); "Neste" keeps its element and only its `textContent` changes (from content); after Skip/End, focus the Konsept heading; after Reopen, the meeting heading. The start screen sits outside the frame (EXPERIENCE: "every surface after the start screen shares one frame"). The meeting renders into `[data-region="form"]`.

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test` -- expected: all pass (lint tests skip locally if Biome is blocked).
- `cd FraTomtTilTak/app && npm run build` -- expected: success.
- CI on the PR -- expected: lint, test and build green.

**Manual checks:**
- `npm run dev` with `?ramme`: start with *Middels*, step through the meeting by keyboard, watch the targets settle, check Konsept becomes current, reopen Oppdrag; reload asks to confirm leaving.
