---
title: 'The six part names come from one source'
type: 'refactor'
created: '2026-12-11'
status: 'done'
baseline_commit: 'fee40a4f72442952c9aef2614ead633e13f8a921'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The six main part names are written twice: in `PART_NAME` (`content/schedule.ts`) and again in the landing page's `STEPS` (`landing.ts`). A rename in one place would not reach the other (story 2.6 review, Elisabeth's issues.md). `content/schedule.ts` and `content/durations.ts` also import each other since B1 (review finding 13 in `spec-b1-r9-warning-cites-its-source.md`).

**Approach:** Move `PART_NAME` to a new leaf module, `content/parts.ts`, that imports nothing but the `Part` type. `schedule.ts` re-exports it, so existing imports keep working. `durations.ts` and `landing.ts` import it from `parts.ts`. The landing page's step titles come from `PART_NAME`.

## Boundaries & Constraints

**Always:** The landing page renders exactly the same text as before. Its weeks and captions stay as they are. The landing bundle must not pull in the engine: `parts.ts` imports types only.

**Never:** No rename of any part. No change to the milestone names or to other text.

</frozen-after-approval>

## Code Map

- `app/src/content/schedule.ts:11-18` -- `PART_NAME`; move it to `content/parts.ts` and re-export from here.
- `app/src/content/durations.ts` -- imports `PART_NAME` from `./schedule` (the cycle); import from `./parts`.
- `app/src/landing.ts:95-106` -- `STEPS[].title` hard-codes the names in R6 order; build the titles from `PART_NAME` with `PARTS` order (a type-only or local order list, so no engine code is bundled).
- `app/src/architecture.test.ts` -- import-direction rules; add a check that `content/parts.ts` has no runtime imports, if that fits its style.
- Tests touching the landing page: `src/landing*.test.ts`, if any.

## Tasks & Acceptance

**Execution:**
- [x] `content/parts.ts`, `content/schedule.ts`, `content/durations.ts` -- move, re-export, break the cycle.
- [x] `landing.ts` + test -- titles from `PART_NAME`; a test that the landing page shows the six names in R6 order.

**Acceptance Criteria:**
- Given the landing page, when it renders, then its six step titles equal `PART_NAME` in R6 order, and the page text is otherwise unchanged.
- Given the source tree, when imports are traced, then `schedule.ts` and `durations.ts` no longer import each other.

## Implementation Notes

- `STEPS` in `landing.ts` now holds a `part: Part` key per step (the local R6 order list) instead of a title; the title is `PART_NAME[s.part]`. `Part` is a type-only import, so no engine code is bundled.
- `schedule.ts` imports `PART_NAME` from `./parts` (it uses it internally) and re-exports it.
- `architecture.test.ts`: `staticImports` moved to module scope; new checks that `content/parts.ts` has no runtime imports and that `durations.ts` does not import `schedule.ts`.
- `src/landing.test.ts` (new): renders the page in jsdom and checks the six titles equal `PARTS.map(p => PART_NAME[p])` and the weeks are unchanged.
- Rendered landing HTML (`root.innerHTML` after `mountLanding`, reduced motion) was compared before and after the change: byte-identical.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Evidence | Route |
|---|---|---|---|---|---|
| 1 | inline (main session) | Two orders of the six parts: `STEPS[].part` and `PARTS` | low | accepted by the spec so the landing page bundles no engine code; `landing.test.ts` fails if they drift | reject |
| 2 | inline (main session) | Landing HTML changes | false | the implementer compared the full jsdom HTML before and after: byte-identical | reject |

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build` (in `FraTomtTilTak/app`) -- all pass
