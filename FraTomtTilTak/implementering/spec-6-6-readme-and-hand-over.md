---
title: 'README and hand-over, story 6.6'
type: 'chore'
created: '2026-12-09'
status: 'draft'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The root README still says "the new app is not built yet", so an examiner cannot tell what exists or how to run it. PRD §13 does not say where each item is built, `G115_Changelog.md` stops at 2026-11-30 under the old project name, and the app is still version 0.5.0.

**Approach:** Rewrite the README's status, run and folder sections to match the build. Add a "Built in" column to PRD §13. Scan the repo and its history for keys. Set the version to 0.9.0 with one changelog entry for the work since 2026-11-30. Decisions (Oskar, 2026-12-09): 6.6 is its own small story; 0.9.0 now, 1.0.0 at hand-in. This PR merges with 6-6 at `review`. After the merge, Oskar follows the README on his work PC (a clean machine, no key); a later small PR records that run and sets 6-6 done. Oskar is in the group, so the "person outside the group" part of the story is not met by that run, and the record says so.

## Boundaries & Constraints

**Always:** English, matching the README's current tone. Commands in the README are the scripts in `app/package.json`, and each one is run once before it is written down. Facts on keys stay as they are (Production only, a Secret; F-3 open).

**Never:** No code changes beyond the version and its test. No new tools (gitleaks is not installed; the scan uses `git grep`). No edits in `02. Arkiv/`. Do not touch `app/docs/manual-test-plan.md` (PR #136 holds it).

</frozen-after-approval>

## Code Map

- `README.md` -- root README. Status (line 21) is out of date; the "Run locally" block lacks `e2e`, `shot`, `preview`, `icons`, `eval:adviser`; line 63 says the engine "will live"; the Architecture header says "being built"; the folder list lacks `app/api`, `app/docs`, `app/e2e`, `app/eval`, `app/scripts`, `.github/`.
- `app/package.json` -- `version` 0.5.0 → 0.9.0; scripts list is the source for the README.
- `app/src/version.test.ts` -- asserts 0.5.0 / v0.5; update to 0.9.0 / v0.9. `VERSION` is not shown in the UI.
- `FraTomtTilTak/G115_Changelog.md` -- header names *Regjeringskvartalet Light*; newest entry is story 2.4 (2026-11-30). Entries are newest first, at most four lines.
- `planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/prd.md` §13 (line ~606) -- the assignment table. Main stories per FR come from the coverage table in `planlegging/epics.md`.
- `implementering/sprint-status.yaml` -- 5-6 backlog (FR-25–FR-28 not fully built), 5-7 done (FR-29).
- `.env.example` -- the only key file; empty value.

## Tasks & Acceptance

**Execution:**
- [ ] `README.md` -- Status: the three stages, Rådgiver and walking on the site are built; what is left (5.6, 6.3 round 1, the outsider run); link to the live app and the "Start spillet" button (`/?spill`). Run block: all scripts with one-line notes. Remove "will live" and "being built". Update the folder list. Link PRD §13 -- an examiner can run and trace the app from the README alone.
- [ ] `prd.md` §13 -- add a "Built in" column with the main stories per row, and mark FR-25–FR-28 rows "5.6, not yet built"; leave the FR mapping and `status: final` unchanged -- FR-37 asks that the table still maps to a built FR.
- [ ] `app/package.json`, `app/src/version.test.ts` -- 0.9.0 / v0.9.
- [ ] `G115_Changelog.md` -- the header names *Fra tomt til tak*; one entry "Version 0.9.0, story 6.6 – 2026-12-09" summing up epics 2–6 since 2026-11-30 in at most four lines.
- [ ] Secret scan -- `git grep` for `sk-ant-` over the working tree and every commit (`git rev-list --all`), plus `FTTT_API_KEY=` with a value; record the command and result in Implementation Notes.
- [ ] `implementering/sprint-status.yaml` -- 6-6 to `review` (done comes with the recorded run).

**Acceptance Criteria:**
- Given the README, when a reader follows "Run locally", then every command it lists exists in `package.json` and has run without error once in this story.
- Given PRD §13, when each row is checked, then every FR it names exists in §4 and has a "Built in" entry.
- Given the repo and its history, when the scan runs, then no key is found.
- Given `npm test`, when it runs, then the version test passes with 0.9.0.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npm run build`, `npm run check:bundle`, `npm run e2e` in `FraTomtTilTak/app` -- all pass.
- `git grep -nE 'sk-ant-[A-Za-z0-9_-]{10,}' $(git rev-list --all)` -- no output.

**Manual checks:**
- Every relative link added to the README opens a file that exists.
