import { configDefaults, defineConfig } from 'vitest/config';

// Parked until adapted (story 1.6). These v0.5 files are kept for reuse but still import
// removed modules; the stories that adapt them take them off this list. Keep it in step
// with the `exclude` list in tsconfig.json and the `files.includes` negations in biome.jsonc
// (src/parked.test.ts checks both). Nothing outside this list may import these files, or tsc
// pulls them back in and fails on their broken imports. Un-parking a file brings it under lint,
// so that story runs `npm run format` and fixes the findings.
// Story 4.11 deleted the last three (world, props, cast); the list stays for any file parked later.
export const parked: string[] = [];

export default defineConfig({
  // Vercel serves the app from the domain root.
  base: '/',
  // The icon set lives in assets/icons and is served as /icons/...
  publicDir: 'assets',
  // three.js loads lazily, with the landing page's 3D and the frame's 3D card (story 2.4). Pre-bundling
  // the modules they use keeps the dev server from reloading the page on first use.
  optimizeDeps: {
    include: [
      'three',
      'three/examples/jsm/environments/RoomEnvironment.js',
      'three/examples/jsm/loaders/HDRLoader.js',
      'three/examples/jsm/loaders/GLTFLoader.js',
      'three/examples/jsm/geometries/RoundedBoxGeometry.js',
      'three/examples/jsm/postprocessing/EffectComposer.js',
      'three/examples/jsm/postprocessing/RenderPass.js',
      'three/examples/jsm/postprocessing/GTAOPass.js',
      'three/examples/jsm/postprocessing/OutputPass.js',
    ],
  },
  // three.js alone is about 600 kB; the game is one screen, so one chunk is fine.
  // The walk-around prototype (story 4.12) is a second page, /byggeplass.html, beside the game.
  build: {
    chunkSizeWarningLimit: 900,
    rolldownOptions: { input: { main: 'index.html', byggeplass: 'byggeplass.html' } },
  },
  test: {
    // api/ holds the server function (plain JS, see api/_lib/contract.js).
    // eval/ holds Rådgiver's quality test (story 3.13): its unit tests run here; the run itself is
    // eval/adviser.eval.js, which only `npm run eval:adviser` picks up.
    include: ['src/**/*.test.ts', 'api/**/*.test.js', 'eval/**/*.test.js'],
    // The app tests drive the whole UI in jsdom. Split by surface (epic 3 retro B3) they run side by side,
    // and one test can then take longer than vitest's default 5 s on a busy machine.
    testTimeout: 20_000,
    exclude: [...configDefaults.exclude, ...parked],
    // `npm run coverage` measures the app and the server function; CI runs it in place of `npm test`
    // (a-pluss-plan D1). eval/ is left out: it is a quality test of Rådgiver, not app code.
    coverage: {
      provider: 'v8',
      include: ['src/**', 'api/**'],
      exclude: ['**/*.test.{ts,js}', '**/*.fixture.ts', '**/*.d.ts', '**/*.css', 'eval/**'],
      reporter: ['text-summary', 'html'],
      reportsDirectory: 'coverage',
      // Only the engine has a floor: it holds the rules. Set a few points below the figures of 2026-12-13,
      // so a real drop fails CI and noise does not. Raise them when the figures rise.
      thresholds: {
        'src/engine/**': { lines: 96, functions: 97, branches: 93, statements: 96 },
      },
    },
  },
});
