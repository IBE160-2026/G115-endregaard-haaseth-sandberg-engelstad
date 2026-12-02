---
title: 'Story 3.7: Adviser server function'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'note'
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-3-context.md'
---

# Story 3.7: Adviser server function

This is a note, not a full spec. Story 3.7 was built ahead of stories 3.5 and 3.6 and merged in **PR #14** (2026-11-25, branch `feat/3-7-adviser-server-function`, commits `fd53944` and `328d592`). The PR description holds the intent, the decisions and how to test. This note settles retro action A4 (`epic-1-retro-2026-11-30.md`, finding F4).

## Acceptance criteria against the code

The criteria are the revised ones in `planlegging/epics.md`, Story 3.7.

| Criterion | Where |
|---|---|
| Plain JavaScript in `app/api`, uses the app's `package.json`, contract in `api/_lib/contract.js` (AD-13) | `api/_lib/contract.js` |
| Only `api/_lib/adviser.js` reads `FTTT_API_KEY` or imports the SDK; the key is never logged | `api/_lib/adviser.js`, `src/ai/secrets.test.ts` |
| Archive code is copied and adapted, never imported | `api/_lib/` |
| No key: status `{ live: false }`, POST 503 | `api/_lib/adviser.js`, `api/adviser/status.js` |
| Valid request with a fake client: `{ answer, basis, onTopic }`, 200, model `claude-haiku-5-5` | `api/_lib/adviser.js`, `api/_lib/adviser.test.js` |
| Bad requests give 405, 400, 413 or 429 (500 chars, 6 history items, 32 KB, rate limit) | `api/adviser/index.js`, `api/_lib/contract.js`, `api/_lib/ratelimit.js` |
| Model failures give 429, 502 or 504 with no key, question or facts in the error | `api/_lib/adviser.js` |
| SDK timeout 7 s, `maxRetries: 0`, no logging of questions or facts, no state change | `api/_lib/adviser.js`, `api/_lib/contract.js` |
| Server tests run with no network and no key under `npm test` | `api/_lib/*.test.js` (see `rule-coverage.test.ts`) |

## Not in this story

- The live check with a real key is in story 3.9.
- Vercel services and the local proxy are story 3.8.
- The adviser window that calls `createAdviser` is stories 3.5 and 3.6.
