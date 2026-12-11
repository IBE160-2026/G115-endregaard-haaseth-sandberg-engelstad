---
title: 'Sprint Change Proposal: bring the plan in line with the R1 rebuild'
date: 2026-12-11
author: Trond (with Claude Code, bmad-correct-course, batch mode)
status: proposed
scope: moderate
---

# Sprint Change Proposal: bring the plan in line with the R1 rebuild

## 1. Issue Summary

Trond ran manual test round 1 (story 6.3) on 2026-12-11 and recorded twelve follow-ups, F1–F12 (`app/docs/manual-test-plan.md`, "R1 follow-ups", PR #183). The same evening seven `bmad-build` runs rebuilt all twelve. The seven pull requests were merged: #192, #194, #195, #202, #203, #204 and #205.

The app now does things the planning documents do not describe:

- **No stories:** the seven specs (`implementering/spec-r1-*.md`) have no stories in `epics.md` and no keys in `sprint-status.yaml`.
- **PRD out of date:**
  - The PRD lists "the AI's own plan" as out of MVP scope (§8.3). The app shows it (F7).
  - The PRD does not mention any of these: the result against the student's own plan (F9), colour bands and the reacting site office (F10, F12), the learning goals at the start (F11), event detail and the consequence line per option (F5, F8), the unrealistic-schedule line (F1), Space as pause (F2), or the 3D caption, orbit and labels (F3, F4, F6).
- **Architecture out of date:** the structural seed and the capability map do not name `engine/adviser/ownPlan.ts`, `engine/debrief/outcome.ts` or `ui/scene/orbit.ts`.
- **A deferred item still open:** `deferred-work.md` asks for a PRD pull request for "Rådgivers egen plan" (owner Trond).

The examiner traces brief → PRD → story → spec → code → test. This gap breaks that chain for every R1 change.

## 2. Impact Analysis

**Checklist results**

| Area | Status | Finding |
|---|---|---|
| Trigger and evidence | [x] | Test round 1 and the seven merged PRs; specs exist with tests (1845 pass on `781897d`). |
| Epic impact | [!] | No current epic covers the R1 work. Epic 6 is about proof and hand-over, not features. |
| Story impact | [!] | Seven stories are missing. 6.3 stays in progress: R1 failed on F2 and round 2 is not run. |
| PRD | [!] | FR-2, FR-13, FR-17, FR-18, FR-20, FR-22, FR-23, FR-26 and FR-38, §3 Glossary, §8.3, and a revision note. |
| Architecture | [!] | Structural seed, capability map, and the `updated` date. No AD changes: all new code keeps AD-1 (pure engine), AD-10 (adviser returns data) and AD-15 (3D reads state). |
| UX (`EXPERIENCE.md`, `DESIGN.md`) | [!] deferred | The new controls and texts are not in the UX spine. Proposed as a deferred item, not part of this PR. |
| Simulation rules | [!] ask | No rule changed in code. Three new uses of existing rules are not written down: the adviser's own plan (R12, R17–R19, R25, R24/R34), the plan bands (R29 against the approved plan) and the unrealistic total (R9 on sums). Not edited, as instructed. See the open question in §5. |
| Tests and CI | [x] | Unchanged by this proposal (docs only). |

**Technical impact:** none. This is a documentation and tracking change. No code changes.

## 3. Recommended Approach

**Direct adjustment:** add one new epic for the R1 rebuild, with seven stories marked done and pointing to their specs, and update the PRD and the architecture to the build.

- **Rejected: rollback.** The changes answer real test findings and are tested.
- **Rejected: MVP review.** The scope grows only by F7, which was already a should-have in §8.3.

- **Effort:** about one session.
- **Risk:** low. Documents only.
- **Timeline:** none.

## 4. Detailed Change Proposals

### 4.1 Epics (`planlegging/epics.md`)

**Epic List:** add one row after Epic 6.

> **Epic 7: Rebuild after test round 1.** The twelve follow-ups from manual test round 1 (2026-12-11), built as seven stories R1-1 to R1-7. Done.

**New section** before "Coverage", with one story per spec. Each story has a user story, Traces, and acceptance criteria in Given/When/Then, taken from its spec:

| Story | Label | Follow-ups | Spec | PR | Traces |
|---|---|---|---|---|---|
| 7.1 | R1-1 | F2 Space pauses the run | `spec-r1-f2-space-pause.md` | #202 | FR-18, NFR-5 |
| 7.2 | R1-2 | F1 Unrealistic schedule line | `spec-r1-f1-unrealistic-plan.md` | #192 | FR-13, FR-15, R9 |
| 7.3 | R1-3 | F9, F10, F12 Debrief shows how it went | `spec-r1-debrief-outcome.md` | #205 | FR-23, FR-38, R29 |
| 7.4 | R1-4 | F5, F8 Rådgiver at events | `spec-r1-adviser-events.md` | #204 | FR-17, FR-20 |
| 7.5 | R1-5 | F3, F4, F6 Follow and explore the site | `spec-r1-stage2-3d.md` | #203 | FR-18, NFR-4, NFR-5 |
| 7.6 | R1-6 | F11 Learning goals at the start | `spec-r1-learning-goals-start.md` | #194 | FR-2, FR-27, §4.10 |
| 7.7 | R1-7 | F7 Rådgivers egen plan | `spec-r1-ai-own-plan.md` | #195 | FR-22, FR-26 |

**Coverage table:** add 7.x to the rows for FR-2, FR-13, FR-17, FR-18, FR-20, FR-22, FR-23, FR-26 and FR-38.

### 4.2 Sprint status (`implementering/sprint-status.yaml`)

After epic 6:

```yaml
  epic-7: done
  7-1-r1-1-space-pauses-the-run: done
  7-2-r1-2-unrealistic-schedule-line: done
  7-3-r1-3-debrief-shows-how-it-went: done
  7-4-r1-4-radgiver-at-events: done
  7-5-r1-5-follow-and-explore-the-site: done
  7-6-r1-6-learning-goals-at-the-start: done
  7-7-r1-7-radgivers-egen-plan: done
  epic-7-retrospective: optional
```

### 4.3 PRD (`prds/prd-fra-tomt-til-tak-2026-10-31/prd.md`)

The existing text stays. Each change adds testable consequences, except where noted.

- **§0 Revision note (new):** "Revision 2026-12-11. Brought in line with the rebuild after manual test round 1 (epic 7, stories R1-1 to R1-7): FR-2, FR-13, FR-17, FR-18, FR-20, FR-22, FR-23, FR-26 and FR-38 gain consequences; the adviser's own plan moves from §8.3 into scope."
- **§3 Glossary (new row):** **Adviser's own plan** (*Rådgivers egen plan*): the adviser's suggested plan for the student's concept from stage 1 (R12), run with the same seed and its own events, with each event decided by R25. It is shown next to the student's path (FR-22, FR-26).
- **FR-2 (F11):**
  - The meeting shows the four learning goals (§4.10) from its first line, with the same names as the conclusion (FR-27).
  - A "Læringsmål" button in the top bar opens them again in every stage. "Hopp over" still works.
- **FR-13 (F1):**
  - When all six estimates are filled and their sum is below the sum of the reference durations by more than the R9 threshold (S25), Legg frem and the approval dialog show one line, *"Tidsplanen holder neppe"*, with both sums from the engine.
  - The plan can still be approved.
  - The line adds no warning record, because every part that pulls the sum down already has its R9 warning logged.
- **FR-17 (F5):** While the run waits at an event, the facts include:
  - the event's title, text and detail;
  - each option as the event card shows it;
  - the option the adviser recommends.

  No fact about an event is given before it occurs. A prepared answer covers the waiting event without a key.
- **FR-18 (F2, F3, F4, F6):**
  - Space pauses and resumes the run, also with focus on a term. A held key toggles once.
  - The 3D view captions the part being built and its week, and marks it.
  - The student can turn, tilt and zoom the view during the run with the mouse, touch or keys, reset it, and click a part or a worker for a short label.
  - The speaker's call-out bubble meets the contrast rules and points at the speaker.
  - All of this is presentation only (AD-15).
- **FR-20 (F5, F8):**
  - Every event has a concrete detail paragraph without figures.
  - Each option shows one line of what it leads to, from the engine's figures: finish week and final cost against the targets with their bands, the reserve left, and the milestones put at risk.
  - The line never blocks a choice.
- **FR-22 (F7):** After every decision, a third line shows the adviser's own plan: its visible forecast (R34) at the same week. It is cut at the first part the student has not started, so it never shows an actual duration early. The existing comparison is unchanged.
- **FR-23 (F9, F12):**
  - Resultat compares the final week and cost with both the targets and the student's approved plan (including the reserve), each with its band by R29's limits.
  - A result that meets the targets but is clearly over the student's own plan is not shown as a success.
  - The site office in the 3D view shows the outcome: bad when any band is *Klart over*, good when all are *På mål*, otherwise as at the start.
- **FR-26 (F7):** The debrief also shows the adviser's own plan's final week and cost against the targets, with bands.
- **FR-38 (F10):** Bands are shown with colour (good, warning, bad) and always with a text or a glyph as well, so colour is never the only signal.
- **§8.3:** remove the bullet "The AI's own plan from stage 1 run through the same events …". Add under §8.1: "The adviser's own plan (FR-22, FR-26) was added on 2026-12-11 after test round 1. It runs its own events from the same seed, because the events depend on the plan."
- **`.memlog.md`:** one `(change)` line for the revision.

### 4.4 Architecture (`ARCHITECTURE-SPINE.md`)

- **Structural seed:**
  - `adviser/` gains `ownPlan`.
  - `debrief/` gains `outcome`.
  - `ui/scene/` gains `orbit`.
  - `content/` gains `goals`.
- **Capability map:**
  - The FR-18–FR-22 row adds `adviser/ownPlan` and `scene/orbit`.
  - The FR-23–FR-29, FR-38 row adds `debrief/outcome` and the hut mood in `scene`.
  - The FR-1, FR-2 row adds `content/goals`.
- **Front matter:** `updated: '2026-12-11'`. One `(change)` line in `.memlog.md`.
- **No AD changes:** `ownPlan` and `outcome` are pure engine functions (AD-1), and orbit, captions and the hut mood only read state (AD-15).

### 4.5 Deferred work (`implementering/deferred-work.md`)

- **Close the F7 entry:** "Add a line for 'Rådgivers egen plan' to the PRD …" gets `status: resolved 2026-12-11` by this PR.
- **Add one entry:** the UX spine (`EXPERIENCE.md`, `DESIGN.md`) does not describe the R1 controls and texts. Owner: Trond. Target: before hand-over (6.6).

## 5. Implementation Handoff

**Scope: moderate.** A new epic and stories, and PRD and architecture changes. No code.

- **Developer (this session):** apply 4.1–4.5 in one branch and pull request.
- **Another member:** approves before the merge, as `CLAUDE.md` requires.
- **Trond:** answers the open question below.

**Open question for Trond (not done without asking):**
- Should `simulation-rules.md` get a revision 15 that writes down the three new uses of existing rules: the adviser's own plan, the plan bands, and the unrealistic total?
- Each would need a worked example to meet FR-31.
- Without it, FR-31 ("every rule has a worked example") holds only because no new rule id was added.

**Success criteria:**
- Every R1 spec is reachable from a story in `epics.md` and a key in `sprint-status.yaml`.
- Every R1 behaviour has a testable consequence in the PRD.
- §8.3 no longer contradicts the app.
- The architecture names the new modules.
- The deferred-work entry is closed.
- The PR is approved by another member.
