---
title: 'Story 2.2: Frame, design tokens and app shell'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: '929b830c85527ad68975f9c2776b1f35d9ce16a8'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-2-context.md'
  - '{project-root}/FraTomtTilTak/planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/DESIGN.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The new app has no frame: `mountApp` only shows the placeholder landing page, and `src/styles.css` is unused v0.5 glass-HUD CSS. Every later Epic 2 surface needs one consistent project-tool frame to render into.

**Approach:** Replace `styles.css` with the `DESIGN.md` tokens as CSS custom properties plus frame layout, and make `mountApp(root, deps)` render the frame (top bar, step rail, main grid, adviser zone) with one delegated `data-action` listener, a desktop notice below 1280 px, and a leave-prompt guard. Add jsdom 31.0.0 and a smoke test that later DOM tests build on, plus a test that keeps student-facing text in `src/content`.

## Boundaries & Constraints

**Always:** Vanilla TypeScript, no framework. HTML built by pure functions and written through `setHtml`; one listener via `onAction`. All student-facing strings in `src/content` (Norwegian, *du*, no exclamation marks). Light mode only. Frame min 1280 × 720, centred at max 1440 px, no single-column reflow. Skip link "Gå til Rådgiver" is the first focusable element. jsdom only per file (`// @vitest-environment jsdom`); other tests stay in Node. Keep the three parked lists identical.

**Decision (published site):** The landing page stays the default. `mountApp` renders the frame only when the URL has `?ramme`; otherwise it calls `mountLanding(root)` as today. The switch is temporary and is removed when the start screen arrives (story 2.3).

**Never:** No engine, store, playthrough state or figures (stories 1.9–1.13, 2.1). No step content, 3D, Gantt or adviser behaviour; zones are empty, labelled placeholders. No save, storage, cookies or analytics. Do not edit `landing.ts`, `landing3d.ts`, `api/`, `src/ai/`, `content/adviser.ts`, `content/format.ts`, parked files, `vercel.json`, or anything in `02. Arkiv`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Default URL | `mountApp` with no `?ramme` | `mountLanding(root)` runs; landing page looks as today | N/A |
| Frame render | `mountApp(root, fakeDeps)` with `?ramme`, under jsdom | Top bar, step rail (5 steps), main grid (form, 3D card, consequence card), adviser zone present | N/A |
| Delegated click | Click on a child of a `[data-action]` element | Exactly one handler runs, once | Unknown action: ignored |
| Narrow window | Viewport < 1280 px | Desktop notice text visible, frame hidden | N/A |
| Leave guard on | Guard active, `beforeunload` fires | Event default prevented (browser prompt) | N/A |
| Leave guard off | No playthrough running | `beforeunload` not prevented | N/A |
| Hard-coded text | A Norwegian text node or `aria-label` literal in `src/ui/*.ts` | Text-scan test fails, naming file | N/A |

</frozen-after-approval>

## Code Map

- `app/src/ui/app.ts` -- `AppDeps { now; seed }`, `mountApp` currently calls `mountLanding`. Extend here; keep `AppDeps` shape (3D factory and adviser port come in 2.4/3.x).
- `app/src/ui/app.test.ts` -- mocks `../landing`; keep the landing cases (no `?ramme`) and add the frame cases (`?ramme`). The CSS must not leak onto the landing page: scope frame rules under `.app-frame`/`.desktop-notice`, and keep `:root` to tokens only.
- `app/src/main.ts` -- real deps; must import the new CSS (`import './styles.css'`).
- `app/src/ui/dom.ts` -- reuse `setHtml`, `onAction`; do not change signatures.
- `app/src/ui/icons.ts` -- reuse `icon()` if icons are needed.
- `app/src/styles.css` -- 670-line v0.5 file; replace fully.
- `app/biome.jsonc` -- remove the `src/styles.css` exclusion so the new CSS is linted and formatted.
- `app/src/content/` -- add `frame.ts` for frame strings; `format.ts` untouched.
- `app/src/node.d.ts` -- hand-written Node types (no `@types/node`); avoid `node:fs` in the text scan, use `import.meta.glob(..., { query: '?raw', import: 'default', eager: true })`.
- `app/vite.config.ts` / `tsconfig.json` / `biome.jsonc` -- parked lists; untouched in this story.
- `app/package.json` -- add `"jsdom": "31.0.0"` to devDependencies.
- `DESIGN.md` -- full token list (colours, type, radius, spacing, layout widths, shadows, focus ring).

## Tasks & Acceptance

**Execution:**
- [x] `app/package.json`, `package-lock.json` -- add jsdom 31.0.0 (dev) via `npm install -D jsdom@31.0.0` -- DOM test base.
- [x] `app/src/styles.css` -- replace with `:root` tokens named after `DESIGN.md` (`--surface-app`, `--accent`, `--radius-md`, `--space-4`, `--nav-width`, …), base/type styles, frame grid, focus ring, reduced-motion, desktop notice via `@media (max-width: 1279px)`; no glass rules -- AC 1, 3.
- [x] `app/biome.jsonc` -- drop the `styles.css` exclusion -- lint the new CSS.
- [x] `app/src/content/frame.ts` -- project name, stage label, key-figure labels, step names, skip link, zone labels, desktop notice, empty-value dash -- AD-16.
- [x] `app/src/ui/frame.ts` -- pure `frameHtml()` returning the frame markup with `data-region` hooks and `data-action` on steps -- AC 2.
- [x] `app/src/ui/leaveGuard.ts` -- `setLeaveGuard(target, active)` adding/removing one `beforeunload` handler -- AC 4.
- [x] `app/src/ui/app.ts`, `app/src/main.ts` -- with `?ramme`: render frame and attach one `onAction` listener; without: `mountLanding(root)` unchanged; import CSS.
- [x] `app/src/ui/app.test.ts` -- jsdom smoke test with fake deps: without `?ramme` landing is mounted; with `?ramme` regions render, one delegated click reaches its handler, desktop notice exists, leave guard on/off -- AC 2–4.
- [x] `app/src/ui/text.test.ts` -- scan non-test, non-parked `src/ui/*.ts` for literal Norwegian text -- AC 5.

**Acceptance Criteria:**
- Given `DESIGN.md`, when `styles.css` is replaced, then every colour, type, radius and spacing token is a CSS custom property and no `glass`, `backdrop-filter`, `hud` or dark-mode rule remains.
- Given `npm test`, `npm run build` and CI lint, when run, then all pass with jsdom used only in files that declare it.

## Implementation Notes

- `mountFrame(root, handlers)` is exported from `ui/app.ts` so the delegated-click test can pass its own handlers; `mountApp` calls it with a no-op `step` handler.
- The adviser zone is an `<aside>` inside the `<main>` grid (area "consequence adviser"), so DOM order gives the tab order form → consequence → 3D → adviser.
- Base page styles use `body:has(.app-frame)`, so nothing reaches the landing page.
- Extra `src/styles.test.ts` checks AC 1 against `DESIGN.md`'s front matter. Vitest empties CSS imports (also `?raw`), so it reads `styles.css` with `node:fs` (declared in `node.d.ts`).
- Biome could not run locally (Smart App Control blocks `biome.exe`); the new CSS and TS were hand-formatted and are first linted by CI.
- Verification pass: the text scan now globs `./**/*.ts` so later `ui/surfaces/` files are covered; `styles.test.ts` also checks the < 1280 px rule (frame hidden, notice shown), since jsdom cannot evaluate media queries. 109 tests pass (lint tests excluded locally), build passes.

## Spec Change Log

## Review Triage Log

Pass 1 (blind, edge-case, verification-gap):

| # | Finding | Verdict | Evidence | Route |
|---|---------|---------|----------|-------|
| 1 | Text scan misses `textContent =` / `setAttribute('aria-label', …)` literals | medium | I/O row says such literals fail; scanner only read tag-bearing literals | patch |
| 2 | Top bar lacks warning count and "Beslutningslogg" | medium | EXPERIENCE persistent frame lists both; frame had neither | patch |
| 3 | No current step; all steps live buttons | low | No `aria-current` anywhere; EXPERIENCE: upcoming steps clickable only when earlier are valid | patch |
| 4 | Leave guard only `preventDefault()` | low | Older browsers need `returnValue`; set non-empty | patch |
| 5 | Reduced-motion `.app-frame *` loses on specificity | low | (0,1,0) vs `.app-frame .x` (0,2,0); motion tokens were 0 ms so nothing moved yet | patch |
| 6 | `max-width: 1279px` gap at fractional widths | low | Zoomed width 1279.5 matched neither rule | patch |
| 7 | Skip link positioned against viewport | low | `.app-frame` not positioned; >1440 px link outside frame | patch |
| 8 | Hover identical to current step | low | Both `--accent-subtle` | patch |
| 9 | Meters exposed to assistive tech without value | low | No `aria-hidden` on `.key-figure-meter` | patch |
| 10 | No heading in frame | low | Project name was `<strong>` | patch |
| 11 | Listener stacks if `mountFrame` runs twice on one root | low | `main.ts` mounts once; guard adds state — rejected |
| 12 | `?ramme=0` still shows frame | low | Temporary switch; nobody sets a value — rejected |
| 13 | Scrollbar at 1280–1296 px gives sideways scroll | low | Real but minor; fix adds layout branches — rejected |
| 14 | `:has()` unsupported in Firefox < 121 | low | Browsers from 2023 on support it — rejected |
| 15 | Scanner does not know regex literals | low | No regex in scanned files; fix adds parser complexity — rejected |
| 16 | `font` shorthand resets tabular numerals | low | Numeric elements (`.key-figure-value`, `.step-number`) set it explicitly — rejected |
| 17 | Adviser zone in grid cell, `--adviser-inset` unused | low | Zone is reserved and empty until Epic 3, which builds the window — rejected |
| 18 | Dash read as "tankestrek" by screen readers | low | Placeholder until 2.1 — rejected |
| 19 | `<aside>` inside `<main>`, DOM order vs visual | maybe-false | Reading order for the two-column grid is not settled in EXPERIENCE — rejected |
| 20 | `styles.test.ts` checks names, not values | low | Value checks add a parser — rejected |
| 21 | Height < 720 px shows no notice | low | EXPERIENCE notice is width-based — rejected |
| 22 | Spec AC numbering / status mismatch | false | Fix edits this spec — rejected |
| 23 | New CSS not linted locally | false | Known; CI runs lint before tests — rejected |

## Design Notes

Text-scan rule: in each scanned file, fail on string/template-literal text between tags (`>…<` containing a letter run of 2+) and on non-empty `aria-label=`, `title=`, `placeholder=` or `alt=` literal values. Interpolated `${…}` values are allowed — they come from `src/content`.

Leave guard: no playthrough exists until 2.1, so `mountApp` leaves the guard off; the function is exported and tested so 2.3 can switch it on when a playthrough starts.

Top-bar figures: render the content dash (`–`) until 2.1 supplies `derive`.

## Verification

**Commands:**
- `npm test` -- expected: all tests pass (lint tests may fail locally on this machine because Smart App Control blocks `biome.exe`; CI is the check)
- `npm run build` -- expected: type check and build pass
- CI "Lint, test and build" on the PR -- expected: green

**Manual checks (if no CLI):**
- `npm run dev`, window ≥ 1280 px: frame visible with tokens applied; < 1280 px: desktop notice only.
