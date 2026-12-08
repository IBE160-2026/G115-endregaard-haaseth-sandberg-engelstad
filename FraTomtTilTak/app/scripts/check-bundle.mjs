// NFR-2 on the built output (story 3.8): the browser bundle in dist/ may not hold the key,
// its name, the SDK or a direct Claude call. src/ai/secrets.test.ts checks the sources; this
// checks what Vite actually ships. CI and the Vercel build (vercel.json) run it after `npm run build`.
// It also checks that the build emitted both pages: the landing page (/) and the game (/spill/), each
// with its module script. The game page is a build input, not a file from publicDir (assets/).
// Usage: node scripts/check-bundle.mjs [dir]   (default: dist next to this script's package)

import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PATTERNS = ['FTTT_API_KEY', 'sk-ant-', '@anthropic-ai/sdk', 'api.anthropic.com', 'process.env'];

/** @param {string} dir */
function listFiles(dir) {
  /** @type {string[]} */
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...listFiles(path));
    else files.push(path);
  }
  return files;
}

/**
 * Reads every file under `dir` and returns one problem per file and pattern found.
 * An empty list means the bundle is clean.
 * @param {string} dir
 * @returns {string[]}
 */
export function scan(dir) {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    return [`${dir} is missing: run npm run build first`];
  }
  const files = listFiles(dir);
  if (files.length === 0) return [`${dir} is empty: run npm run build first`];
  /** @type {string[]} */
  const problems = [];
  for (const file of files) {
    // latin1 keeps every byte, so an ASCII pattern is found in text and binary files alike.
    const text = readFileSync(file, 'latin1');
    for (const pattern of PATTERNS) {
      if (text.includes(pattern)) problems.push(`${relative(dir, file)}: contains ${pattern}`);
    }
  }
  return problems;
}

/** The HTML pages the build must emit, relative to dist. */
export const PAGES = ['index.html', join('spill', 'index.html')];

/**
 * One problem per page in PAGES that is missing or has no `<script type="module"`.
 * Skipped (no problems) when `dir` itself is missing or empty: scan reports that.
 * @param {string} dir
 * @returns {string[]}
 */
export function checkPages(dir) {
  if (!existsSync(dir) || !statSync(dir).isDirectory() || readdirSync(dir).length === 0) return [];
  /** @type {string[]} */
  const problems = [];
  for (const page of PAGES) {
    const path = join(dir, page);
    if (!existsSync(path)) problems.push(`${page}: missing`);
    else if (!readFileSync(path, 'utf8').includes('<script type="module"')) problems.push(`${page}: no module script`);
  }
  return problems;
}

// realpath on both sides, so the script also runs when started through a symlink or junction.
const isMain = process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
if (isMain) {
  const dir = resolve(process.argv[2] ?? fileURLToPath(new URL('../dist', import.meta.url)));
  const problems = [...scan(dir), ...checkPages(dir)];
  if (problems.length > 0) {
    for (const problem of problems) console.error(`check:bundle: ${problem}`);
    process.exit(1);
  }
  console.log(`check:bundle: ${dir} is clean (${PATTERNS.length} patterns)`);
}
