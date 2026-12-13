# Trond's reflection input

## 2026-11-22 kl. 23:44 — Trond Engelstad

### Task
Summarise the reflection note (`refleksjon-prd.md`, Bård's PRD feedback §7) and add Trond's input to it.

### Plan
- Read the note and Trond's logs since 18 Nov.
- Update Trond's row in "Who did what" with the facts from 22 Nov.
- Ask for Trond's own words, then add them word for word under "Trond" and tick "Input added".
- Commit on its own branch from `origin/main`, so the change is not mixed into the story 1.6 pull request.

### Result
- Commit `8fbd535` on branch `docs/refleksjon-trond` (from `origin/main`), not pushed.
- Trond's row now includes story 1.6 and the draft `save-code-context.md`. `updated:` is 2026-11-22.
- Trond's input is added word for word: the row is right; so far a lot of clarifying and little use in the development itself; impressed by what was generated and how well the agents worked in "Regjeringskvartalet"; BMAD and skills are a strength of Claude; VS Code gives better control over what the AI does. "Input added" is ticked. Trond also asked to tick "Read and approved the final answers" (before the answers were rewritten in the group's words).
- The draft answers were not rewritten. Trond did not comment on them, and his input is about the AI's role in general.
- `issues.md` is unchanged on this branch, because it differs from the copy on `feat/1-6-remove-v0-5-code`. The open point about reflection input (2026-11-18) stays open until all four have added theirs.

### Open points
- Trond ticked "approved" before the answers were rewritten; he should read them again once the group has rewritten them.

## 2026-12-08 kl. 19:34 — Trond Engelstad

### Task
Pull git, check whether Oskar has finished epic 4, then tick Trond's "Input added" box in `refleksjon-prd.md`. Afterwards Trond read answer 2 and approved it.

### Plan
- Fetch and read epic 4 in `sprint-status.yaml` on `origin/main`.
- Found that Trond's input and tick were already on `docs/refleksjon-trond` (from 22 Nov and 7 Dec) but never merged. Bring that branch up to date with main instead of ticking again.

### Result
- Epic 4 on main: stories 4.1–4.11 done (Oskar merged 4.11 and 4.11b today), 4.12 "walk around the site" in backlog, epic still `in-progress`.
- `docs/refleksjon-trond`: merged `origin/main` (`df72f0a`, no conflicts) and fixed Trond's row in "Who did what", which still said story 5.4 was not merged; it was merged in PR #121 (`2937384`). Branch pushed to origin.
- The pull request was not opened: the `gh` CLI is not logged in on this machine. Compare link: https://github.com/IBE160-2026/G115-endregaard-haaseth-sandberg-engelstad/compare/main...docs/refleksjon-trond
- Closed the 7 Dec point about bringing `feat/5-4-debrief` up to date with real data: Oskar did it in PR #121.
- Trond read answer 2 (rewritten 7 Dec) and approved it: "godkjent. kryss av." Ticked "Read and approved the final answers", quoted his words under "Trond", `updated:` 2026-12-08 (`2d28b22`). Trond now has both boxes ticked.
- Epic 5 review: 5.1–5.3, 5.5 and 5.7 done, 5.4 in `review` (merged in PR #121), 5.6 in backlog and Trond's. Listed the group decisions left from Oskar's work today and, as Trond asked, set a reminder in `issues.md` that they go to the group.

### Open points
- Open the pull request `docs/refleksjon-trond` → `main` so the tick reaches main.
- Bring the five open epic 5 rule decisions (R27, R26 examples, R30 reserve, 5.3 readings of R30, B1) to the group; R27 decides before Trond starts 5.6. Reminder in `issues.md`.
