---
title: 'Story 4.11 part B: Event call-outs in the 3D card'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_commit: 'dab5c1c66645592ba7a03344ae480d72792730ee'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/spec-4-11-a-working-construction-site-in-3d.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** In stage 2 an event card simply replaces the progress panel. Nobody on the site reacts, so the event feels like a form and not like something that happened on the plot.

**Approach:** When the run stops at an event, the person it concerns calls it out in a speech bubble in the 3D card. The line is read out in a live region, and the event card opens 1.5 s later.

**Decisions (Oskar, 2026-12-08):** Part B of 4.11, split off on 2026-12-08 (`deferred-work.md`). It builds on part A's site and the prototype's figures.

## Boundaries & Constraints

**Always:**
- `content/callOut.ts` `CALL_OUT` has one `{who, line}` for every `GameEvent` id: E1, E2, E3, E4, E5, E8, E9, E10, O1, O2. (E6 and E7 do not exist in the engine.)
  - The lines are Norwegian, use "du" when they address the student, have no exclamation marks and no figures.
  - The prototype's `CALL_OUT` in `content/walk.ts` becomes a re-export of this one, so there is one source.
- **Where the speaker stands:** a pure `SPEAKER_AT` maps each id to `pit` (E4, E5, O1), `crane` (E2, the cab), `front` (E9, E10: a worker by the front corner), `hut` (E1, E3, O2: the site manager or the buyer) or `gate` (E8: the client).
  - The speaker is one extra figure with a raised arm, facing the camera. The crane speaker has no figure; the bubble points at the cab.
- **The bubble** is drawn by the 3D view in its host. It is `aria-hidden` and anchored over the speaker's head.
  - A pure `placeBubble` moves it sideways out of the projected box of the floor being built, and keeps it inside the card.
  - In the drawing (fallback), the bubble sits at the top left of the card.
  - The bubble stays while the run waits at the event, and goes when the student decides.
- **Live region:** the card has a `role="status"` paragraph that says "<who>: <line>" while a call-out shows.
- **Timing:** the card opens 1.5 s after the call-out, through a new optional `AppDeps.delay(ms, fn)`. `main.ts` passes `setTimeout`.
  - Under `prefers-reduced-motion`, or with no `delay` (tests), the card opens at once.
  - The bubble and the live line still show in both cases.

**Never:**
- no engine change, and no change to the card's options or figures
- no new camera move: the card keeps its framing
- no change to how the prototype page behaves, beyond the shared lines

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| E5 in groundworks | run waits at E5 | "Arbeider i byggegropen: …" in the live region, bubble over the pit, card after 1.5 s | N/A |
| E2 in the frame | run waits at E2 | bubble at the crane cab, no extra figure | N/A |
| E8 | run waits at E8 | client figure at the gate | N/A |
| Reduced motion or no `delay` | any event | card opens in the same render, line still in the live region | N/A |
| Decided | `eventDecided` logged | bubble, speaker and live line gone | N/A |
| Fallback (no WebGL) | any event | bubble shown top left in the drawing | N/A |
| Bubble over the floor being built | anchor inside the floor's box | moved sideways off it, still in the card | N/A |

</frozen-after-approval>

## Code Map

- **New `content/callOut.ts`:** `CALL_OUT: Record<GameEvent['id'], {who, line}>`. `content/walk.ts` re-exports it; `ui/walk/run.ts` keeps indexing it.
- **`ui/scene/siteState.ts` (pure):**
  - `Speaker` and `SPEAKER_AT`
  - `speakerSpot(at, layout)`, returning `[x, y, z]`. It uses the pit, hut, gate and front corner from `cardLayout`.
  - `placeBubble(anchor, size, avoid, view)`, returning `{x, y}` in pixels
- **`ui/scene/sceneState.ts`:** `ConceptFacts` and `BuildingState` get an optional `callOut: {who, line, at}`.
- **`ui/scene/site.ts`:**
  - `set` takes the call-out, and shows or hides a speaker figure (`createFigure(pal, 'lead'|'client'|'worker')`, `callOut(true)`). Its group is named `SITE_PARTS.speaker` and is visible even when the plot is closed.
  - `anchor()` returns the head point, or `crane.cabPosition()` for `crane`.
- **`ui/scene/view3d.ts`:** one bubble element in `host`. It is filled from `state.callOut`, and placed in `tick` and `renderIfStill` by projecting `site.anchor()` and the current floor's box.
- **`ui/scene/card.ts`:**
  - a `data-part="callout"` `role="status"` paragraph
  - a fallback bubble in the overlay
  - `bubbleHtml(who, line)` is shared with the view
- **`ui/app.ts`:**
  - `renderRunScene` adds `callOut` from `pendingEvent`.
  - `renderRun` gates the new-card branch through `callOutDone(index)`: until the call-out is due, it schedules `deps.delay(CALL_OUT_MS, …)` once per event, which sets `ui.calledOut`. The panel stays meanwhile.
  - `AppDeps.delay?`, and a `reducedMotion()` check through `matchMedia`.
- **`main.ts`:** `delay: (ms, fn) => { const t = setTimeout(fn, ms); return () => clearTimeout(t); }`.
- **`styles.css`:** `.scene-bubble`, styled after `.walk-bubble`.

## Tasks & Acceptance

**Execution:**
- [x] `content/callOut.ts` + `callOut.test.ts`: all 10 ids, the content rules; `walk.ts` re-export
- [x] `ui/scene/siteState.ts` + test: `SPEAKER_AT`, `speakerSpot`, `placeBubble` (the matrix's last row)
- [x] `ui/scene/sceneState.ts`, `site.ts` + `site.test.ts`: the speaker figure per spot, gone when no call-out
- [x] `ui/scene/view3d.ts`, `card.ts` + `card.test.ts`: the bubble, the live region, the fallback bubble
- [x] `ui/app.ts`, `main.ts` + `ui/app.run.test.ts`: the delay (fake `delay`), the live line, and gone after the decision
- [x] `styles.css`: the bubble
- [x] `implementering/deferred-work.md`: mark part B taken. `sprint-status.yaml` keeps 4-11 `done`.

**Acceptance Criteria:**
- Given a run that stops at an event, when `delay` is given, then the card is not in the form until the delayed function runs, and the live region says "<who>: <line>" at once.
- Given the 3D card on a real page, when the run stops at E4, then the screenshot shows the bubble over the pit, clear of the building.

## Verification

**Commands:**
- In `FraTomtTilTak/app`, run `npm test`, `npx tsc --noEmit -p .`, `npm run build`, `npm run check:bundle` and `npx biome check src`. All should be clean.

**Manual checks:**
- Take screenshots with `.shots/oskar-4-10-3d.mjs`, adapted to wait at an event. They should show the bubble with the speaker, and then the card.

## Implementation Notes

- Implemented and reviewed in this session without subagents (Oskar merges his own PRs on 2026-12-08). Claimed first as draft PR #116 (B5).
- **Speakers:** E1 is called out by the site manager at the hut, not by a foreman on the frame, because E1 can fall on any part. The prototype's lines changed with it (one source).
- **Site groups:** `site.group` now holds `plot` (all of part A) and `speaker`. A call-out shows on a closed plot, for example an E1 in Prosjektering. The part A test reads `SITE_PARTS.plot` for "open".
- **Bubble colours:** the bubble uses the view card's dark surface and frame ink. The prototype's cream bubble read light-on-cream under the card's remapped tokens. The styles sit under `.view-card`, so the "gold only in frame regions" style test holds.
- **Windows:** Vitest must be run from PowerShell here. From Git Bash the drive letter (`C:` vs `c:`) loads two copies of the runner, and every suite fails with "Cannot read properties of undefined (reading 'config')".
- **Screenshots** (`.shots/oskar-4-11b-callout.mjs`, local, `SEED=7` and `SEED=115`):
  - E2: bubble at the crane cab, clear of the frame.
  - E1: at the hut.
  - E8: at the gate.
  - E5: by the pit, moved left off the ground floor.
- Verified:
  - `npm test` gives 1414 passed and 6 todo, plus the reduced-motion test.
  - `tsc`, `build`, `check:bundle` and `biome check src` are clean.
  - Playwright `stage2.spec.ts` (desktop) passes with the 1.5 s delay.

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | edge-case | A call-out timer from the last playthrough could open the next playthrough's first card early. | false: a new playthrough makes a new store and frame closure (`app.ts` `createStore` per start). The old timer sets `calledOut` on the old store only. | rejected |
| 2 | blind | `placeSpeechBubble` reads `offsetWidth` and `offsetHeight` every frame while a bubble shows, which forces a layout each frame. | low: one small element, only while the run waits at an event (the site does not move then). | rejected (low) |
| 3 | blind | Once the bubble has been moved off the floor, it has no tail pointing at the speaker. | low: the raised arm and the "who" label name the speaker, and a tail would point wrongly after a sideways move. | rejected (low) |
| 4 | verification-gap | The bubble's placement in `view3d.ts` has no unit test, since it needs WebGL. | low: `placeBubble` is pure and tested for each case. The real placement is checked by the screenshots for E1, E2, E5 and E8. | rejected (low) |
| 5 | edge-case | E2's bubble points at the crane cab; if the crane were hidden, it would point at the air. | false: E2 fires at the start of Råbygg (`params.ts` E2 part `frame`), where `siteState` shows the crane. | rejected |
| 6 | verification-gap | The screenshot loop measured 3–11 s from bubble to card, not 1.5 s. | false: the time includes a 0.4 s wait and a software-rendered screenshot of the card. The unit test pins `delay(CALL_OUT_MS = 1500)`, and `main.ts` passes `setTimeout`. | rejected |
