---
title: 'Remove the ?ramme switch and the /spill prototype'
type: 'chore'
created: '2026-12-08'
status: 'superseded'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'ec1e2a7b3a500824d85f686131d03ad377af070b'
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-1-retro-2026-11-30.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The published site still shows the landing page, whose three "Spill"/"Spill prototypen" links open the old self-contained `/spill` prototype (no 3D, no language model, its own figures, `Math.random`). The real game, start screen through stage 3, only shows with `?ramme` in the URL. Story 2.9 and epic 1 retro A5 decided that epic 4 removes the switch once stage 2 exists, and that the same change deletes `/spill`. Story 4.6 was the target, but it was not done, so neither testers nor the examiner reach the real game from the site.

**Approach:** Make the real game reachable without `?ramme`, delete `app/assets/spill/` and point the landing page's links at the real game, all in one change. Every test, script and doc that opens `?ramme` moves to the new address.

**Decision (Trond, 2026-12-08):** option A. The landing page stays at `/` as the front door; the game moves to `/spill/`, the old prototype's address, so the landing links keep `href="spill/"` and old bookmarks reach the real game. The landing button reads "Start spillet".

## Boundaries & Constraints

**Always:**
- One entry point stays (AD-17): `main.ts` → `mountApp(root, deps)`, which decides landing or game.
- `?seed=`, `?kvalitet=` and the desktop-only notice keep working on the game's address.
- Old links that still carry `?ramme` (manual test plan, links shared in the group) open the game, not the landing page, and keep their other parameters.
- The landing page looks as before apart from the link targets and the status line under the closing button.

**Never:**
- No change to the engine, stage 1–3 behaviour or the 3D card.
- Do not touch `/byggeplass.html` (story 4.12 prototype) or its build input.
- Do not add a router or a framework; plain `location` checks only.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Landing | `/` | Landing page; every "Spill" link goes to the game | N/A |
| Game | game address | Start screen | N/A |
| Seed | game address + `?seed=115&kvalitet=lav` | Start screen; Start uses seed 115, low 3D step | Bad seed → random seed, as today |
| Old link | `/?ramme&seed=115` | Replaced (no history entry) by the game address with `?seed=115` | N/A |
| Old prototype | `/spill/` before this change | Now the real game, not the static prototype | N/A |

</frozen-after-approval>

## Code Map

- `app/src/ui/app.ts:1-5` -- header comment about the temporary switch; rewrite.
- `app/src/ui/app.ts:165-169` `wantsFrame()` -- replace with a check on `location.pathname` (game when it starts with `/spill`); `mountApp` (`:214`) keeps the landing/game branch. Add the `?ramme` redirect on `/` (`location.replace`, drop `ramme`, keep the rest).
- `app/src/landing.ts:121,128,192-194` -- links already `spill/`; change the label "Spill prototypen" to "Start spillet" and replace the status line ("Prototypen har hele spillrunden, men ikke 3D …") with a line saying the game is playable.
- `app/index.html` -- copy as `app/spill/index.html` (same `/src/main.ts`, absolute asset paths).
- `app/vite.config.ts` `build.rolldownOptions.input` -- add `spill: 'spill/index.html'`; keep `byggeplass`.
- `app/assets/spill/` -- delete (publicDir would otherwise shadow the new page).
- `app/test/appHarness.ts:22,68`, `app/test/flowHarness.ts:65-67` -- `setUrl`/`started`/flow mount: use path `/spill/` instead of `?ramme`.
- `app/src/ui/app*.test.ts` (7 files call `setUrl('?ramme')`) -- follow the harness.
- `app/src/ui/app.test.ts:45-70` -- "without ?ramme"/"with ?ramme" become "at /" / "at /spill/" plus the redirect.
- `app/e2e/helpers.ts:42`, `smoke.spec.ts`, `city.spec.ts:17`, `adviser-layout.spec.ts:40,93` -- `/spill/?seed=…`; the "/spill/ static prototype" smoke test becomes "landing link opens the start screen".
- `app/scripts/shot.mjs:4-14` -- default paths `/`, `/spill/?seed=1`.
- `app/docs/manual-test-plan.md` -- every `?ramme` → `/spill/`; row "landing page without `?ramme`" → "landing page at `/`".
- `implementering/deferred-work.md` (retro A5 entry, target 4.6) -- mark resolved.

## Tasks & Acceptance

**Execution:**
- [x] `app/spill/index.html`, `app/vite.config.ts` -- add the game page and its build input -- serves `/spill/` in dev and on Vercel.
- [x] `app/assets/spill/` -- delete -- retro A5.
- [x] `app/src/ui/app.ts` -- path check, `?ramme` redirect, new header comment -- the switch is gone.
- [x] `app/src/landing.ts` -- labels and status line -- links describe the real game.
- [x] `app/test/*Harness.ts`, `app/src/ui/app*.test.ts` -- move to `/spill/`; test the I/O matrix (landing, game, seed, redirect keeps `seed`).
- [x] `app/e2e/*.ts`, `app/scripts/shot.mjs` -- new addresses; landing smoke clicks "Start spillet" and sees the start screen.
- [x] `app/docs/manual-test-plan.md`, `implementering/deferred-work.md`, `implementering/sprint-status.yaml` -- addresses, A5 resolved, epic 1 retro A5 item done.

**Acceptance Criteria:**
- Given the built site (`npm run build && npm run preview`), when the user opens `/` and clicks any "Spill" link, then the start screen shows and no request goes to the old prototype.
- Given the repository, when searching `src/`, `test/`, `e2e/` and `scripts/` for `?ramme`, then the only hit is the redirect and its test.
- Given `dist/`, when listed, then `spill/index.html` is the game page and no file from `assets/spill/` is there.

## Implementation Notes

- `legacyFrameUrl(pathname, search, hash)` in `app.ts` is the pure redirect rule; it keeps the other parameters as written (`?ramme&debrief` → `/spill/?debrief`, not `debrief=`). Any non-game path with `ramme` is redirected, not only `/`.
- `/spill` without the slash also opens the game (`pathname.startsWith('/spill')`).
- `biome.jsonc`: `!assets/spill` replaced by `!spill/index.html`; `styles.test.ts` font check reads both HTML pages.
- `sprint-status.yaml`: the epic 1 retro A5 item was already `done`; left as is.

## Spec Change Log

- **2026-12-09, superseded by PR #137** (`spec-a5-play-from-the-landing-page.md`, Oskar). PR #137 solved the same retro item first and was merged while this branch waited for review: the landing page opens the game at `?spill`, `?ramme` stays as an alias, and the prototype is deleted. Trond had the two compared and kept #137, which is the smaller change (one page, no redirect, no test churn), and 6.5 already builds on `?spill`. Taken from this spec into `docs/a5-landing-test-and-notes`: the manual test section for the deployed landing links and the `save-code-context.md` point 5 update. Not taken: `/spill/` as the game's address (old `/spill/` links now get a 404; a Vercel redirect is ruled out by AD-20, `api/_lib/deploy.test.js`) and the `check:bundle` page check. The code is on branch `feat/remove-ramme-switch` (`58b5a79`), not merged.

## Review Triage Log

Pass 1 (2026-12-08): blind hunter, edge case hunter, verification gap.

| # | Layer | Finding | Verdict | Route |
|---|-------|---------|---------|-------|
| 1 | edge, blind, vgap | `isGamePath` uses `startsWith('/spill')`, so `/spillere`, `/spill.html` mount the game | low: real, direct correction | patch |
| 2 | vgap, blind | Nothing checks that the build emits `dist/spill/index.html`; Playwright uses the dev server and the page no longer comes from publicDir | medium: a dropped build input would ship a site whose links 404 with CI green | patch (`check-bundle.mjs`) |
| 3 | blind | Dated round records in `manual-test-plan.md` (Playwright round line, live-round line) rewritten to a URL they never used | medium: the test record misstates history | patch (restore those two) |
| 4 | blind | No manual check for the landing links and the `?ramme` redirect on the deployed site | low: real, one doc row | patch |
| 5 | blind | E2E redirect test lacks `watchErrors` | low: direct addition | patch |
| 6 | blind | `save-code-context.md` point 5 still calls `/spill/` the prototype | low: now false | patch |
| 7 | blind | `debrief.fixture.ts:7` comment no longer reads correctly | low | patch |
| 8 | blind | `biome.jsonc` comment calls `spill/index.html` placeholder markup | low | patch |
| 9 | edge, blind | `/spill` without slash only proven in jsdom | low: Vercel serves a directory index at `/spill` and `/spill/` by default, and every link uses `spill/`; preview served both | reject |
| 10 | edge | Phones tapping "Start spillet" see the desktop notice, the old prototype was phone-playable | low: desktop-only is the game's design (EXPERIENCE.md, desktop notice) | reject |
| 11 | blind | New status line claims more than is built | low: the round is playable start to debrief on main; wording flagged to Trond | reject |
| 12 | blind | `spill/index.html` duplicates `index.html` with nothing keeping them in step | low: rare edits, fix adds a test | reject |
| 13 | blind | `GAME_PATH` absolute while links are relative; breaks if `base` changes | low: `base` is `/` (Vercel root) | reject |
| 14 | blind | Spec task names `sprint-status.yaml`, which needed no change | fix edits the spec | reject |
| 15 | blind | Smoke test clicks only the first "Start spillet" link, no history-entry check | low: all three links share `href="spill/"`; `replace` is unit-tested | reject |

## Verification

**Commands (PowerShell, from `FraTomtTilTak/app`; Vitest fails from Git Bash on Windows):**
- `npm test` -- expected: all pass.
- `npx tsc --noEmit`, `npm run lint`, `npm run build && npm run check:bundle` -- expected: clean.
- `npx playwright test` -- expected: all pass.

**Manual checks:**
- `npm run preview`: `/` → "Start spillet" → start screen; `/?ramme&seed=115` lands on `/spill/?seed=115`.
