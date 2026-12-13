---
title: 'Test: coverage measurement with a floor for the engine'
type: 'chore'
created: '2026-12-13'
status: 'done'
route: 'dispatch'
baseline_commit: '69bfe64129961b385138277ff377411f016443b8'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The sensor's criterion 3 asks for automated tests "som tester meningsfull logikk". The suite has some 1900 tests, but nothing shows how much of the code they reach. Trond's plan (`a-pluss-plan-2026-12-12.md` on `origin/docs/a-pluss-plan`, prompt 1, part D, item 1) asks for coverage figures, a floor for `src/engine`, CI that enforces it, and the figures in the README.

**Approach:** Add `@vitest/coverage-v8` at the installed vitest version, an `npm run coverage` script, and coverage config in the existing vitest config. Measure, then set thresholds for `src/engine/**` only, a few points below today. CI runs `npm run coverage` in place of `npm test`, so the tests still run once. The README gets the command and one sentence with the figures.

## Boundaries & Constraints

**Always:**
- One test run in CI, not two.
- Thresholds only for `src/engine/**`.
- README: only the command line and one sentence after the CI paragraph (story 6.6 rewrites it).

**Never:**
- No change to app code, `simulation-rules.md`, `prd.md` or `02. Arkiv/`.
- Not D3 (skipped e2e tests) or D4 (version bump, story 6.6).

</frozen-after-approval>

## Code Map

- `app/package.json` -- `scripts`, `devDependencies`; vitest 5.0.5 installed, so `@vitest/coverage-v8@5.0.5`.
- `app/vite.config.ts` `test` -- the vitest config; add `coverage` next to `include`/`exclude`.
- `.github/workflows/ci.yml` job `app` -- `npm test` step and the header comment.
- `README.md` "Run locally" -- command block and the CI paragraph after it.
- Root `.gitignore` already has `coverage/`; `app/biome.jsonc` already ignores `!coverage`.
- No test reads `scripts.test` or `ci.yml` (`lint.test.ts` reads only `scripts.lint`/`format`).

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `package-lock.json`: the devDependency via npm, and `"coverage": "vitest run --coverage"`.
- [x] `vite.config.ts`: v8; include `src/**`, `api/**`; exclude tests, `*.fixture.ts`, `*.d.ts`, CSS, `eval/**`; reporters `text-summary`, `html` into `coverage/`; thresholds for `src/engine/**`.
- [x] `ci.yml`: the step and the header comment.
- [x] `README.md`: the command and the figures.

**Acceptance Criteria:**
- Given a clean checkout, when `npm run coverage` runs, then all tests pass and a summary plus `coverage/index.html` appear.
- Given engine coverage below a threshold, when `npm run coverage` runs, then it exits non-zero.
- Given a pull request, when CI runs, then the job `app` runs the tests once, with coverage.

## Implementation Notes

- Measured 2026-12-13 on `69bfe64` with the config: whole app 89.21 % lines, 88.34 % statements, 85.02 % branches, 93.19 % functions. `src/engine/**`: 99.55 % lines, 99.00 % statements, 96.82 % branches, 100 % functions.
- Thresholds 3 points below, rounded down: lines 96, statements 96, branches 93, functions 97. Checked: with branches set to 99, `vitest run src/engine --coverage` exits 1.
- Coverage about doubles test time (`app.run.test.ts`: 22 s to 41 s alone). Locally, 2 of 5 full runs (other test runs in parallel) failed one slow jsdom test, a different one each time (`app.run.test.ts` timed out at 20 s; `a11y.test.ts` takes 3–4 s alone); the other runs passed with the same figures.
- `api/adviser/index.js` and `status.js` show 0 %: six-line wrappers around `api/_lib/adviser.js`, which is tested.

## Verification

**Commands:**
- `npx tsc --noEmit`, `npm test`, `npm run coverage`, `npm run lint`, `npm run build`, `npm run check:bundle` -- expected: all pass.
