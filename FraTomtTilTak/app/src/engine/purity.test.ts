// AD-1: src/engine is pure. It has no DOM, three, fetch, Date, Math.random, localStorage or
// process, and imports nothing outside itself (so nothing from ui, ai or content, and no package).
// Test files are skipped: the data tests read planning documents with ?raw on purpose.
import { describe, expect, it } from 'vitest';
import { codeOnly, computedImport, resolve, specifiers } from '../../test/scan';

const sources = import.meta.glob(['./**/*.{ts,tsx,mts,js,mjs}', '!./**/*.test.*'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const banned: [string, RegExp][] = [
  ['the DOM', /\b(document|window|navigator|HTMLElement)\b/],
  ['fetch', /\bfetch\b/],
  ['Date', /\bDate\b/],
  ['Math.random', /\bMath\s*\.\s*random\b/],
  ['localStorage', /\blocalStorage\b/],
  ['process', /\bprocess\b/],
  ['performance', /\bperformance\b/],
  ['crypto', /\bcrypto\b/],
  ['a timer', /\b(setTimeout|setInterval|setImmediate|requestAnimationFrame)\b/],
  ['the global object', /\b(globalThis|self)\b/],
];

const inEngine = (path: string) => path === 'src/engine' || path.startsWith('src/engine/');

/** AD-1 violations in one engine file at app-relative path `file`. Empty when it is pure. */
function purityViolations(file: string, text: string): string[] {
  const code = codeOnly(text);
  const found = banned.filter(([, re]) => re.test(code)).map(([name]) => `${file}: uses ${name}`);
  if (computedImport(text)) found.push(`${file}: has a dynamic import with a computed path`);
  for (const spec of specifiers(text)) {
    if (!spec.startsWith('.')) found.push(`${file}: imports the package '${spec}'`);
    else if (!inEngine(resolve(file, spec))) found.push(`${file}: imports '${spec}' from outside src/engine`);
  }
  return found;
}

describe('AD-1 purity checker', () => {
  const at = 'src/engine/rule.ts';
  it.each([
    ['Math.random', 'export const u = () => Math.random();'],
    ['Date', 'export const now = Date.now();'],
    ['fetch', "export const get = () => fetch('/x');"],
    ['the DOM', 'export const w = window.innerWidth;'],
    ['the DOM', "document.querySelector('#app');"],
    ['localStorage', "localStorage.getItem('k');"],
    ['process', 'const k = process.env.K;'],
    ['performance', 'const t = performance.now();'],
    ['crypto', 'const id = crypto.randomUUID();'],
    ['a timer', 'setTimeout(() => {}, 10);'],
    ['the global object', "const d = globalThis['Date'];"],
    // A string holding // or /* must not hide the code after it.
    ['Date', "const p = 'a//b'; const t = Date.now();"],
    ['Math.random', "const p = 'a/*b'; const u = Math.random(); // */"],
    // Code inside a template literal's ${…} is code.
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a planted source snippet, not a template
    ['Date', 'const s = `week ${Date.now()}`;'],
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a planted source snippet, not a template
    ['Math.random', 'const s = `a ${`b ${Math.random()}`}`;'],
  ])('fails on %s', (name, snippet) => {
    expect(purityViolations(at, snippet)).toEqual([`${at}: uses ${name}`]);
  });

  it.each([
    ["import * as THREE from 'three';", "imports the package 'three'"],
    ["import { x } from '../ui/frame';", "imports '../ui/frame' from outside src/engine"],
    ["import type { A } from '../ai/ask';", "imports '../ai/ask' from outside src/engine"],
    ["export { f } from '../content/format';", "imports '../content/format' from outside src/engine"],
    ["const m = await import('../ui/app');", "imports '../ui/app' from outside src/engine"],
    ['const m = await import(`../ui/app`);', "imports '../ui/app' from outside src/engine"],
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a planted source snippet, not a template
    ['const m = await import(`../ui/${name}`);', 'has a dynamic import with a computed path'],
    ['const m = await import(path);', 'has a dynamic import with a computed path'],
    ["import { x } from '../../../../02. Arkiv/x';", "imports '../../../../02. Arkiv/x' from outside src/engine"],
  ])('fails on %s', (snippet, message) => {
    expect(purityViolations(at, snippet)).toEqual([`${at}: ${message}`]);
  });

  it('allows an import of the engine folder itself', () => {
    expect(purityViolations('src/engine/data/x.ts', "import { drawAll } from '..';")).toEqual([]);
  });

  it('passes engine imports, and words in comments and strings', () => {
    const ok = [
      "import { roundDiv } from './units';",
      "import { params } from './data/params';",
      '// The process of drawing; window and Date are only words here.',
      "const label = 'Updated (process, Date)';",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: a planted source snippet, not a template
      'const url = `https://example.test/${label}`;',
      '/* Math.random() in a block comment */',
    ].join('\n');
    expect(purityViolations('src/engine/rule.ts', ok)).toEqual([]);
    expect(purityViolations('src/engine/data/x.ts', "import { roundDiv } from '../units';")).toEqual([]);
  });
});

describe('AD-1 src/engine is pure', () => {
  it('scans the engine sources', () => {
    expect(Object.keys(sources).length).toBeGreaterThanOrEqual(4);
  });

  it('no engine file breaks AD-1', () => {
    const found = Object.entries(sources).flatMap(([key, text]) =>
      purityViolations(`src/engine/${key.slice(2)}`, text),
    );
    expect(found).toEqual([]);
  });
});
