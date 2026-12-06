// Deploy shape (story 3.8, AD-20). Vercel serves app/ as is: every file under api/ outside
// _lib is a function, and vercel.json decides the rest. These tests fail on a rewrite, a second
// handler or method, or an env file that could carry a key into git.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const appFile = (/** @type {string} */ path) => new URL(`../../${path}`, import.meta.url);
const read = (/** @type {string} */ path) => readFileSync(appFile(path), 'utf8');

const appDir = fileURLToPath(appFile(''));
const checkIgnore = (/** @type {string} */ path) =>
  spawnSync('git', ['check-ignore', '-q', path], { cwd: appDir, timeout: 10000 });

// Like src/lint.test.ts for Biome: if git cannot start, the .gitignore cases are skipped locally
// with a message. In CI (CI=true) they always run.
const gitStarts = spawnSync('git', ['--version'], { cwd: appDir, timeout: 10000 }).status === 0;
const skipGit = !gitStarts && !process.env.CI;
if (skipGit) {
  console.warn(
    'Skipping the .gitignore cases in api/_lib/deploy.test.js: git cannot start on this machine. CI still runs them.',
  );
}

/** @param {string} dir @returns {string[]} */
function functionFiles(dir) {
  return readdirSync(appFile(dir), { withFileTypes: true })
    .filter(entry => !entry.name.startsWith('_') && !entry.name.startsWith('.'))
    .flatMap(entry => (entry.isDirectory() ? functionFiles(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]));
}

describe('vercel.json', () => {
  it('has only the five build keys, no rewrites, routes or functions', () => {
    const config = JSON.parse(read('vercel.json'));
    const allowed = ['$schema', 'framework', 'installCommand', 'buildCommand', 'outputDirectory'];
    const extra = Object.keys(config).filter(key => !allowed.includes(key));
    expect(extra, `vercel.json has keys it may not have: ${extra.join(', ')}`).toEqual([]);
    expect(config).toMatchObject({
      framework: 'vite',
      buildCommand: 'npm run build && npm run check:bundle',
      outputDirectory: 'dist',
    });
  });
});

describe('api handlers', () => {
  it('has exactly the two adviser routes', () => {
    expect(functionFiles('api').sort()).toEqual(['api/adviser/index.js', 'api/adviser/status.js']);
  });

  it('api/adviser/index.js exports only POST', async () => {
    const mod = await import('../adviser/index.js');
    expect(Object.keys(mod)).toEqual(['POST']);
  });

  it('api/adviser/status.js exports only GET', async () => {
    const mod = await import('../adviser/status.js');
    expect(Object.keys(mod)).toEqual(['GET']);
  });
});

describe('env files', () => {
  it('.env.example names FTTT_API_KEY with no value and no other variable', () => {
    const vars = read('.env.example')
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line !== '' && !line.startsWith('#'));
    expect(vars).toEqual(['FTTT_API_KEY=']);
  });

  // Asks git itself, so rule order and any nested .gitignore count. The files need not exist.
  it.skipIf(skipGit).each([
    ['.env', 0],
    ['.env.local', 0],
    ['.env.preview.local', 0],
    ['.env.example', 1],
  ])('git check-ignore %s exits %i (0 = ignored)', (path, status) => {
    expect(checkIgnore(path).status).toBe(status);
  });
});
