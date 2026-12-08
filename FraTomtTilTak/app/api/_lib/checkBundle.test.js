// The bundle scan (story 3.8): scripts/check-bundle.mjs on temporary folders, no build needed.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { checkPages, PATTERNS, scan } from '../../scripts/check-bundle.mjs';

const script = fileURLToPath(new URL('../../scripts/check-bundle.mjs', import.meta.url));
/** @type {string[]} */
const dirs = [];

function bundle(/** @type {Record<string, string>} */ files) {
  const dir = mkdtempSync(join(tmpdir(), 'fttt-bundle-'));
  dirs.push(dir);
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(dir, name, '..'), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}

/** Both pages the build must emit, each with its module script. */
const PAGE = '<!doctype html><script type="module" crossorigin src="/assets/main.js"></script>';
const pages = { 'index.html': PAGE, 'spill/index.html': PAGE };

const run = (/** @type {string} */ dir) => spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('check:bundle', () => {
  it('passes a clean bundle', () => {
    const dir = bundle({ ...pages, 'assets/index.js': 'fetch("/api/adviser")' });
    expect(scan(dir)).toEqual([]);
    expect(checkPages(dir)).toEqual([]);
    expect(run(dir).status).toBe(0);
  });

  it.each(PATTERNS)('fails on %s and names the file and pattern', pattern => {
    const dir = bundle({ 'assets/chunk.js': `const x = "${pattern}";` });
    expect(scan(dir)).toEqual([`${join('assets', 'chunk.js')}: contains ${pattern}`]);
  });

  it('exits 1 on a leaked key name', () => {
    const result = run(bundle({ 'assets/index.js': 'env.FTTT_API_KEY' }));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`${join('assets', 'index.js')}: contains FTTT_API_KEY`);
  });

  it('exits 1 when dist is empty', () => {
    const dir = bundle({});
    expect(scan(dir)).toEqual([`${dir} is empty: run npm run build first`]);
    const result = run(dir);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('run npm run build first');
  });

  it('exits 1 when dist is missing', () => {
    const missing = join(bundle({}), 'dist');
    expect(scan(missing)).toEqual([`${missing} is missing: run npm run build first`]);
    const result = run(missing);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('run npm run build first');
  });

  it('exits 1 when the game page spill/index.html is missing', () => {
    const dir = bundle({ 'index.html': PAGE, 'assets/index.js': '' });
    expect(checkPages(dir)).toEqual([`${join('spill', 'index.html')}: missing`]);
    const result = run(dir);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('spill');
  });

  it('exits 1 when a page has no module script', () => {
    const dir = bundle({ 'index.html': '<!doctype html>', 'spill/index.html': PAGE });
    expect(checkPages(dir)).toEqual(['index.html: no module script']);
    expect(run(dir).status).toBe(1);
  });
});
