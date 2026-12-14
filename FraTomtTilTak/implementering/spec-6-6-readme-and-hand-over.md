---
title: 'README and hand-over, story 6.6'
type: 'chore'
created: '2026-12-14'
status: 'done'
baseline_commit: '189436823f1e2c45f72141d07b43941a1d55734c'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The root README still says "the new app is not built yet", so an examiner cannot tell what exists or how to run it. PRD §13 does not say where each item is built, `G115_Changelog.md` stops at 2026-11-30 under the old project name, and the app is still version 0.5.0.

**Approach:** Rewrite the README's status, run and folder sections to match the build. Add a "Built in" column to PRD §13. Scan the repo and its history for keys. Set the version to 0.9.0 with one changelog entry for the work since 2026-11-30. Decisions (Oskar, 2026-12-09): 6.6 is its own small story; 0.9.0 now, 1.0.0 at hand-in. This PR merges with 6-6 at `review`. After the merge, Oskar follows the README on his work PC (a clean machine, no key); a later small PR records that run and sets 6-6 done. Oskar is in the group, so the "person outside the group" part of the story is not met by that run, and the record says so.

**Decisions (Oskar, 2026-12-14), these replace the 2026-12-09 decisions where they differ:**
1. Scope: update the facts (key in Production *and* Preview, story 5.6 and 6.3 done), and add to the README a screenshot, a short play guide, links to the process evidence (specs, retros, sprint status, `G115_Dilemmas.md`, `.logs/`, manual test plan, adviser eval, performance sheet) and two or three concrete review examples. Fix the architecture spine: AD-13 (Sonnet 5.5), AD-15 (orbit, zoom and pick in `View3d`), AD-19 (`e2e/` as a fourth layer) and Deferred (the AI's own plan is built).
2. Version 1.0.0 now; this PR is the hand-in version, with one changelog entry.
3. A named person outside the group follows the README on a clean machine with no key before hand-in. This PR merges with 6-6 at `review`; a later small PR records that run (name, machine, result) and sets 6-6 done.

## Boundaries & Constraints

**Always:** English, matching the README's current tone. Commands in the README are the scripts in `app/package.json`, and each one is run once before it is written down. Facts on keys stay as they are (Production only, a Secret; F-3 open).

**Never:** No code changes beyond the version and its test. No new tools (gitleaks is not installed; the scan uses `git grep`). No edits in `02. Arkiv/`.

</frozen-after-approval>

## Code Map

- `README.md` (root):
  - headings: The project, Status (l.19), With or without a live adviser (l.25), Run locally (l.38, with the Norwegian sub-heading «Kjøre lokalt»), Architecture at a glance (l.83, which says "being built"), Folder structure (l.116), Planning documents (l.130), Members;
  - Status line 21 says 6.3 and 6.6 are in progress, but 6.3 is done;
  - the CI paragraph (l.54) says `npm test`, but CI runs `npm run coverage` (#244);
  - the run block lacks `e2e`, `shot`, `preview`, `icons`, `eval:adviser` and `coverage`;
  - the folder list lacks `app/api`, `app/docs`, `app/e2e`, `app/eval`, `app/scripts`, `app/test` and `.github/`;
  - the `implementering/` line says "created as the work starts";
  - the key section (l.29–36 and 79) is already right: Production and Preview, as a Secret.
- `FraTomtTilTak/app/package.json`: its scripts are the source for the run block; `version` is 0.5.0.
- `FraTomtTilTak/app/src/version.test.ts` expects `0.5.0` and `v0.5`; `version.ts` derives `VERSION` from `package.json`.
- `FraTomtTilTak/app/docs/skjermbilder/2026-12-13/1440-*.png`: the existing screenshots (start, konsept, tidsplan, leggfrem, resultat). Reuse them; make no new ones.
- `FraTomtTilTak/G115_Changelog.md`: newest first (top entry: manual test round 4, 2026-12-14). Add one version entry at the top.
- `prd.md` §13 (l.631): the assignment table, with two columns. Take the main story per FR from the coverage table in `planlegging/epics.md`.
- `ARCHITECTURE-SPINE.md`:
  - AD-13 rule (l.132): still says `claude-haiku-5-5`, but `MODEL` in `api/_lib/adviser.js` is `claude-sonnet-5-5` (the decision table, l.218, is already right);
  - AD-15 rule (l.159): `View3d` in `ui/scene/sceneState.ts:227` now also has `canOrbit`, `orbit`, `zoom`, `orbitKey` and pick;
  - AD-19 rule (l.184): add `e2e/` (Playwright with axe) as a fourth layer;
  - Deferred (l.351).
- Retros: `implementering/epic-1-retro-2026-11-30.md` and `epic-3-retro-2026-12-07.md`. Review examples: the Review Triage Logs in `implementering/spec-*.md` (for example `spec-fix-final-code-points.md`).
- `implementering/sprint-status.yaml`: 6-6 is `in-progress`.

## Tasks & Acceptance

**Execution:**
- [x] `README.md`: fix Status, the run block (all `package.json` scripts), the CI paragraph (`npm run coverage`), the architecture header and the folder list. Add a screenshot (`1440-start.png` or `1440-tidsplan.png` from `app/docs/skjermbilder/2026-12-13/`), a play guide of at most eight lines, a "Process evidence" section with links, and two or three review examples from the Review Triage Logs. Every link opens a file that exists.
- [x] `ARCHITECTURE-SPINE.md`: fix AD-13, AD-15, AD-19 and Deferred as decided; mark each with *Revised 2026-12-14*.
- [x] `prd.md` §13: add the "Built in" column. Leave the FR mapping and `status: final` as they are.
- [x] Set version 1.0.0 in `package.json` (and the lockfile) and `version.test.ts` (`1.0.0`, `v1.0`), with one changelog entry for it.
- [x] Scan for secrets with `git grep` over the tree and over `git rev-list --all`. Record the command and the result in Implementation Notes.
- [x] `sprint-status.yaml`: move 6-6 to `review`.

**Acceptance Criteria:**
- Given the README, when a reader follows Run locally, then each listed command exists and has run once in this story without error.
- Given PRD §13, when each row is checked, then each FR exists in §4 and has a "Built in" entry.
- Given the repo and its history, when the scan runs, then no key is found.
- Given `npm test`, when it runs, then the version test passes.

## Implementation Notes

**Commands run once in this story (2026-12-14, worktree on `1894368` plus this change, Windows 11, Node 22, no `.env`, no key in the environment), from `FraTomtTilTak/app` after `npm ci`:**

| Script | Result |
|---|---|
| `npm install` | after review: succeeded; `package-lock.json` changed only by the version bump |
| `npm test` | 105 files, 1999 tests passed (version test included) |
| `npm run coverage` | passed; 89.34 % lines, 85.26 % branches for the whole app |
| `npm run lint` | 255 files, no errors or warnings (Biome ran; not blocked on this machine) |
| `npm run format` | 254 files, no changes |
| `npm run build` | passed |
| `npm run check:bundle` | `dist` clean (5 patterns) |
| `npm run dev` | served on 5173; `/` and `/?spill` gave 200; stopped |
| `npm run preview` | served `dist/` on 4173; `/` and `/?spill` gave 200; stopped |
| `npm run e2e` | 23 passed, 15 skipped (the phone-size skips in the specs). A first run under load from parallel jobs had 2 phone-size navigation timeouts in `smoke.spec.ts`; `smoke.spec.ts` alone then passed 6/6, and a second full run passed |
| `npm run shot` | 4 PNGs in `.shots/` (git-ignored) |
| `npm run icons` | 71 icons written; no change in git |
| `npm run eval:adviser` | no key: printed `NO_MODE_MESSAGE`, wrote no report, exit 0 |
| `npx playwright install chromium` | exit 0 (already installed); the README names it for a clean machine, as CI does |

**Secret scan.** `git grep -nE 'sk-ant-[A-Za-z0-9_-]{10,}'` over the tree, and the same over `git rev-list --all` (1284 commits). The only value found, in the tree and in history, is `sk-ant-api03-secret-do-not-print`: a fake key in `app/eval/report.test.js` (it checks that the report never prints the key), also quoted in two of Oskar's logs (`.logs/oskar-lia/969-…` and `973-…sensorvurdering-del-1.md`). No other `sk-ant-` value exists in any commit. Also checked: `(FTTT_API_KEY|ANTHROPIC_API_KEY)=` followed by a value, over all commits: none. The only `.env*` files ever committed are `.env.example` files, and every line added to them has an empty value. So no real key is found, but the Verification command as written gives output (the fake key) rather than none.

**Secret scan, as run after review (2026-12-14), from the worktree root:**
`git rev-list --all | xargs -n 100 git grep -hoE 'sk-ant-[A-Za-z0-9_-]{10,}|ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|vercel_[A-Za-z0-9]{20,}|(FTTT_API_KEY|ANTHROPIC_API_KEY|VERCEL_TOKEN)=[^ '"'"'"]{8,}' | sort | uniq -c` over 1300 commits: the only value is the fake test key `sk-ant-api03-secret-do-not-print` (657 hits across the commits). No real key.

**Verification after the review patches:** `npm run coverage` 1999 tests passed; `lint`, `build` and `check:bundle` exit 0; `npm run e2e` 23 passed, 15 skipped; all 34 relative links in the README resolve; `git diff --check` clean.

**Outside run, recorded after review (2026-12-14):** round R5 in the manual test plan (PR #270). Trond Skistad, who is not in the group, played two full playthroughs on Production (Vercel) with Chrome on an HP EliteBook and looked through the repository on GitHub. He did not run *Run locally* on his own machine, so that part of the story's second acceptance criterion (a clean machine with no key) is met only on Production, where the whole game ran. Oskar chose to close 6-6 on that record: 6-6 and epic 6 are `done` in this PR, and the README's Status points to R5. The blank `1440-start.png` was removed (Oskar), with its cell in the screenshot index and its line in the reflection report's appendix.

**Choices.**
- PRD §13 *Built in* lists the bold (main) stories per row from the coverage table in `epics.md`, with one line above the table on where they come from, and a revision line at the top of the PRD. FR mapping and `status: final` unchanged; `updated` is 2026-12-14.
- AD-19's heading is now "Four test layers" (no link points at its anchor). AD-15 gets an amendment bullet for orbit, zoom and pick, in the form of the walking amendment.
- The README screenshot is `1440-tidsplan.png`; `1440-start.png` is a blank white image.
- The changelog entry is "v1.0, the hand-in version" at the top. It names no PR number, since the PR does not exist yet.
- After review: the spine's Deferred item **CI** is marked built (story 1.8, two jobs).

## Spec Change Log

- 2026-12-14, after implementation: the key-scan Verification line said "gives no output", but the scan finds the fake test key in `app/eval/report.test.js`, which proves the report hides a key. The line now allows that one known fake value. No real key was found (see Implementation Notes).

## Review Triage Log

Layers: blind hunter, edge-case hunter, verification gap (2026-12-14). Every finding was checked against the tree.

| # | Layer | Finding | Verdict | Evidence | Route |
|---|---|---|---|---|---|
| 1 | verification gap | Changelog says v1.0 is "shown in the game" | low | No code outside `version.test.ts` imports `VERSION` | patched |
| 2 | edge case | Verification scan `$(git rev-list --all)` hits "Argument list too long" on Windows | medium | Reproduced (exit 126, 1294 commits) | rejected: the fix edits this spec; the scan was re-run with `xargs` (Implementation Notes) |
| 3 | edge case | Play guide: "Space pauses the run" without condition | low | `ui/app.ts:1283` pauses only when focus is not on a field or control | patched |
| 4 | edge case, blind | Folder list: `assets/` names only icons; `generate.mjs` is in `assets/icons/` | low | `assets/` also holds `hdri/`, `models/`, `textures/` | patched |
| 5 | edge case | README's `npm install` was not run (the story ran `npm ci`) | low | Implementation Notes | patched: `npm install` run, exit 0 |
| 6 | blind | Changelog: "All 38 FRs are built" | medium | `prd.md` l.28 leaves FR-33's decision-log record of the capacity unmet | patched |
| 7 | blind | Changelog says the spine follows the build, but Deferred **CI** is stale | low | CI exists since story 1.8 | patched |
| 8 | blind | Play guide times (30, 21, 8 min) lack a source and read as a trend | low | R1's 30 min is in Oskar's `issues.md` (2026-12-13), R2's 21 min in the changelog, R3's 8 min in the test plan; the line names rounds, not a trend | rejected |
| 9 | blind | Scan command not recorded exactly | low | Notes said "the same over `git rev-list --all`" | rejected: the fix edits this spec; exact command now in Implementation Notes |
| 10 | blind | Scan looks only for Anthropic keys | false | A wider scan (GitHub, Vercel, private-key blocks, key assignments) over 1300 commits found only the fake test key | rejected |
| 11 | blind | Flaky phone-size e2e timeouts hidden by `retries: 1` | medium | Seen in this story's first e2e run; pre-existing | deferred (`deferred-work.md`) |
| 12 | blind | README promises an outside run with no owner | low | Decision 3 in the intent; tracked in Oskar's `issues.md` | rejected |
| 13 | blind | Playwright setup lacks `--with-deps` for Linux | low | `ci.yml` l.60 uses `--with-deps` | patched |
| 14 | blind | §13 *Built in* never mentions epic 7 | medium | AI-veien is story 7.6, not what 4.5/4.8 describe | patched |
| 15 | blind | AD-13 says `MODEL` fixes effort and fallback too | low | `MODEL` holds only the id; `FALLBACK_BETA` may answer with another model | patched |
| 16 | blind | Changelog names no PR; no `v1.0` tag planned | low | File rule: each entry names its PRs | PR #146 patched; the tag rejected (not in the intent; an action at merge for the group) |
| 17 | blind | Process evidence does not say only two retros exist | low | `sprint-status.yaml`: other epics' retros are `optional` | patched |

## Verification

**Commands:**
- In `FraTomtTilTak/app`, these all pass: `npm run coverage`, `npm run lint`, `npm run build`, `npm run check:bundle`, `npm run e2e`.
- `git grep -nE 'sk-ant-[A-Za-z0-9_-]{10,}' $(git rev-list --all)` finds no value other than the fake test key `sk-ant-api03-secret-do-not-print` (in `app/eval/report.test.js` and quotes of it).

**Manual checks:**
- Every relative link in the README opens a file that exists.
