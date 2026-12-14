// Rådgiver's quality test (story 3.13): `npm run eval:adviser` only. It is not in vite.config.ts's test
// include, so `npm test` and CI never call a model. Run through vitest so the TypeScript sources import.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: fileURLToPath(new URL('..', import.meta.url)),
  test: {
    include: ['eval/adviser.eval.js'],
    // Show the progress lines and the report path.
    silent: false,
    // 32 questions of up to 31 s each (the client limit), plus the judge.
    testTimeout: 30 * 60_000,
  },
});
