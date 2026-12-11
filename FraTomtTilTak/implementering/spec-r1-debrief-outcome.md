---
title: 'R1 follow-ups F9, F10, F12: the debrief shows clearly how it went'
type: 'feature'
created: '2026-12-11'
status: 'in-review'
baseline_commit: 'cb612eb808687148800e080f56ea20129332d761'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/DESIGN.md'
  - '{project-root}/FraTomtTilTak/planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/EXPERIENCE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** In manual test round 1 (story 6.3, Trond, 2026-12-11) a plan of about 5 weeks finished within the client's week 67 and the debrief read as a success: the gap between the student's own plan and the outcome did not stand out (F9). The debrief is mostly text without good/bad colour (F10), and the closing meeting in the site hut looks the same whatever happened (F12).

**Approach:** One user goal, the debrief shows clearly how it went. Keep the targets comparison and add an equally visible comparison against the student's approved plan (planned vs actual week and cost, the gap in weeks and MNOK, a band) with a one-line verdict; tint good green and bad red with text or icons beside every colour; and let the hut react to the outcome with posture and props.

## Boundaries & Constraints

**Always:** Every figure comes from the engine (the approved plan in `state.approved`, the final run in the bridge). The plan band reuses R29's `costBand`/`weekBand` with the approved plan's `cost` and `week` (incl. reserve, as Legg frem showed them) in place of the targets. Outcome = `bad` if any of the four bands (targets cost/week, plan cost/week) is `clearly`, `good` if all are `on`, else `mixed`. Colour never carries meaning alone (a word, sign or glyph beside it). Status colours only from the existing tokens (`good`, `warning`, `bad` and their subtle/text variants; `*-on-frame` in 3D). The hut stays light: existing hut, figures, whiteboard canvas and block meshes; no new files under `assets/`; static poses (no new animation loop), so reduced motion and every quality step behave as before. Student text in `content/`, Norwegian, "du", no praise or exclamation marks.

**Never:** Change R28 learning-goal scoring, any simulation rule, `simulation-rules.md`, `prd.md`, `epics.md`, `sprint-status.yaml`, `.logs/`, `issues.md` or `02. Arkiv/`. Touch the AI path / "Din vei mot AI-veien" section beyond shared styling (F7 belongs to another agent). Use `--no-verify`.

**Decisions:** Scope check said multi-goal (F12 could ship alone); "Keep all goals" chosen, approved in advance by Trond, 2026-12-11. Spec about 1700 tokens: "Keep full spec"; checkpoint 1 "Approve and continue"; both approved in advance by Trond, 2026-12-11. Plan band = R29 limits applied to the plan (recommended option), approved in advance by Trond, 2026-12-11.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Targets met, plan badly missed (R1) | plan week 5, final week ≤ target, final cost ≤ target | Targets block green "På mål"; plan block red "Klart over" with "+N uker"; verdict says targets met but the plan missed; outcome `bad`; hut shows the bad variant | N/A |
| All on | final ≤ plan and ≤ targets | Both blocks green; outcome `good`; hut positive variant | N/A |
| Ahead of plan | final week < plan week | Gap reads as earlier than planned, band `on` | N/A |
| Slightly over somewhere, nothing clearly | one band `slightly` | Amber tone with "Litt over"; outcome `mixed`; hut as at the start | N/A |
| No WebGL / jsdom | canvas context null | Board drawing skipped; text debrief unchanged | Existing early return |

</frozen-after-approval>

## Code Map

- `FraTomtTilTak/app/src/engine/debrief/types.ts` -- `DebriefView`: add `plan`, `planGap`, `planBands`, `outcome`.
- `FraTomtTilTak/app/src/engine/derive.ts` `deriveDebrief` (~l.393) -- fill them from `state.approved.week/cost` and `b.runs.final`; reuse `costBand`/`weekBand` from `engine/targets.ts`.
- `FraTomtTilTak/app/src/engine/debrief/outcome.ts` (new) -- `planGap`, `outcomeOf(bands, planBands)`; pure.
- `FraTomtTilTak/app/src/content/debrief.ts` -- `RESULT` texts: block titles, plan line, gap wording, verdict sentences, `TONE_ICON`.
- `FraTomtTilTak/app/src/ui/surfaces/debrief.ts` `resultHtml` -- two blocks + verdict; tone classes; bridge table tones.
- `FraTomtTilTak/app/src/ui/surfaces/debriefPlan.ts` -- tone + glyph on part rows and milestones; colour the SVG status label.
- `FraTomtTilTak/app/src/ui/surfaces/concept.ts` `bandBadge` -- shared; do not change its output (top bar, Legg frem use it).
- `FraTomtTilTak/app/src/styles.css` (~l.2240 debrief) -- tone tints; `styles.test.ts` contrast pairs for new combos.
- `FraTomtTilTak/app/src/ui/surfaces/debrief.fixture.ts` -- test fixture must gain the new fields.
- `FraTomtTilTak/app/src/ui/scene/sceneState.ts` -- `SceneState.mood?: 'good'|'bad'`; `inHut(s, mood?)`.
- `FraTomtTilTak/app/src/ui/app.ts` `renderRunScene` (~l.330) -- in stage 3 pass the debrief outcome as mood.
- `FraTomtTilTak/app/src/ui/scene/hutRoom.ts` + `view3d.ts` `showRoom` -- `setMood`: posture, whiteboard chart, bills on the table.
- `FraTomtTilTak/app/src/ui/walk/world.ts` `createFigure` / `Figure` -- `mood()`: slump and hand to head (simple body by joints; CC0 body by bone offsets after the clip pose); `buildHut` returns the board, `Palette.boardCanvas`.

## Tasks & Acceptance

**Execution:**
- [x] `engine/debrief/outcome.ts`, `types.ts`, `derive.ts` -- plan, gap, plan bands, outcome -- F9 data from the engine.
- [x] `content/debrief.ts`, `ui/surfaces/debrief.ts`, `styles.css` -- Resultat with two equal blocks and verdict; tones on result items and bridge table rows -- F9, F10.
- [x] `ui/surfaces/debriefPlan.ts`, `content/debriefPlan.ts` -- tones and glyphs on plan-vs-actual rows and milestones -- F10.
- [x] `ui/scene/sceneState.ts`, `ui/app.ts`, `ui/scene/view3d.ts`, `ui/scene/hutRoom.ts`, `ui/walk/world.ts` -- hut mood -- F12.
- [x] Tests: `engine/debrief/outcome.test.ts`, `derive.debrief.test.ts`, `ui/surfaces/debrief.test.ts`, `styles.test.ts`, `sceneState.test.ts` -- matrix rows and contrast.

**Acceptance Criteria:**
- Given a finished playthrough, when stage 3 opens, then Resultat shows "Mot byggherrens mål" and "Mot din egen plan" side by side with the same figure size, each with band badge, and the plan block shows planned week and cost, actual, and the gap in weeks and MNOK.
- Given any band, when it shows in Resultat, Budsjettbroen's table, Plan mot faktisk's rows or milestones, then its colour is green/amber/red from the tokens and a word, sign or glyph says the same.
- Given outcome `bad`, when the 3D card shows the hut in stage 3, then the people slump (one with a hand to the head), the whiteboard shows a falling chart with red figures and bills lie on the table; given `good`, upright people and a rising green chart; `mixed` looks as at the start.
- The axe tests (`ui/a11y.test.ts`) and the existing debrief tests still pass.

## Implementation Notes

- Implemented directly in the planning session (it already held the investigation), not by a dispatched subagent.
- The whiteboard on the hut's wall is out of the camera's view, so the chart is a new small canvas panel on the wall behind the two seated people; bills are thin block sheets with red stamps. No files under `assets/`.
- The CC0 bodies have no sad clip: `Body.turn` (ui/walk/people.ts) turns spine, neck and the right arm on top of the seated clip, about the body's own axes; the simple figures use their joints. Checked by Playwright screenshot of a bad outcome (seed of `approvePlanC`): verdict red, plan week "Klart over", falling red chart, bills, both slumped, the client with a hand to the head. The good variant was not screenshotted.
- `content/debriefPlan.ts` needed no change: the glyphs come from `BAND_ICON` in content/debrief.ts via `bandIcon`. The slightly-over glyph is "≈" (an "!" would break the no-exclamation-mark test).
- Ink on the tints: `ink-secondary` on `bad-subtle` is 4.49:1, so the tinted items use `ink-body-muted`; contrast pairs added to styles.test.ts.
- Step 4's parallel review subagents were not run in this session (usage limit reached once); review is left to the PR.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test` -- all pass
- `npm run lint` and `npx tsc --noEmit` -- clean

**Manual checks:**
- Screenshot of stage 3 for a bad and a good outcome (Playwright, seed and plan as in `e2e/helpers.ts`); posture and props readable on the high step.
