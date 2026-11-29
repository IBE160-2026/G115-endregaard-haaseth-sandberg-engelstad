---
title: 'Story 1.8: Continuous integration'
type: 'chore'
created: '2026-11-29'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Vercel builds `main` but runs no tests and no lint, so a red branch is only found when someone runs the commands by hand. Nothing runs on pull requests.

**Approach:** Add one root GitHub Action, `.github/workflows/ci.yml` (GitHub reads only the root `.github/`), that runs on every pull request and on pushes to `main`. On Node 22 it runs `npm ci`, `npm run lint`, `npm test` and `npm run build` in `FraTomtTilTak/app`. A failing step fails the check on the pull request. The server function in `FraTomtTilTak/app/api` is covered because Vitest already includes `api/**/*.test.js`; no separate job.

</frozen-after-approval>

## Implementation Notes

- Story 1.8 is built on `ci/1-8-continuous-integration`, branched from `chore/1-7-linter-and-formatter` (the human chose this; 1.7 is not merged yet). The PR for 1.8 merges after 1.7.
- Choices made (the user would not notice): job working directory `FraTomtTilTak/app`; `actions/setup-node` with `cache: npm` and `cache-dependency-path: FraTomtTilTak/app/package-lock.json`; `permissions: contents: read`; `concurrency` cancels older runs on the same pull request (never on `main`, after review); triggers `pull_request` and `push` to `main` (the push run shows whether `main` itself is green); `workflow_dispatch` for a manual run. Step order lint → test → build, matching the old v0.5 `deploy.yml` (commit `71eeaa7`) style.
- The lockfile already holds Linux binaries for Biome (`@biomejs/cli-linux-x64`), Rolldown and Lightning CSS, so `npm ci` works on `ubuntu-latest`.
- Tests need no network or key (AD-19): `api/_lib/endToEnd.test.js` wires `fetch` to the handler with a fake client and sets `FTTT_API_KEY` itself.
- Not in scope: branch protection ("require the CI check before merge") is a GitHub repo setting that an admin turns on; it is raised with the group, not set here.
- `README.md` gets one line saying CI runs these commands on every pull request.
- Files changed: `.github/workflows/ci.yml` (new), `README.md`, `sprint-status.yaml`.
- Verified locally on Node 26: `npm run lint`, `npm test` (90 tests) and `npm run build` pass. A local Node 22 run was not allowed in this session, so the first run on GitHub is the Node 22 check.
- Still to verify on GitHub (AC "a failure shows on the pull request"): the check runs green on the PR, and one throwaway commit that breaks lint turns it red; then revert it.
- PR base: open the PR against `chore/1-7-linter-and-formatter` while 1.7 is open, so the diff shows only 1.8; GitHub retargets it to `main` when 1.7 merges and its branch is deleted. Otherwise rebase onto `main` after 1.7 merges.
- A red check does not block a merge until branch protection requires it; that follow-up goes to the session log's open points.

## Review Triage Log

| # | Finding (Blind Hunter) | Verdict | Evidence / route |
|---|---|---|---|
| 1 | The AC "a failure shows on the PR" is not verified | medium | True: the workflow has never run. Cannot be done without a push; recorded above as a step after the PR opens. |
| 2 | The spec lacks the sections the 1.7 spec has | false | The oneshot route removes them on purpose (spec template). |
| 3 | `cancel-in-progress: true` also cancels runs on `main` | medium | True: the group key is the ref, so two quick merges cancel the first `main` run. Patched: cancel only for `pull_request`. |
| 4 | `checkout@v4` / `setup-node@v4` run on the deprecated Node 20 action runtime | low | True; v5 runs on Node 24. Patched to v5. SHA pinning rejected: more upkeep than this group project needs. |
| 5 | CI uses newest 22.x, README says 22.12+ | low | 22.x latest is above 22.12; adding `engines`/`.nvmrc` touches `package.json`. Rejected. |
| 6 | README overstates a red check; branch protection has no follow-up | medium | True that nothing blocks a merge. Routed to the session log's open points (repo setting, needs an admin). |
| 7 | "Vercel deploys without running tests" leaves out that Vercel type-checks | low | True: `npm run build` runs `tsc --noEmit`. Patched README wording. |
| 8 | Nothing recorded for story 3.7 changing the workflow | false | Epics story 1.8 (revised 2026-11-25): there is no separate server package; `api/` tests run in `npm test`. The context line about 3.7 is stale. |
| 9 | The spec does not say how the PR handles its unmerged base | low | True; simple note. Patched (above). |
| 10 | No changelog entry | low | The changelog holds major iterations; story 1.7 added none either. Rejected. |
| 11 | No `paths` filter; `dist/` | false | Intended: a check that always runs can later be required by branch protection. `dist/` is gitignored and excluded in `biome.jsonc` (lint checked 40 files, none in `dist/`). |
