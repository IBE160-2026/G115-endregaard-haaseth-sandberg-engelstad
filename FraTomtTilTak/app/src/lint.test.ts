import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import biomeText from '../biome.jsonc?raw';
import pkg from '../package.json';

// Biome 2.6.9 reports no diagnostics for --stdin-file-path input, so each case writes fixtures
// into a throwaway project that holds a copy of biome.jsonc and runs the package.json script there.
// Biome's JS launcher is run with node, which also works on Windows (where .bin/biome is a .cmd shim).
const biome = fileURLToPath(new URL('../node_modules/@biomejs/biome/bin/biome', import.meta.url));

// Retro action A7: on Windows with Smart App Control, biome.exe may be blocked, so Biome cannot
// start and every case below would fail for a reason that has nothing to do with the code. Locally
// the cases are then skipped with a message. In CI (GitHub Actions sets CI=true) they always run,
// so lint is still enforced on every pull request.
const biomeStarts =
  spawnSync(process.execPath, [biome, '--version'], {
    cwd: tmpdir(),
    encoding: 'utf8',
    timeout: 10000,
  }).status === 0;
const skipLint = !biomeStarts && !process.env.CI;
if (skipLint) {
  console.warn(
    'Skipping src/lint.test.ts: Biome cannot start on this machine (on Windows, Smart App Control may block ' +
      'biome.exe). CI still runs these tests; see README "Windows 11 with Smart App Control".',
  );
}

/** The args of a `biome ...` package.json script, with colours off for plain output. */
const scriptArgs = (script: string) => [...script.split(' ').slice(1), '--colors=off'];

let dir = '';

function run(script: string, files: Record<string, string>) {
  dir = mkdtempSync(`${tmpdir()}/lint-test-`);
  writeFileSync(`${dir}/biome.jsonc`, biomeText);
  for (const [path, text] of Object.entries(files)) {
    if (path.includes('/')) mkdirSync(`${dir}/${path.slice(0, path.lastIndexOf('/'))}`, { recursive: true });
    writeFileSync(`${dir}/${path}`, text);
  }
  const result = spawnSync(process.execPath, [biome, ...scriptArgs(script)], {
    cwd: dir,
    encoding: 'utf8',
    timeout: 10000,
  });
  expect(result.error).toBeUndefined();
  // Biome prints paths with backslashes on Windows; the checks below use /, as on Linux and in CI.
  return { status: result.status, output: (result.stdout + result.stderr).replaceAll('\\', '/') };
}

const lint = (files: Record<string, string>) => run(pkg.scripts.lint, files);

afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = '';
});

describe.skipIf(skipLint)('npm run lint (story 1.7)', () => {
  it('passes clean code', () => {
    const result = lint({ 'src/clean.ts': "export const items = ['a', 'b'].map(x => x.toUpperCase());\n" });
    // Two files: the fixture and the copied biome.jsonc.
    expect(result.output).toContain('Checked 2 files');
    expect(result.status).toBe(0);
  });

  it('fails double quotes as a format diagnostic and names the file', () => {
    const result = lint({ 'src/quotes.ts': 'export const a = "x";\n' });
    expect(result.status).toBe(1);
    expect(result.output).toContain('src/quotes.ts');
    expect(result.output).toContain('format');
  });

  it('fails 4-space indent as a format diagnostic and names the file', () => {
    const result = lint({ 'src/indent.ts': "export function f() {\n    return 'x';\n}\n" });
    expect(result.status).toBe(1);
    expect(result.output).toContain('src/indent.ts');
    expect(result.output).toContain('format');
  });

  it('fails a forEach callback that returns a value with useIterableCallbackReturn', () => {
    const result = lint({ 'src/each.ts': 'export const f = (xs: number[]) => xs.forEach(x => x + 1);\n' });
    expect(result.status).toBe(1);
    expect(result.output).toContain('useIterableCallbackReturn');
  });

  it('fails on a warning (an unused import) with noUnusedImports', () => {
    const result = lint({ 'src/unused.ts': "import { a } from './clean';\n\nexport const b = 'x';\n" });
    expect(result.status).toBe(1);
    expect(result.output).toContain('noUnusedImports');
  });

  it('ignores a parked file', () => {
    const result = lint({
      'src/clean.ts': "export const a = 'x';\n",
      'src/ui/scene/world.ts': 'export const f = (xs: number[]) => xs.forEach(x => x + "1");\n',
    });
    // Two files: src/clean.ts and the copied biome.jsonc.
    expect(result.output).toContain('Checked 2 files');
    expect(result.status).toBe(0);
  });
});

describe.skipIf(skipLint)('npm run format (story 1.7)', () => {
  it('rewrites double quotes to single quotes', () => {
    const result = run(pkg.scripts.format, { 'src/quotes.ts': 'export const a = "x";\n' });
    expect(result.status).toBe(0);
    expect(readFileSync(`${dir}/src/quotes.ts`, 'utf8')).toBe("export const a = 'x';\n");
  });
});
