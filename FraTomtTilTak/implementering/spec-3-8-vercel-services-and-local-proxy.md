---
title: 'Story 3.8: Vercel services and local proxy'
type: 'chore'
created: '2026-12-06'
status: 'done'
baseline_commit: 'ca9c6ec24146c82b6f9fca3a2c7198f02927cc1a'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 3.7 built the functions in `app/api/`, and `.env.example`, `vercel.json` and the client's status fallback exist. But nothing pins the deploy shape. A future `rewrites` entry, a second handler or an env file committed by mistake would pass CI, and nothing checks the built bundle for the key or the SDK. The README does not say how to run the game live locally, and it names the wrong model.

**Approach:** Add tests that lock the deploy shape and the env files, and add a bundle scan that runs in CI after the build. Document the two local paths (`npm run dev` with prepared answers, `vercel dev` live), and add the deploy checks to the manual test plan. The Vercel dashboard is set by hand and is not touched by code.

## Decision (Elisabeth, 2026-12-06)

- **Key per environment:** `FTTT_API_KEY` is set in Vercel **Preview only**. `vercel dev` and PR previews are live, and Production runs on prepared answers until the live check in story 3.9. Elisabeth sets it in the dashboard by hand. The README states this.

## Boundaries & Constraints

**Always:**
- `vercel.json` keeps only `$schema`, `framework`, `installCommand`, `buildCommand` and `outputDirectory`. A test fails on `rewrites`, `routes`, `functions`, `builds`, `services` or any other key.
- `api/adviser/index.js` exports exactly `POST`, and `api/adviser/status.js` exports exactly `GET`. Vercel answers 405 for the other methods.
- `.env.example` has `FTTT_API_KEY=` with no value and no other variable. The root `.gitignore` ignores `.env`, `.env.local` and `.env.preview.local`, and keeps `.env.example`.
- The bundle scan (`app/scripts/check-bundle.mjs`, `npm run check:bundle`) reads every file in `dist/`. It fails on `FTTT_API_KEY`, `sk-ant-`, `@anthropic-ai/sdk`, `api.anthropic.com` or `process.env`, names the file and pattern, and exits non-zero. It also fails if `dist/` is missing. CI runs it after `npm run build`.
- The README gets a "Kjøre lokalt" section:
  - `npm run dev` gives prepared answers, because Vite does not run `api/`.
  - `npx vercel link`, then `npx vercel env pull .env.local --environment=preview`, then `npx vercel dev` gives `live: true`. The Root Directory is `FraTomtTilTak/app`.
  - The model name is corrected to `claude-haiku-5-5`.
- `app/docs/manual-test-plan.md` gets a "Deploy and local adviser (story 3.8)" section with these rows:
  - A no-key deploy: the game runs, and `GET /api/adviser/status` gives `{"live":false}`.
  - `POST /api/adviser` without a key gives 503.
  - `GET /api/adviser` gives 405.
  - `vercel dev` with the pulled key gives `{"live":true}`.
  - `npm run dev`: the status route returns HTML, and the game shows no error.

**Never:**
- No new runtime dependency, and no `vercel` package in `package.json` (use `npx vercel`).
- No change to `api/` behaviour, `src/ai/` or the client, and no live call with a real key. That is story 3.9.
- Code never reads or writes a real key, and nothing touches the Vercel project settings.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Clean config | today's `vercel.json` | deploy-shape test passes | N/A |
| Rewrite added | `vercel.json` with `"rewrites": []` | test fails, naming the key | N/A |
| Extra handler | `export function GET` in `index.js` | test fails | N/A |
| Value in example | `FTTT_API_KEY=abc` | env test fails | N/A |
| Clean bundle | `dist/` after `npm run build` | `check:bundle` exits 0 | N/A |
| Leaked key name | a `dist/` file containing `FTTT_API_KEY` | exits 1, names file and pattern | N/A |
| No build | `dist/` missing | exits 1 with "run npm run build first" | N/A |

</frozen-after-approval>

## Code Map

- `FraTomtTilTak/app/vercel.json` -- 5 keys today, no rewrites. Read only.
- `FraTomtTilTak/app/api/adviser/index.js` (exports `POST`), `api/adviser/status.js` (exports `GET`) -- import them in the test with `await import(...)` and check `Object.keys`.
- `FraTomtTilTak/app/.env.example` -- already correct. Pin it with a test.
- `.gitignore` (repo root, l. 41–45) -- `.env`, `.env.*`, `!.env.example`. Test it by reading the file and checking the patterns, or with `git check-ignore -q`.
- `FraTomtTilTak/app/vite.config.ts` -- the test `include` already has `api/**/*.test.js`. Put the new test at `api/deploy.test.js` (plain JS, like the other api tests).
- `FraTomtTilTak/app/src/ai/ask.ts` `readLive` (l. 64) and `ask.test.ts` l. 87 -- the HTML fallback is already handled and tested. Do not change them.
- `FraTomtTilTak/app/src/ai/secrets.test.ts` -- the source scan. The bundle scan covers the built output and reuses its patterns.
- `.github/workflows/ci.yml` -- add `- run: npm run check:bundle` after `npm run build`.
- `README.md` l. 60 says `claude-sonnet-5-5`, but the server uses `claude-haiku-5-5` (`api/_lib/adviser.js`). Line 62 is about previews. Update it to match the decision.
- Biome lints `scripts/*.mjs` and `api/*.js`: follow `biome.jsonc` and the style of `api/_lib/*.js`.

## Tasks & Acceptance

**Execution:**
- [x] `FraTomtTilTak/app/api/deploy.test.js` -- deploy shape, handler exports, `.env.example` and `.gitignore` (matrix rows 1–4).
- [x] `FraTomtTilTak/app/scripts/check-bundle.mjs` + `package.json` script `check:bundle` -- the bundle scan.
- [x] `FraTomtTilTak/app/api/checkBundle.test.js` -- runs the scan's exported `scan(dir)` on temp folders for matrix rows 5–7.
- [x] `.github/workflows/ci.yml` -- the `check:bundle` step.
- [x] `README.md` -- "Kjøre lokalt", the model name, the key per environment.
- [x] `FraTomtTilTak/app/docs/manual-test-plan.md` -- the 3.8 section.

**Acceptance Criteria:**
- Given `npm test`, `npm run build`, `npm run check:bundle` and `npm run lint` in `FraTomtTilTak/app`, then all pass. Lint may fail locally only on the known CRLF working copies.

## Implementation Notes

- Built on `feat/3-8-vercel-services` from main (`ca9c6ec`, after PR #53).
- **Deviation from the Code Map and Tasks:** the tests are `api/_lib/deploy.test.js` and `api/_lib/checkBundle.test.js`, not `api/*.test.js`. Vercel turns every file under `api/` outside `_lib` into a function (AD-13: helpers and tests sit in `api/_lib`), so a test there would deploy as a handler and fail the two-routes test.
- Beyond the spec, a test checks that the only function files under `api/` are `adviser/index.js` and `adviser/status.js`. The README's architecture table row `app/server` was corrected to `app/api`.
- The epic 3 context: the recompile in the abandoned 3.3 branch had dropped requirements (determinism, closeness figures, worked examples as tests, client-side fallback, the SDK name). During review the compiled-on-main version was restored, with a status line and the two planning updates added.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | verification-gap, edge, blind | The `.gitignore` test checks text only: wrong order, `!*.local` or a nested `.gitignore` pass | medium | patch | The test reads only the root file and matches lines. Replaced by `git check-ignore`. |
| 2 | edge, blind | An empty `dist/` is reported clean | low | patch | `scan` only checks that the folder exists. Trivial guard plus a test. |
| 3 | edge | The CLI main guard is false through a symlink or junction, so it exits 0 without scanning | medium | patch | URL equality on unresolved paths; a silent pass defeats the check. `realpathSync`. |
| 4 | edge, blind | The missing-dist test uses a fixed temp path | low | patch | `tmpdir()/fttt-no-such-dist` can exist from an aborted run. |
| 5 | blind | Vercel deploys main without the scan while CI can be red (no branch protection, retro A6) | medium | patch | Vercel runs only `buildCommand`. It now runs `npm run build && npm run check:bundle`. |
| 6 | blind | Manual rows 1–3 need the no-key Production deploy, and no row checks that a preview is live | low | patch | Production exists only after merge under the Preview-only decision. |
| 7 | blind, edge, verification-gap | The spec names `api/*.test.js` but the tests are in `api/_lib/` | low | reject | The fix is to edit this spec. The deviation is correct and is recorded in Implementation Notes. |
| 8 | blind | Epic context lost requirements in the rewrite | medium | patch | Confirmed against `ca9c6ec`. Restored (see Implementation Notes). |
| 9 | blind | `process.env` may give false hits from dependencies | low | reject | Today's `dist/` is clean, and the pattern is required by the spec; a hit names the file, so it is easy to judge. |
| 10 | blind | Only `FTTT_API_KEY` is tested through the CLI exit code | low | reject | Every pattern goes through the same `scan`, which is tested per pattern. The CLI path is shared. |
| 11 | blind | The spec and sprint status disagree (`in-review` vs `in-progress`) | false | reject | Sprint status syncs to `review` at presentation. |
| 12 | blind | `vercel link` and `vercel dev` from `FraTomtTilTak/app` may fail with Root Directory set ("path does not exist") | maybe-false | defer | Needs a real run of `npx vercel dev` against the linked project. Manual row 3.8 "vercel dev" will settle it. |
| 13 | blind | The I/O matrix lacks `.gitignore` and `sk-ant-` rows | low | reject | The fix edits this spec. Both are covered by tests. |
| 14 | blind | The bundle patterns are not shared with `secrets.test.ts` | low | reject | Different targets: `VITE_` names do not survive Vite's build, so the bundle needs other patterns. |
| 15 | edge | A symlinked directory in `dist/` crashes the scan | low | reject | Vite writes no symlinks to `dist/`; a crash fails CI loudly. |
| 16 | edge | `.gz`/`.br` assets are not decompressed | low | reject | The build writes no precompressed files. |
| 17 | edge | A README or `.d.ts` under `api/` fails the two-routes test | low | reject | A loud failure, and the right prompt to put the file in `_lib`. |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test && npm run build && npm run check:bundle` -- expected: all pass.

**Manual checks:**
- Elisabeth runs the 3.8 rows in `manual-test-plan.md` on the PR's preview deploy and with `vercel dev`.
