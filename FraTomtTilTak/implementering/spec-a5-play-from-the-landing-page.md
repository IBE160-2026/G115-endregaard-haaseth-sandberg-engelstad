---
title: 'Retro A5: play the real game from the landing page'
type: 'chore'
created: '2026-12-09'
status: 'done'
baseline_commit: '1e1a8d7df43129ad7ee2e1b59e1f09d57f6eb055'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The published site still shows the landing page, whose three "Spill" buttons open the old static prototype in `assets/spill/`. The real game opens only with `?ramme` in the URL, so an examiner following the README (story 6.6) would never find it. Retro A5 tied the removal of that switch to the deletion of `/spill`, and no story owned it.

**Approach:**
- The landing page's three buttons open the real game at `?spill`. `?ramme` stays as an alias, so tests, links and the test plan keep working.
- `app/assets/spill/` is deleted, and the landing text no longer calls it a prototype.

**Decision (Oskar, 2026-12-09):** do this as its own small change before story 6.6 ("Egen liten story først").

</frozen-after-approval>

## Implementation Notes

- **Game route:** `?spill` opens the game, and so does the older `?ramme` (`wantsFrame` in `src/ui/app.ts`). Every test, e2e spec and the manual test plan use `?ramme` and keep working unchanged.
- **Landing page (`src/landing.ts`):** the nav pill "Spill" and the two buttons, now labelled "Start spillet", go to `?spill`. The status line under the last button says the whole game runs in the browser, and that Rådgiver answers without a key too.
- **Deleted:** `app/assets/spill/` (the static prototype, with its own constants and `Math.random`, retro F5), and its `biome.jsonc` ignore.
- **Changed:** `scripts/shot.mjs` now shoots `/` and `/?spill&seed=1`. `e2e/smoke.spec.ts` replaces the `/spill/` test with one where "Start spillet" opens the start screen.
- `deferred-work.md`: the A5 entry is resolved.
- Verified:
  - `npm test` gives 1586 passed.
  - `tsc` and `biome` are clean.
  - Playwright `smoke.spec.ts` (desktop) gives 3 passed.
