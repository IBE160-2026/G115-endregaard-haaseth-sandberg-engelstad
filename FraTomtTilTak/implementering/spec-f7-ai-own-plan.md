---
title: 'F7: AI-veien is the AI opponent''s own best plan'
type: 'feature'
created: '2026-12-11'
status: 'in-review'
baseline_commit: '825e2e4f6b33f146e32d7a542e1226230c9b3b47'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Manual test round 1, F7 (story 6.3): AI-veien starts from the student's plan (FR-22, FR-26), so it equals Din vei when the student follows Rådgiver, even on an unrealistic plan. Oskar, 2026-12-11: «Trond har rett, ai-en som spiller mot eleven skal velge beste vei, ikke følge eleven. Rådgiveren derimot skal følge eleven og hjelpe den i beslutninger den har tatt og fremtidige beslutninger den skal ta.»

**Approach:** AI-veien becomes the AI opponent's own run, both after each decision and in the debrief: the R14 reference plan (`aiOwnPlan()` = `suggestedPlan(fixed.referenceConcept.value)`), its own events from the same draws, every event decided by R25 with the best option (`aiPath(aiOwnPlan(), draws, 'easy')`). Texts say it plays "på samme tomt og samme trekning". Rådgiver stays on the student's side ("Rådgiver anbefalte X" moves to Din vei).

Decisions (Oskar's chosen option, relayed by the coordinator 2026-12-11: «AI-veien bruker referanseplanen og velger alltid best, både i spillet og i debriefen»):
- After each decision: the opponent's visible forecast (R34) at the student's playback week. Only parts the student has started count at actual duration (#195's `adviserAt` cut), and of the opponent's events in that week only as many as the student has met (the same-week rule: proposed by the agent, accepted via the coordinator; documented in R25).
- This replaces Trond's merged PR #195 design (spec-r1-ai-own-plan.md: a third line *Rådgivers egen plan*, the student's concept at the student's difficulty). Accepted via the coordinator. **Trond must review the PR.**
- Bridge run 3 (R26), R25, R27, R28, R30 and the student's figures are unchanged; the rules state that run 3 is Rådgiver's run on the student's plan, distinct from AI-veien.

## Boundaries & Constraints

**Always:** engine pure and deterministic; AD-10; Norwegian student text in `src/content`; English code, comments, docs; SR revision 16 (F9 may also use 15: swap at merge).

**Never:** change the logic of `bridge.ts`, `trust.ts`, `impact.ts`, `goals.ts`, `recommend.ts`, `aiPath.ts` (header comments may be corrected); touch `ui/app.ts` Space handler (F2); edit `02. Arkiv/`; merge or open a PR.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Example (l) | (d)'s draws | Opponent events E1 (ground, 3), E5, E8; picks overtime, heavy overtime, now; final 172.830, week 65 (Litt over / På mål); bridge run 3 still 173.690 | N/A |
| (l) card | student's E1, E5 at week 12; E8 at week 51 | AI-veien 167.640 / 59, 169.030 / 59, 172.830 / 65 | N/A |
| Reference plan, follows Rådgiver, easy | any seed | Din vei = AI-veien at every decision and at the end | N/A |
| Slow student behind the opponent | first option, slow estimates | AI-veien counts parts the student has not started at the reference estimates | N/A |
| Student follows Rådgiver on an unrealistic plan | seed 115 | Din vei ≠ AI-veien | N/A |
| Any seed | 'easy' | every opponent pick has rank 'best' | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/targets.ts` -- add `aiOwnPlan()`; `targets()` defaults to it.
- `app/src/engine/adviser/ownPlan.ts` -- today `adviserRun/Final/At(concept, draws, difficulty)`; becomes `aiOwnRun/Final/At(draws, …)` on `aiOwnPlan()`, 'easy'.
- `app/src/engine/derive.ts` `derivePaths` -- `ai` from `aiOwnAt`; `aiOption` → `recommended`; drop `adviser`. `deriveDebrief` -- `ai` from `aiOwnFinal`, drop `adviser`/`adviserBands`; `b.runs.ai` stays for the bridge only.
- `app/src/engine/debrief/types.ts` -- drop `adviser*`, re-doc `ai`.
- `app/src/content/execution.ts` `PATHS`, `content/debriefClose.ts` `AI_PATH` -- texts.
- `app/src/ui/surfaces/execution.ts` `pathsHtml`, `ui/surfaces/debriefClose.ts` `aiHtml` -- drop adviser line; note placement.
- Tests: `ownPlan.test.ts`, `derive.debrief.test.ts`, `worked-examples.test.ts` (fixture (l)), `ui/surfaces/debrief.fixture.ts`, `debriefClose.test.ts`, `ui/app.run.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] engine files above -- the opponent's run and both views.
- [x] content + UI surfaces -- new texts, no adviser line.
- [x] tests -- I/O matrix, example (l) fixture, updated UI/debrief tests.
- [x] `simulation-rules.md` -- revision 16, R25/R26/R34 notes, (d) sentence, example (l); `prd.md` glossary, FR-22, FR-24, FR-26, §8.3; `epics.md` FR-22/26, stories 4.5, 4.8, 5.6; `EXPERIENCE.md` path row; PRD `.memlog.md`; `G115_Dilemmas.md`; `deferred-work.md` entry for Rådgivers egen plan marked superseded.

**Acceptance Criteria:**
- Given a decided event, when the comparison shows, then Din vei is unchanged, AI-veien shows the opponent's visible forecast, and Din vei names what Rådgiver recommended.
- Given a finished run, when the debrief shows, then AI-veien is the opponent's final result and the bridge still sums exactly.

## Implementation Notes

- Checkpoint 1: approved in advance by Oskar's brief (owner offline; he reviews the branch). Implemented directly in this delegated session, not through a further subagent.
- `aiOwnAt` gained a fourth argument, `decidedAtWeek`: of the opponent's events in the student's decision week, only as many count as the student has met there (`derivePaths` passes the count). Without it, at the student's E1 the card already showed the opponent's E5 at the same week, and a student on the reference plan following Rådgiver on easy saw different figures on the two cards. With it they are equal at every decision (test over four seeds).
- `PathsFigures.aiOption` is renamed `recommended`; `PathsFigures.adviser` and `DebriefView.adviser`/`adviserBands` are removed with the *Rådgivers egen plan* line.
- Figures: example (l) final 172.830, week 65; the card after the student's E1/E5/E8 in (d): 167.640 / 59, 169.030 / 59, 172.830 / 65. Seed 115: 172.452, week 64 (unchanged from the earlier line, same plan for steel 7).
- Verification: vitest 102 files / 1853 tests, `biome check --error-on-warnings`, `tsc --noEmit` clean; Playwright 20 passed, 12 skipped (by design), run with `CI=1` so it starts its own dev server (a first run without it failed everywhere, landing page included, while other worktrees shared port 5179).

- **Renumbering:** if F9's revision 16 merges first, rename "revision 16" (and "Revision 16") in: `simulation-rules.md`, `prd.md`, `.memlog.md`, `epics.md`, `EXPERIENCE.md`, `deferred-work.md`, `G115_Dilemmas.md`, and the comments in `content/execution.ts`, `engine/targets.ts`, `engine/derive.ts`, `engine/debrief/types.ts`, `engine/adviser/{ownPlan,ownPlan.test,aiPath,recommend}.ts` (`git grep -n "evision 15"`).
- After review: the student texts name the reference concept (from `fixed.referenceConcept`, shared `AI_OWN_PLAN`); `PATHS.same(option)` names the option; `recommended` is typed `OptionId`; new tests for another system (CLT) and for the slow-student cut through `derivePaths`; an e2e check on the path panel; the tautological determinism test removed.
- Verification after the review patches: see the Review Triage Log's last line.

## Spec Change Log

- 2026-12-11, review pass 1 (Blind Hunter #5, Edge Case Hunter #4): the frozen decision said "the existing cut (`adviserAt` logic)", but the code adds the same-week rule (`decidedAtWeek`), and the matrix left out the 167.640 / 59 figure after E1. Amended inside the frozen block after the coordinator relayed Oskar's answers (same-week rule accepted; the option text; #195 replaced, Trond to review): decision text, matrix rows. Known-bad state avoided: a spec that disagrees with the shipped figures. KEEP: `decidedAtWeek`, the example (l) figures, the follower-equality test.

## Review Triage Log

Review pass 1 (Blind Hunter, Edge Case Hunter, Verification Gap; 2026-12-11).

| # | Layer | Finding | Verdict | Evidence / route |
|---|---|---|---|---|
| 1 | Blind | Rules call both run 3 and AI-veien "the AI's own run"; "the AI" in R25–R28 means two actors | medium | Real. Patch: R25 heading and bullets, R26 table and run-3 bullet, R27 hiring, R21, R33 note, revision 14 entry, and examples (c), (d), (f), (g) now say Rådgiver where they mean the recommendation or run 3. |
| 2 | Blind | PRD §4 line 320, FR-24 cause (4), difficulty rows still say "the AI's" | medium | Real. Patch: all four reworded (adviser's recommendation; the AI path always takes the best). |
| 3 | Blind | Epics story 4.5 user story text still "the AI's choice … same options" | low | The story is about the recommendation, which still uses the same options; its last criterion is updated. Rejected. |
| 4 | Blind | `spec-r1-ai-own-plan.md` not marked superseded | low | Patch: superseded note. |
| 5 | Blind, Edge | Frozen intent and matrix disagree with `decidedAtWeek` | medium | Real deviation. Resolved through the coordinator (Oskar's answers); see Spec Change Log. |
| 6 | Blind | Students are not told AI-veien builds 7 floors in steel, the plan the targets come from | medium | Real. Patch: shared `AI_OWN_PLAN` text names the reference concept from the parameters. |
| 7 | Blind | The AI-veien card does not show the opponent's events or choices | low | Real, but showing them is a new UI element, not part of the decision. Rejected; example (l) explains it for the group. |
| 8 | Blind | "Revision 16" written in many places; renumbering may miss some | low | Patch: the list in Implementation Notes. |
| 9 | Blind | Dilemmas entry paraphrases inside the reply and credits Oskar with the agent's choices | medium | Real. Patch: the reply quotes Oskar and the chosen option verbatim; the agent's choices are named as the agent's (also in the rules' revision 16 entry). |
| 10 | Blind | The concept test keeps steel; the determinism test cannot fail | low | Patch: the other plan is 7 floors CLT on hard; the determinism test is removed. |
| 11 | Blind | `recommended` typed `string`, casts needed | low | Patch: `OptionId`. |
| 12 | Blind | A new derive test builds the state by casting | low | Follows the file's existing `finished()` pattern; the ownPlan tests use real playthroughs. Rejected. |
| 13 | Blind | The supersede note does not say the PRD route or that Trond knows | low | Patch: the note says this branch's PR is the PRD PR and Trond reviews it. |
| 14 | Blind | Playwright not updated for F7 | low | Patch: `stage2.spec.ts` checks the AI note, "Rådgiver anbefalte" on Din vei, and no third line. |
| 15 | Edge | Hire at another `h` with hire recommended says "det samme som Rådgiver anbefalte" | false | R27 (revision 11): any hire follows a hire recommendation; the old code did the same. |
| 16 | Edge | The same-week rule matches by count, not by event or part | low | The opponent's same-week events are all at the student's current part, whose actual duration is already visible (R34), so nothing leaks; follower equality holds. A part match adds a branch. Rejected. |
| 17 | Edge | Headers of `recommend.ts` and `aiPath.ts` still say they feed the path comparison | low | Real stale comments. Patch (comments only; boundary amended to "logic"). |
| 18 | Edge | When the student follows Rådgiver the recommended option is not named | low | Patch: `PATHS.same(option)`. |
| 19 | Verification | The started-part cut is not pinned through `derivePaths` | medium | Pre-verified. Patch: slow-student test over seeds 0–59 compares `derivePaths` with the cut figure and requires that the cut binds at least once. |

After the patches: vitest 102 files / 1853 tests pass; `biome check --error-on-warnings` and `tsc --noEmit` clean; Playwright (`CI=1`, 2 workers, its own dev server) 20 passed, 12 skipped (the mobile project skips the game by design). Nothing deferred.

Playtest 2026-12-11 (exp branch): `AI_OWN_PLAN` is shorter and shown in full only at the first comparison of a run (`AI_OWN_PLAN_SHORT` after); `derivePaths` adds `remaining` (unstarted parts at the student's estimates and at reference), `optimistic` and `first`, so Din vei explains a mid-run lead built on low estimates and shows "Under referansen" instead of a green week band when the plan was unrealistic (F1).

**Round 2 (exp branch `exp/f7-f9-debrief`, 2026-12-11):** the debrief's *Din vei mot AI-veien* also shows the AI's plan in one line ("AI-ens plan: ferdig uke X til Y MNOK.") and its choice at each of its own events, from the same pure `aiOwnRun` (`DebriefView.aiPlan`, `aiEvents`); hiring is the R25 pick at h = 12, shown without a worker count.

**Round 3 (exp branch `exp/f7-f9-videre`, 2026-12-11):** the mid-run line reads "For delene som ikke er startet, bruker Din vei anslagene dine: N uker. Referansen for de samme delene er M uker, og AI-veien bruker referansen."

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npx tsc --noEmit`, `npx playwright test` (in `FraTomtTilTak/app`) -- all pass.
