---
title: 'Story 3.12: the targets from Oppdrag are facts on every step'
type: 'bugfix'
created: '2026-12-08'
status: 'done'
route: 'oneshot'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** After story 3.11 the adviser ties its answers to the targets, but the figure guard checks a reply only against the facts of the step it was asked on. In the SM-5 rerun (`implementering/b7-sm5-live-round-2026-12-07.md`, round B) the guard discarded 4 of 20 good replies, 3 of them for a target figure: «uke 67» on Konsept, and «171 000 000 kr» on Oppdrag. The student then got a prepared answer instead of a taught one. Follow-up F-1 in the same record: the Konsept fact `overHeight` is labelled «Høyde med én etasje til» but holds the height of max + 1 floors, so next to `floorCalc.to` «Med én etasje til» the model read it as concept + 1 and contradicted itself.

**Approach:** Oskar, 2026-12-08: «gi hvert steg også målene fra oppdrag som fakta». Every stage 1 step's facts include the targets from Oppdrag: the cost target (in MNOK and in kroner), the week target and the band share for «Litt over». Rename the `overHeight` label so it says it is one floor over the height limit.

</frozen-after-approval>

## Implementation Notes

- `app/src/ai/facts.ts`: `targetFacts(state)` now gives `targetCost`, `targetCostKr` (the cost target in kroner, so «171 000 000 kr» passes), `targetWeek` and `bandShare`. `factsFor` appends them after every step's own facts; Oppdrag, Tidsplan and Legg frem no longer list them themselves. The uniqueness test catches a step that adds a target id again.
- `overHeight` label → «Høyde med én etasje over høydegrensen». The prepared answers read only its value, so they are unchanged.
- `app/api/_lib/prompt.js`: the line "the facts belong to that step" now adds that every step's facts also hold the targets from oppdrag.
- Trade-off, accepted with the choice: the guard matches numbers, not units, so 67, 171, 171 000 000 and 5 now pass on every step, also in a wrong unit. That was already so for each step's own figures.
- Not covered on purpose: question 11 in round B («12 uker» on Risiko) is a Tidsplan figure, not a target, and stays a discard (pinned by a test).
- Tests in `app/src/ai/facts.test.ts`: the four targets once on every step; the week target passes on Konsept and Risiko (questions 4 and 5); the stored raw reply to question 1 passes on Oppdrag; «12 uker» still fails on Risiko; the `overHeight` label.
- `planlegging/epics.md` Story 3.12; `implementering/sprint-status.yaml` `3-12-targets-as-facts-on-every-step: done` (B6).

## Review Triage Log

One blind-hunter pass, 11 findings.

1. Guard accepts target numbers on every step regardless of unit — low; inherent to Oskar's choice and already true of each step's own figures. Recorded above as the trade-off, no code change.
2. `prompt.js` says the facts belong to the step — medium; patched.
3. Tests hardcode 67 and 171 000 000 — low; patched, the replies are built from `factValue`.
4. Use the stored discarded replies as fixtures — medium; patched for question 1 (state-independent). Questions 4 and 5 depend on round B's playthrough state, which the record does not store, so they keep a built sentence.
5. Spec says something different from the code — low; patched in these notes.
6. Problem statement "3 of them" with two figures — false: questions 1, 4 and 5 are three replies, two figures (67 twice).
7. Epics story lacks ACs for F-1 and kroner — low; patched.
8. De-duplication in `factsFor` never runs and could hide a collision — low; patched, the filter is removed and the uniqueness test guards collisions.
9. Server fact limit of 100 — false: the largest step (Konsept) has about 30 facts with the targets, Legg frem grows only by open warnings.
10. No SM-5 rerun planned — low; added as an open item in Oskar's `issues.md` (the next live round checks questions 1, 4 and 5).
11. Targets come last in the list — low; rejected, the prompt names the targets and no evidence suggests order matters.
