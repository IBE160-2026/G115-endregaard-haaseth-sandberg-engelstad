---
title: 'Story 1.10: Seeded table and purity checks'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '73f8abf16a1eeccd51f432c48b867dec3a3b82bb'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Nothing yet fixes the random numbers before play, so a later rule could draw inside a decision and let a choice shift the stream. Nothing yet stops engine code from using effects, or code from importing against the spine's arrows.

**Approach:** Add `src/engine/draws.ts` with the v0.5 mulberry32 and `drawAll(seed)`, which returns the 17 slots of R15 in order. Add two scans as tests: purity over `src/engine`, and the spine's import arrows over `src` and `api`. Make the existing code pass the arrow scan.

## Boundaries & Constraints

**Always:**
- mulberry32 exactly as in v0.5 (`git show v0.5:ByggAPP/src/engine/game.ts`, `rand`, seeded with `seed >>> 0`), so seed 115 gives example (i).
- `drawAll(seed)` draws all 17 slots once, in R15 order: deviation 0–4, known risks 5–8, reliability 9–14, opportunity 15–16. It returns a frozen `Draws` value. Named slot ranges are exported so rules never use a bare index.
- Purity scan: every non-test `.ts` file under `src/engine` fails on DOM globals (`document`, `window`, `navigator`, `HTMLElement`), `three`, `fetch`, `Date`, `Math.random`, `localStorage`, `process`, or an import from `ui`, `ai` or `content`.
- Arrow scan, per the spine diagram: `engine` → `engine` only. `content` → `content`, `engine`. `ai` → `ai`, `content`, `engine`. `ui`, `main.ts` and the root view files (`landing*.ts`) → anything in `src`. Non-test `api` files → `api` only. No file anywhere imports from `02. Arkiv`. No non-parked file imports a parked file (the `parked` list in `vite.config.ts`, deferred from story 1.6).
- Scans skip `*.test.ts`/`*.test.js` (the data tests in story 1.9 import planning docs by design) and the parked files.
- Each scan's checker is a pure function, tested on planted bad snippets, so a scan that matches nothing cannot pass silently.
- **Decision (existing violation):** `content/adviser.ts` imports `type FallbackReason` from `ai/ask.ts`, which is content → ai. Move the type into `content/adviser.ts` and have `ai/ask.ts` import it from there (ai → content is allowed). Behaviour does not change.

**Never:**
- No rule functions (R16 onward) and no worked-example tests (story 1.11).
- No change to the slot order, no new slots, and no change to planning documents.
- No edits to parked files.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Example (i) | `drawAll(115)` | 0.2682, 0.9728, 0.9265, 0.2672, 0.5870, 0.6846, 0.0470, 0.4766, 0.7998, 0.7585, 0.5543, 0.6627, 0.6074, 0.7396, 0.6515, 0.5104, 0.4384 (4 decimals) | N/A |
| Repeatable | `drawAll(115)` twice | identical values | N/A |
| Frozen | writing to a slot | throws in strict mode | N/A |
| Purity hit | snippet with `Math.random()` or `from '../ui/x'` in engine | checker reports file and rule | test fails |
| Arrow hit | `content` importing `../ai/x`, `api` importing `../../src/x`, any `02. Arkiv` path | checker reports it | test fails |

</frozen-after-approval>

## Code Map

- `FraTomtTilTak/app/src/engine/draws.ts`, `draws.test.ts` -- new.
- `FraTomtTilTak/app/src/engine/purity.test.ts` -- new; purity checker plus scan of `src/engine` via `import.meta.glob(['./**/*.ts', '!./**/*.test.ts'], { query: '?raw', import: 'default', eager: true })`, the pattern in `src/ai/secrets.test.ts`.
- `FraTomtTilTak/app/src/architecture.test.ts` -- new; arrow checker plus scan of `src/**/*.ts` and `../api/**/*.js`, skipping tests and `parked` (import it from `../vite.config`, as `src/parked.test.ts` does).
- `FraTomtTilTak/app/src/content/adviser.ts:2`, `src/ai/ask.ts:19` -- move `FallbackReason` (the Decision above).
- `FraTomtTilTak/app/src/engine/data/params.ts` -- story 1.9; reuse nothing, but it must pass the purity scan.
- `FraTomtTilTak/planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md` -- R15 (slot order) and example (i) (values). Read only.
- `FraTomtTilTak/implementering/deferred-work.md` -- the story 1.6 entry on parked imports and the story 1.9 entry on skipping `*.test.ts` are both closed by this story; note it in Implementation Notes, do not edit old entries.

## Tasks & Acceptance

**Execution:**
- [x] `FraTomtTilTak/app/src/engine/draws.ts` -- `mulberry32`, `drawAll`, `Draws`, slot ranges, doc comments starting with R15 / AD-2.
- [x] `FraTomtTilTak/app/src/engine/draws.test.ts` -- matrix rows 1–3, slot count 17, all values in [0, 1).
- [x] `FraTomtTilTak/app/src/engine/purity.test.ts` -- checker, planted-snippet tests, scan of real files (and a count > 0).
- [x] `FraTomtTilTak/app/src/architecture.test.ts` -- checker, planted-snippet tests, scan of real files (and a count > 0).
- [x] `FraTomtTilTak/app/src/content/adviser.ts`, `src/ai/ask.ts` -- move `FallbackReason`.
- [x] `FraTomtTilTak/G115_Changelog.md`, `FraTomtTilTak/implementering/sprint-status.yaml` -- changelog entry; 1-10 to `review`.

**Acceptance Criteria:**
- Given the code on this branch, when both scans run, then they pass, and they fail if any planted snippet is added to a real file.
- Given the whole app, when `npm test` and `npm run build` run, then all pass; `npm run lint` passes in an LF checkout (Windows CRLF is a known separate issue).

## Implementation Notes

- After review: the scan helpers (`codeOnly`, `specifiers`, `resolve`, `computedImport`) moved to `FraTomtTilTak/app/test/scan.ts` (outside `src`, so not app code); the earlier note about duplicating them no longer holds. Lint `noTemplateCurlyInString` is ignored, with a reason, on the five planted template snippets.
- Implemented directly in the session. New: `src/engine/draws.ts`, `draws.test.ts`, `purity.test.ts`, `src/architecture.test.ts`. Changed: `FallbackReason` moved from `src/ai/ask.ts` to `src/content/adviser.ts` (`ask.ts` re-exports it).
- The arrow scan found one more import the spine does not draw: `src/version.ts` reads `../package.json`. Added a `root` layer (files at the app root) that only the view may import; engine importing it, or anything importing outside the app, still fails.
- Both scans were checked on real files: a `content → ai` import in `content/adviser.ts` and `Math.random` in `engine/draws.ts` each turned the scan red, and were reverted.
- Closes two deferred entries: parked-file imports (story 1.6) and skipping `*.test.ts` in the purity scan (story 1.9).
- Scan helpers (`specifiers`, `resolve`) are duplicated in the two test files instead of shared, so neither test file imports the other and no test helper lands in `src`.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | blind, edge, verification-gap | `codeOnly` stripped comments before strings, so `'a//b'` or `'a/*b'` hid the code after it, and `${…}` code in templates was never scanned | medium | patch | Replaced by a one-pass scanner that keeps `${…}` code; planted cases for both now fail as they should, and a real `Date.now()` in a template turned the scan red |
| 2 | blind, edge | `resolve` ignored `..` above the app, so `../../../package.json` from `src/ui` landed on the app's package.json | medium | patch | Underflow now gives `<outside>/…`, reported as outside the layers; planted cases added. Blind's example from `src/engine` was itself correct (it is the app root) |
| 3 | blind, edge, verification-gap | Dynamic `import()` with a template or variable path got past both scans | low | patch | A computed path is now a violation; a fixed backtick path is read as a specifier |
| 4 | blind, edge | Purity list missed `performance`, `crypto`, timers, `globalThis`/`self` | medium | patch | Added to the AD-1 list with planted cases |
| 5 | blind | The two `specifiers` copies had already drifted (`?query`) | low | patch | One copy in `app/test/scan.ts`, imported by both scans |
| 6 | blind, edge | Other extensions (`.tsx`, `.mts`, `.mjs`, `.cjs`) were never scanned | low | patch | Globs widened in both scans |
| 7 | blind | Test files skipped entirely, so the archive ban did not cover them | low | patch | New test reads real import lines in every test file |
| 8 | blind | Nothing proved the parked filter matched | low | patch | New test: every parked source path is among the scanned keys |
| 9 | blind, edge | Any new `src/` file or folder silently got view rights, against the spec's list | medium | patch | View is now an explicit list (ui/, main, landing*, version, node.d.ts, styles.css); a file in no layer fails |
| 10 | blind, edge | Seed `NaN`, 2^32, negatives and fractions collided with other seeds | medium | patch | `drawAll` throws `RangeError` outside integers 0 to 2^32 − 1; tested |
| 11 | blind | `slots()` returned a mutable copy | low | patch | Frozen; tested |
| 12 | blind | `DRAW_COUNT` tied to the opportunity group | low | patch | Now the max end over all groups |
| 13 | edge | Engine import of `'.'`/`'..'` resolving to `src/engine` was a false failure | low | patch | `inEngine` accepts the folder itself; tested |
| 14 | edge | `slots()` on a table shorter than DRAW_COUNT returns fewer values | low | reject | Tables come from `drawAll`, which always has 17; a guard would only cover a state no code produces |
| 15 | edge | Root-absolute (`/src/…`) or package imports from content/ai bypass the arrows | low | reject | No such import exists or is configured; packages are allowed outside the engine by the spine |
| 16 | blind | Spec AC says all tests pass, Verification expects two Windows failures | low | reject | Fix is a spec edit; PR #23 removes the Windows failures |
| 17 | blind | Changelog says parked files are scanned | low | patch | Reworded: parked imports are checked, parked files are skipped as sources |
## Verification

**Commands:**
- `npm test` (in `FraTomtTilTak/app`) -- expected: all pass except the two known Windows path tests in `src/lint.test.ts`
- `npm run build` -- expected: success
- `npx biome check --error-on-warnings src` -- expected: no findings in the new files
