---
title: 'Story 1.7: Linter and formatter'
type: 'chore'
created: '2026-11-29'
status: 'done'
baseline_commit: '2556c88cda314d63b9fae8257413a67f91eeb741'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `FraTomtTilTak/app` has no linter or formatter, so four people write four styles and reviews drift into whitespace and quotes. Parallel work on epic 2–3 is about to start, so this is the last cheap moment for a repo-wide reformat.

**Approach:** Add Biome (pinned exactly) as the one tool for lint and format, configured in `FraTomtTilTak/app/biome.jsonc` to match today's dominant style. Add `npm run lint` and `npm run format`, run the one-time reformat in this pull request, fix the few real lint findings, and leave the parked files out the same way tsconfig and Vitest do.

## Boundaries & Constraints

**Always:**
- `npm run lint`, `npm run format`, `npm test` and `npm run build` pass in `FraTomtTilTak/app`; `npm run lint` exits non-zero on any error **or warning** (`--error-on-warnings`), so story 1.8's CI sees every breach.
- Style decisions (picked to minimise churn): 2-space indent, line width 120, single quotes, semicolons, trailing commas `all`, arrow parentheses `asNeeded`. Biome `recommended` lint rules, except `style/noNonNullAssertion` off (the code uses `!` on DOM queries under `strict`).
- The parked list from story 1.6 is excluded in `biome.jsonc` too, in one commented block; `src/parked.test.ts` checks it equals `parked` in `vite.config.ts`.
- Also excluded, each with a one-line reason: `src/styles.css` (v0.5 CSS, not imported anywhere, replaced in story 2.2), `assets/spill/` (Oskar's static prototype), `index.html`, `package-lock.json`, `dist/`.
- The reformat commit holds only formatter output; lint fixes and config sit in their own commits, so the PR stays reviewable.
- Code and comments in English.

**Never:**
- No ESLint, Prettier or `typescript-eslint` (its peer range is `typescript <6.1`; the app is on 7.0.2).
- No import sorting (Biome `assist` off), no CI workflow (story 1.8), no numeric-literal rule.
- No behaviour changes: lint fixes are local rewrites only. No edits to parked files, `src/styles.css`, `assets/spill/`, `02. Arkiv/`, `vercel.json` or the `package.json` version.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Clean repo | `npm run lint` after this PR | Exit 0, no diagnostics | N/A |
| Style slip | A file with double quotes or 4-space indent | `npm run lint` fails naming the file; `npm run format` rewrites it | N/A |
| Rule breach | e.g. `arr.forEach(x => x.y())` returning a value | `npm run lint` fails with `useIterableCallbackReturn` | N/A |
| Parked file | Any of the 7 parked files | Not linted, not formatted | N/A |
| Park list drift | A file removed from `parked` but not from `biome.jsonc` | `src/parked.test.ts` fails | N/A |

</frozen-after-approval>

## Code Map

- `FraTomtTilTak/app/package.json` -- add `@biomejs/biome` `2.6.9` as an exact devDependency (`npm i -D -E`); scripts `"lint": "biome check --error-on-warnings ."`, `"format": "biome format --write ."`. `build`/`test` unchanged.
- `FraTomtTilTak/app/biome.jsonc` -- new. `files.includes` starts with `"**"` then `!`-negations; `vcs` off (the `.gitignore` is at the repo root). Biome reads `tsconfig.json` as JSONC.
- `FraTomtTilTak/app/vite.config.ts:3-15` -- `parked` list; comment says "keep in step with tsconfig.json" -- add `biome.jsonc`.
- `FraTomtTilTak/app/tsconfig.json` -- same comment update only.
- `FraTomtTilTak/app/src/parked.test.ts` -- reads `../tsconfig.json?raw` and strips `//` lines; add a second case reading `../biome.jsonc?raw` and comparing the `!`-entries that match parked paths to `parked`.
- Lint findings outside parked files (Biome 2.6.9 dry run): `src/landing.ts:246,252` `forEach` arrow returns a value -- wrap body in braces; `api/_lib/prompt.js:29` `const escape` shadows the global -- rename (e.g. `escapeAngles`) with its call sites. Every other finding is in parked files, `styles.css`, or `noNonNullAssertion`.
- Dry-run churn at these settings: about 17 files, mostly `src/landing3d.ts`, `src/landing.ts`, `src/ai/ask.test.ts`.
- `assets/icons/generate.mjs` -- included (a node script developers run); check it after format.
- `README.md:30-32` -- command list; add `npm run lint` and `npm run format`.

## Tasks & Acceptance

**Execution:**
- [x] `FraTomtTilTak/app/package.json`, `package-lock.json` -- install Biome exactly, add both scripts -- one tool, pinned because Biome's output can change between versions.
- [x] `FraTomtTilTak/app/biome.jsonc` -- formatter, linter and exclusions as in Boundaries -- the shared style.
- [x] `vite.config.ts`, `tsconfig.json`, `src/parked.test.ts` -- comments and drift check for the third park list -- AC "parked files are left out".
- [x] `src/landing.ts`, `api/_lib/prompt.js` -- fix the lint findings -- lint must pass.
- [ ] Run `npm run format` and commit its output alone -- AC "one-time reformat in this PR alone".
- [x] `FraTomtTilTak/app/src/lint.test.ts` (+ a minimal `.d.ts` shim for the one `node:child_process` function it uses; no `@types/node`) -- run `node_modules/.bin/biome` with `--stdin-file-path` on small fixtures: clean code passes, double quotes fail, a value-returning `forEach` fails `useIterableCallbackReturn`, and a parked path is ignored -- covers the I/O matrix (the drift row is the `parked.test.ts` case).
- [x] `README.md` -- list the two commands.

**Acceptance Criteria:**
- Given `FraTomtTilTak/app`, when `npm run lint` and `npm run format` run, then lint reports breaches, format rewrites files, and both pass on the repo.
- Given the pull request, when its commits are read, then one commit holds the reformat and nothing else, and no parked file appears in the diff.
- Given `npm test` and `npm run build`, when run after the reformat, then both pass.

## Implementation Notes

- The human asked for no commits or pushes until they approve the changes. Leave everything uncommitted; the commit split (config, lint fixes, reformat alone) is done at commit time.
- Deviations from the plan, found during implementation:
  - **SVG icons:** Biome also lints `assets/icons/**/*.svg` (`noSvgWithoutTitle`). They are output of `generate.mjs`, so they are excluded.
  - **Preset:** `"preset": "recommended"` replaces `recommended: true`, which is deprecated in 2.6.9 and warns.
  - **Test method:** `--stdin-file-path` reports no lint results in 2.6.9. `lint.test.ts` therefore writes fixtures and a copy of `biome.jsonc` into a temp project, and the shim covers `node:fs`, `node:os`, `node:url` and `process.execPath` too.
  - **`generate.mjs`:** it also got two lint fixes, so it belongs in the lint-fix commit, not the reformat commit.
- `epic-1-context.md` was regenerated by the workflow but restored to `main`'s version: the group's hand-kept file held phase status and decisions that the regenerated one lost.
- Not committed: `src/landing.ts`, `api/_lib/prompt.js` and `generate.mjs` mix lint fixes and reformat, so the reformat-only commit needs `git add -p`, or the format run has to be redone on top of a lint-fix commit.

## Spec Change Log

## Review Triage Log

| # | Source | Finding | Verdict | Evidence / route |
|---|---|---|---|---|
| 1 | BH, ECH, VG | `lint.test.ts` uses `URL.pathname` and `.bin/biome`, which breaks on Windows or in paths with spaces | medium | Real: `.pathname` keeps `%20`, and npm writes `.cmd` shims on Windows. Patch: run node with Biome's JS launcher through `fileURLToPath`. |
| 2 | VG | Nothing tests that warnings fail lint, and the test does not use the `package.json` script | medium | Reviewer showed exit 0 without the flag on an unused import. Patch: build args from `scripts.lint`, add a `noUnusedImports` case. |
| 3 | BH, ECH | A spawn failure (`status: null`) passes `not.toBe(0)`; no timeout | medium | Real. Patch: assert `error` is undefined, `toBe(1)`, `timeout`. |
| 4 | BH | The I/O row "Style slip": nothing tests that format rewrites the file | medium | Real: matrix row not covered. Patch: add a format case. |
| 5 | BH | The quotes and indent cases only check the file name | low | Real, direct fix. Patch: assert the formatter diagnostic. |
| 6 | BH, ECH | `mkdirSync` slice when the path has no `/` | low | Real but no current fixture triggers it; direct fix. Patch. |
| 7 | ECH, BH | `.vercel/` or `coverage/` inside `app/` makes lint fail | medium | Reviewer verified with a probe; `vcs` is off. Patch: add both exclusions. |
| 8 | BH | The parked comment in `biome.jsonc` does not name `tsconfig.json`; un-parking is not mentioned | low | Real, comment-only. Patch. |
| 9 | BH | "Checked 2 files" is brittle | low | It counts the copied `biome.jsonc`. Patch: comment. |
| 10 | BH, ECH | The `epic-1-context.md` rewrite loses group-kept content | medium | True: phase status, v0.5 list and decisions were dropped. Fixed by restoring `main`'s version; not part of this PR. |
| 11 | BH, ECH | `node.d.ts` makes `node:` types visible to browser code | low | True, but unlikely, and Vite still flags `node:` imports in the browser build. Rejected: the fix needs a separate tsconfig or scan. The import scan in story 1.10 covers it. |
| 12 | ECH | The drift test breaks on inline or block comments in `biome.jsonc` | low | The test fails loudly, which is correct, and no such comment exists. Rejected. |
| 13 | BH, ECH | Glob negations of parked files are not checked | low | Hypothetical; all parked entries are exact paths. Rejected. |
| 14 | BH | Only one parked file is tested for "ignored" | low | One case proves the mechanism; the drift test covers the list. Rejected. |
| 15 | BH, ECH | The spec does not match the build (stdin test, shim scope, `generate.mjs` fixes) | n/a | The fix would edit the spec, so rejected; the deviations are recorded in Implementation Notes. |
| 16 | BH | `sprint-status` says `in-progress` while the spec says `in-review` | false | Sprint status is synced when the story is presented. |
| 17 | ECH | The working tree mixes the reformat with other changes | false | Nothing is committed yet, by the human's request; the split happens at commit time (see Implementation Notes). |
| 18 | BH | No editor setup (Biome extension, format on save) | low | `.vscode/` is in the root `.gitignore`, so the fix means changing ignore rules. Outside the intent ("one lint and format setup"). Rejected; raised with the human. |

## Design Notes

The story asked to check Biome against TypeScript 7 before choosing. Biome 2.6.9 parses every file under `src/` and `api/` with no syntax errors, because it ships its own parser and does not call the TypeScript API. `typescript-eslint` 8.74.0 declares `typescript >=4.8.4 <6.1.0`, so it is ruled out.

Line width 120 was chosen because the code already runs long: 207 of 4,553 lines exceed 120, and 100 or 80 would rewrap far more. Formatting `styles.css` would add about 2,600 lines of churn to a dead file that story 2.2 replaces, so it is left out with a reason in the config.

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm run lint` -- expected: exit 0, no diagnostics.
- `cd FraTomtTilTak/app && npm run format && git status --short` -- expected: no changes after the reformat commit.
- `cd FraTomtTilTak/app && npm test && npm run build` -- expected: both pass.
- `git diff --name-only main... | grep -E 'view3d|gantt|scene/|styles.css|assets/spill'` -- expected: no output.
- Put `const a = "x"` in a scratch `src/tmp.ts`, run `npm run lint` -- expected: fails; delete the file.
