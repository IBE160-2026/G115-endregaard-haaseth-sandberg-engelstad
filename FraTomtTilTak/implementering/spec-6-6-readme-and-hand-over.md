---
title: 'README and hand-over, story 6.6'
type: 'chore'
created: '2026-12-14'
status: 'ready-for-dev'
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
- [ ] `README.md`: fix Status, the run block (all `package.json` scripts), the CI paragraph (`npm run coverage`), the architecture header and the folder list. Add a screenshot (`1440-start.png` or `1440-tidsplan.png` from `app/docs/skjermbilder/2026-12-13/`), a play guide of at most eight lines, a "Process evidence" section with links, and two or three review examples from the Review Triage Logs. Every link opens a file that exists.
- [ ] `ARCHITECTURE-SPINE.md`: fix AD-13, AD-15, AD-19 and Deferred as decided; mark each with *Revised 2026-12-14*.
- [ ] `prd.md` §13: add the "Built in" column. Leave the FR mapping and `status: final` as they are.
- [ ] Set version 1.0.0 in `package.json` (and the lockfile) and `version.test.ts` (`1.0.0`, `v1.0`), with one changelog entry for it.
- [ ] Scan for secrets with `git grep` over the tree and over `git rev-list --all`. Record the command and the result in Implementation Notes.
- [ ] `sprint-status.yaml`: move 6-6 to `review`.

**Acceptance Criteria:**
- Given the README, when a reader follows Run locally, then each listed command exists and has run once in this story without error.
- Given PRD §13, when each row is checked, then each FR exists in §4 and has a "Built in" entry.
- Given the repo and its history, when the scan runs, then no key is found.
- Given `npm test`, when it runs, then the version test passes.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- In `FraTomtTilTak/app`, these all pass: `npm run coverage`, `npm run lint`, `npm run build`, `npm run check:bundle`, `npm run e2e`.
- `git grep -nE 'sk-ant-[A-Za-z0-9_-]{10,}' $(git rev-list --all)` gives no output.

**Manual checks:**
- Every relative link in the README opens a file that exists.
