---
title: 'Story 6.3: Manual test plan and first round'
type: 'chore'
created: '2026-12-09'
status: 'in-review'
baseline_commit: 'a2d8ac8b5a3d9a378e96addc5b2df32c9b2ce1bc'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `app/docs/manual-test-plan.md` has grown story by story, with 17 sections. It has no full playthrough, most tables have no place to write a result, and it keeps no record of the test rounds. So a round leaves nothing behind.

**Approach:**
- Complete the plan: a record of test rounds at the top, a result column in every table, and a section for a full playthrough.
- Add rows for the live adviser features since 3.9.
- Oskar then runs the first round himself and records it.

**Decision (Oskar, 2026-12-09):** Oskar runs the whole first round. This session completes the plan and the form for the round. The PR is not merged until round 1 is recorded.

## Boundaries & Constraints

**Always:**
- **"Test rounds" at the top:** a table with Round, Date, Tester, Build (commit and URL), Machine and browser, Scope, Result and Follow-ups. Under it, how to run a round:
  - Pick the sections in scope.
  - Write `Pass R<n>`, `Fail R<n>` (with a follow-up number) or `Skip R<n>` in each row's Result column.
  - List the follow-ups.
  - Round 1 has an empty row ready for Oskar.
- **A `Result` column** in every table that has none. The rows stay as they are. The 20-question table keeps its own columns.
- **New section "Full playthrough (stages 1–3)":**
  - It starts at the landing page and ends at the downloaded log.
  - It uses the app's own labels: "Start ny gjennomspilling", "Hopp over", "Neste: Tidsplan", "Neste: Risiko og reserve", "Neste: Legg frem", "Godkjenn planen", "Start byggingen", "Hopp til neste hendelse", "Fortsett byggingen", "Last ned beslutningsloggen".
  - It covers one free-text question per stage 1 step, every event decided, the four debrief sections, and the time taken (SM-1: a playthrough fits in one session).
  - It points to the detailed sections instead of repeating them.
- **Live adviser (3.9):** new rows for 3.14 (the whole plan), 3.15 (a difference the model calculates), 3.16 (a term explained in the game's words) and 3.17 (a retry after a rejected figure). Each stays open until a round runs with the key, and the section's status line says so.
- The intro line says the plan is complete for epic 6, and that each round is recorded at the top.

**Never:**
- no change to app code or tests
- no results written for a round that has not been run
- no change to what the existing rows check, other than the added column

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Every table | the plan after this story | each has a Result column, except the 20-question table, which has its judge columns | N/A |
| Full playthrough | a tester follows the section | reaches the downloaded log, with each label as the app shows it | N/A |
| Round record | round 1 row | present and empty until Oskar fills it | N/A |
| Live rows | 3.14–3.17 | listed, with Result "open (needs key)" | N/A |

</frozen-after-approval>

## Code Map

- `app/docs/manual-test-plan.md`:
  - The intro is lines 1–4.
  - The tables have Check or Action and Expected columns. The headers are at lines 11, 28, 55, 82, 97, 117, 137, 153, 171, 190, 208, 233, 246, 259, 282, 351 and 366. 302 already has a Result column, and 315 is the 20-question table.
  - Story 5.4's debrief rows (line 255) are the model for the new section's stage 3 steps.
- The labels come from `src/content/*.ts`: `start.ts`, `meeting.ts` (`skip`), `concept.ts`, `schedule.ts`, `risk.ts` and `present.ts` (`next`, `confirm`), `execution.ts` (`start`, `skip`, `continue`), `debrief.ts` (`DEBRIEF_SECTIONS`) and `decisionLog.ts` (`downloadPanel`).
- Read only: `src/ui/app.flow.test.ts` (6.1), which is the same path, automated.

## Tasks & Acceptance

**Execution:**
- [x] `app/docs/manual-test-plan.md`: the rounds record, the Result columns, the full playthrough, the live rows 3.14–3.17, and the intro
- [ ] `implementering/sprint-status.yaml`: 6-3 `done`, but only in the PR that also records round 1 (B6)

**Acceptance Criteria:**
- Given the plan, when it is written, then it covers the 3D view, free-text answers and a full playthrough, each with steps, an expected result and a result column.
- Given a test round, when it is finished, then the date, tester, build, results and follow-ups are recorded, and one round is complete (by Oskar, before merge).
- Given story 3.9's open items, when the plan is written, then the live adviser check is listed, and marked open until a round runs with the key.

## Verification

**Manual checks:**
- Every table has a Result column, apart from the 20-question table with its judge columns.
- Each label in the new section is found in `src/content/` (grep).
- The Markdown renders in VS Code's preview.

## Implementation Notes

- Done in this session (2026-12-09), with no code change. Claimed as draft PR #136 (B5), which **stays draft until Oskar has recorded round 1**. Then 6-3 is set to `done` in the same PR (B6), and the PR can be reviewed and merged.
- **Result columns:** a small script appended a `Result` column to the 15 tables that had none. The rows are untouched. Every table now has one, apart from the 20-question table with its judge columns.
- **New sections at the top:**
  - "Test rounds", with an empty R1 row for Oskar and five steps for running a round.
  - "Full playthrough (stages 1–3)", with 12 rows from the landing page to the downloaded log, including the time against SM-1. Each label was checked by grep in `src/content/`.
- **Live adviser:** rows 7–10 for stories 3.14–3.17, all "Open (needs key)", and a status line saying so. Row 10 (3.17) depends on PR #134 being merged.
- Verified: `src/ui/a11y.test.ts`, the one test that reads the plan, passes.

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | verification-gap | The plan cannot be "done" without a human round, so the story stays open. | false: this was intended (Oskar's decision). The PR stays draft until R1 is recorded. | rejected |
| 2 | edge-case | Row 10 tests 3.17, which is not on `main` yet (PR #134). | low: the row is open, and it notes that a retry happens only when the guard rejects. Run it after #134 is merged. | rejected (low) |
