---
title: 'Story 3.9: Live adviser client'
type: 'feature'
created: '2026-12-06'
status: 'done'
baseline_commit: '6db676702b21b1fb9d77d961539254bf7acea2af'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `createAdviser` (`src/ai/ask.ts`) can call the server, guard the reply and fall back to prepared answers, but nothing uses it. The free-text field from 3.6 always answers from prepared answers, so a key on Vercel changes nothing for the student.

**Approach:** Each playthrough gets one adviser session through an optional `AppDeps.adviser` port; `main.ts` passes the real `createAdviser`. The session asks the status route once at Start. When live, a free-text question goes to the model with the step's facts from `factsFor` (built on `derive`), "Rådgiver skriver …" shows while waiting, and the guarded reply shows with its basis. Every other outcome shows the 3.6 prepared answer or steer. The prompt gets a short scenario. The live round is added to the manual test plan as open.

## Boundaries & Constraints

**Always:**
- **One status call per playthrough**, fired at Start, never per question. With `live: false` (or a failed status call) no question waits on the network: the 3.6 path answers in the same update, as today.
- **Live question:** post *Du spurte* at once, clear the field, keep focus; show "Rådgiver skriver …" (polite, not a message in the log) until the answer comes; the input and chips stay enabled. Facts = `factsFor(store.get(), step)` at send time; history = the last 6 free-text turns (question and answer text) of this playthrough.
- **Model reply** (200, valid shape, passes `guard`): a *Svar* message with the model's text (HTML-escaped) and "Grunnlag: {basis}". No "Forberedt svar" caption. Never streamed. An `onTopic: false` reply is shown as the model wrote it (the prompt makes it steer back).
- **Any fallback** (non-200, network error, invalid shape, guard miss, 8 s timeout, 20-call limit): exactly the 3.6 result for that question — prepared answer captioned "Forberedt svar", or the steer. No fallback reason or error text is shown (EXPERIENCE.md: never told something is broken).
- **Header caption:** "Forberedte svar" until status says live; hidden while live; back to "Forberedte svar" once the 20-call limit is reached.
- **Answers land in order:** if several questions are pending, each answer is appended when it arrives; a question asked on one step is answered with that step's facts even if the student has moved on.
- **Prompt:** `api/_lib/prompt.js` gets a short scenario paragraph (the client, the empty plot, the four stage-1 steps, stage 2 events, the student decides) with **no digits**; all figures still come only from the facts.
- **Only UiState:** model replies change only `UiState.messages`; `src/ai` stays free of `dispatch`/`reduce` (3.6 scan still passes).
- Tests have no network and no key: `ai` tests use a fake `fetch`, DOM flows use `mountApp` with a fake adviser port. Text only in `src/content`.

**Never:**
- No change to the server contract, limits, rate limit, model or key handling (3.7/3.8); no streaming; no new prepared answers or chips.
- No local off-topic pre-check in live mode: every non-empty question goes to the model (the crude 3.6 word check would block real questions); the steer is used only on fallback.
- The live round itself is not required to merge.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| No key | status `{live:false}` | 3.6 answer in the same update; status fetched once, POST never | N/A |
| Live 200 | valid reply, figures in facts | *Du spurte*, "Rådgiver skriver …", then *Svar* + "Grunnlag: {basis}" | N/A |
| Guard miss | reply with a figure not in facts | prepared answer / steer, captioned | no error |
| Server error | 503, 429, 502, network error, bad JSON | prepared answer / steer | no error |
| Timeout | no reply in 8 s | prepared answer / steer; indicator gone | no error |
| Limit | 21st question | prepared answer without a POST; header "Forberedte svar" | N/A |
| Step change while waiting | ask on Tidsplan, open Risiko | answer uses Tidsplan facts, appended to the log | N/A |
| New playthrough | Start again | new session, new status call, counts reset | N/A |

</frozen-after-approval>

## Code Map

- `src/ai/ask.ts:84` `createAdviser` -- status read lazily on first `ask` (:125); add an eager `status(): Promise<boolean>` (or start `readLive` at creation) so Start fires it; `ask` already handles limit, timeout, guard and non-200. `preparedAnswer` is the shared offline path (3.6). Add an `isLive`/limit signal for the header (e.g. `stats().calls >= maxCalls`).
- `src/ai/ask.test.ts` -- fake-`fetch` tests exist for guard, fallback, 8 s and 20 calls; add "status once at creation, before any question".
- `src/ai/facts.ts:160` `factsFor(state, step)` -- facts from `derive`; reuse, do not change.
- `src/ui/app.ts:78` `AppDeps` -- add `adviser?: () => AdviserSession`; :142 `mountApp` start handler creates it per playthrough. :608 `askFreeText` -- keep the sync 3.6 path as `offlineReply(question, step)`; when the session is live, post the question, set a pending count, `await session.ask(...)`, then append the model *Svar* or `offlineReply`.
- `src/ui/store.ts:16` `AdviserMessage` -- add a model answer kind, e.g. `{ kind: 'modelSvar', text, basis }`; add `UiState.pending: number` (or similar) for the indicator; add header caption state.
- `src/ui/adviserWindow.ts` -- header `adviser-status` :44; message HTML :70-83 (escape model text and basis); add the "Rådgiver skriver …" element outside the `role="log"` list.
- `src/content/adviser.ts` -- `ADVISER.status` :47; add `typing: 'Rådgiver skriver …'`; basis prefix via existing `BASIS`.
- `src/main.ts` -- real deps: `adviser: () => createAdviser({ fetch: globalThis.fetch.bind(globalThis), prepared: PREPARED, playthroughId: crypto.randomUUID() })`.
- `api/_lib/prompt.js` `SYSTEM_PROMPT` -- add the scenario; `api/_lib/adviser.test.js` may assert prompt pieces.
- `src/content/meeting.ts` `MEETING` -- wording source for the scenario (do not copy figures).
- `docs/manual-test-plan.md:130` -- 3.8 section is the pattern; add "Live adviser (story 3.9)".
- Do not touch: `api/adviser/*.js`, `api/_lib/{contract,ratelimit,adviser}.js` logic, `guard.ts`, `prepared.ts`, `src/content/prepared.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `src/ai/ask.ts`, `src/ai/ask.test.ts` -- eager status call and a live/limit signal; tests for one status call and no POST when not live.
- [x] `src/content/adviser.ts` (+ test) -- typing text; any new labels.
- [x] `src/ui/store.ts`, `src/ui/adviserWindow.ts`, `src/ui/app.ts`, `src/styles.css` -- adviser port, async send, indicator, model *Svar*, header caption.
- [x] `src/main.ts` -- wire `createAdviser`.
- [x] `src/ui/app.test.ts` -- one DOM flow per I/O row with a fake adviser port (deferred promises, fake timers for timeout handled in `ask.test.ts`).
- [x] `api/_lib/prompt.js` (+ test) -- scenario paragraph, no digits in `SYSTEM_PROMPT`.
- [x] `docs/manual-test-plan.md` -- live section: response time vs 7 s, cost per playthrough, credit left, 20-question round with two independent judges (≥ 16/20 on topic, no figure outside facts); marked open until run.
- [x] `implementering/sprint-status.yaml` -- 3.5 and 3.6 → `done` (merged), 3.9 per sync.

**Acceptance Criteria:**
- Given `npm test`, `npm run build`, `npm run lint` in `FraTomtTilTak/app`, then all pass with no network and no key; `secrets.test.ts` and the bundle check still pass.
- Given `SYSTEM_PROMPT`, when scanned, then it holds the scenario, the rules and no digits.

## Implementation Notes

- Built on `feat/3-9-live-adviser-client` from `main` (`6db6767`), inline (no subagent).
- `ai/ask.ts`: `AdviserSession` gained `status()` (shares the one status promise with `ask`) and `atLimit()`. The UI calls `status()` right after the frame mounts at Start.
- `ui/app.ts`: `AppDeps.adviser?: () => AdviserSession`; one session per `runPlaythrough`. `askFreeText` sends to the model only when the session exists, status said live, and calls are left; otherwise the 3.6 path (now `preparedReply`) answers in the same update. `askModel` captures step and facts at send time; a pending count drives "Rådgiver skriver …" (`role="status"`, outside the log); the header caption is hidden while live and back at the limit. Any non-model answer (or a rejected `ask`) gets `preparedReply`, so a fallback equals the 3.6 answer.
- History: the last six free-text turns (questions and the shown answers as plain text via `messageText`); chip presses are not included.
- New message kind `modelSvar {text, basis}`; text and basis HTML-escaped; label "Svar", no "Forberedt svar" caption; basis via `content/adviser.ts` `modelBasis`.
- `main.ts` wires `createAdviser`; the playthrough id is 32 random hex characters (see review row 1).
- `api/_lib/prompt.js`: scenario paragraph; "120 words" spelled out so the prompt has no digits (`prompt.test.js`, new).
- DOM tests use the real `createAdviser` over a fake `fetch` (deferred replies, a 20 ms timeout), one test per matrix row plus history and untouched state. One 3.5 layout assertion now allows the typing line between log and chips.
- Lint: `biome check` on the changed files is clean. The full `npm run lint` flags `api/**` and `assets/icons/**` files this story did not touch: they have CRLF line endings in this Windows checkout (`core.autocrlf=true`), which is not a change in git.
- Review patches: playthrough id from `getRandomValues` (works on plain http); empty model basis falls back to the step's approved facts.
- Verified 2026-12-06: `npm test` 938 passed, 58 todo (52 files); `npm run build` and `npm run check:bundle` clean.
- Not done: the manual checks and the live round (open in `docs/manual-test-plan.md`).

## Spec Change Log

## Review Triage Log

Review run inline in the build session (no subagents, by the user's choice), applying the blind, edge-case and verification-gap lenses; not context-free.

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | edge | `crypto.randomUUID()` in `main.ts` throws outside a secure context (dev server opened over plain http on the network), so Start would fail | medium | patch | `randomUUID` is secure-context only; the id now comes from `getRandomValues` (32 hex chars, under the server's 64-char limit). |
| 2 | edge | An empty `basis` from the model renders "Grunnlag: ." | low | patch | `isReply` accepts an empty string; `modelBasis` now falls back to "de godkjente tallene for dette steget". Test added. |
| 3 | verification-gap | `main.ts` wiring of `createAdviser` is not covered by a test | low | reject | `main.ts` is the untested entry by design (AD-17); the port is exercised end to end through `mountApp` with the real `createAdviser` over a fake `fetch`. |
| 4 | blind | The `catch` in `askModel` (a rejecting session) has no test | low | reject | `createAdviser.ask` never rejects (every path returns); the catch only protects a future port. |
| 5 | blind | Toggling `hidden` on a `role="status"` element may not be announced by every screen reader | low | reject | The answer itself is announced by the polite log; the indicator is a visual cue. Checked in the manual round. |
| 6 | edge | History leaves out questions still waiting for an answer | false | reject | Intended: a turn goes into history when its answer is shown, so the model never sees a question without its reply. |
| 7 | claims | Spec says DOM flows use "a fake adviser port"; tests use the real `createAdviser` behind the port | false | reject | The port is injected through `AppDeps.adviser`; the network is the fake `fetch` the epic asks for (AD-19), which also covers the session's own fallbacks. |

## Design Notes

The port keeps the DOM tests synchronous where they can be: a fake session whose `ask` returns a deferred promise lets a test assert the indicator, then resolve and assert the *Svar*. Offline and live share one reply builder so a fallback is byte-identical to the 3.6 answer.

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test && npm run build && npm run lint` -- expected: all pass.

**Manual checks:**
- `npm run dev`: no key, questions answer at once, one status request in the network tab. `npx vercel dev` with `.env.local`: header caption hidden, "Rådgiver skriver …", model answer with Grunnlag.
