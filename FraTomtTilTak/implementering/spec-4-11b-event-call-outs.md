---
title: 'Story 4.11 part B: Event call-outs in the 3D card'
type: 'feature'
created: '2026-12-08'
status: 'in-progress'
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
  - `renderRun` gates the new-card branch: when the call-out for `pending.index` is not yet due, it sets `ui.callOutFor` and schedules `deps.delay(1500, …)` to set `ui.callOutDue`, then renders.
  - `AppDeps.delay?`, and a `reducedMotion()` check through `matchMedia`.
- **`main.ts`:** `delay: (ms, fn) => { const t = setTimeout(fn, ms); return () => clearTimeout(t); }`.
- **`styles.css`:** `.scene-bubble`, styled after `.walk-bubble`.

## Tasks & Acceptance

**Execution:**
- [ ] `content/callOut.ts` + `callOut.test.ts`: all 10 ids, the content rules; `walk.ts` re-export
- [ ] `ui/scene/siteState.ts` + test: `SPEAKER_AT`, `speakerSpot`, `placeBubble` (the matrix's last row)
- [ ] `ui/scene/sceneState.ts`, `site.ts` + `site.test.ts`: the speaker figure per spot, gone when no call-out
- [ ] `ui/scene/view3d.ts`, `card.ts` + `card.test.ts`: the bubble, the live region, the fallback bubble
- [ ] `ui/app.ts`, `main.ts` + `ui/app.run.test.ts`: the delay (fake `delay`), the live line, and gone after the decision
- [ ] `styles.css`: the bubble
- [ ] `implementering/deferred-work.md`: mark part B taken. `sprint-status.yaml` keeps 4-11 `done`.

**Acceptance Criteria:**
- Given a run that stops at an event, when `delay` is given, then the card is not in the form until the delayed function runs, and the live region says "<who>: <line>" at once.
- Given the 3D card on a real page, when the run stops at E4, then the screenshot shows the bubble over the pit, clear of the building.

## Verification

**Commands:**
- In `FraTomtTilTak/app`, run `npm test`, `npx tsc --noEmit -p .`, `npm run build`, `npm run check:bundle` and `npx biome check src`. All should be clean.

**Manual checks:**
- Take screenshots with `.shots/oskar-4-10-3d.mjs`, adapted to wait at an event. They should show the bubble with the speaker, and then the card.
