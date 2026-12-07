// AD-11 (story 3.6): the adviser only explains. No file in src/ai can reach the playthrough's writer or
// the store: it imports neither `reduce`, `dispatch`, `Store` nor `createStore`, imports nothing from the
// store, and calls neither `dispatch(` nor `setUi(`. Replies go to UiState through the view, never from here.
import { describe, expect, it } from 'vitest';
import { codeOnly, resolve, specifiers } from '../../test/scan';

const aiFiles = import.meta.glob(['./**/*.{ts,tsx,mts,js,mjs}', '!./**/*.test.*'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const FORBIDDEN_NAMES = ['reduce', 'dispatch', 'Store', 'createStore'];

/** The names a file imports or re-exports by name (`import { a, b as c }` gives a and b), and namespace imports. */
function importedNames(text: string): string[] {
  const clauses = /\b(?:import|export)\s+(?:type\s+)?([^'"`;]*?)\s*from\s*['"][^'"]+['"]/g;
  const names: string[] = [];
  for (const [, clause] of text.matchAll(clauses)) {
    const braces = /\{([^}]*)\}/.exec(clause);
    if (braces) {
      for (const part of braces[1].split(',')) {
        const name = part
          .trim()
          .replace(/^type\s+/, '')
          .split(/\s+as\s+/)[0]
          .trim();
        if (name) names.push(name);
      }
    }
    // A default import (`import reduce from …`) before any braces.
    const head = clause.replace(/\{[^}]*\}/, '').replace(/\*\s+as\s+\w+/, '');
    for (const name of head.split(',').map(s => s.trim())) if (/^\w+$/.test(name)) names.push(name);
  }
  return names;
}

/** What breaks AD-11 in one file at app-relative path `file` (e.g. `src/ai/ask.ts`). */
function violations(file: string, text: string): string[] {
  const found: string[] = [];
  for (const spec of specifiers(text)) {
    const target = resolve(file, spec).replace(/\.(ts|js)$/, '');
    if (target === 'src/ui/store' || /(^|\/)store$/.test(spec.replace(/\.(ts|js)$/, ''))) {
      found.push(`${file}: imports the store ('${spec}')`);
    }
  }
  // A namespace import or `export *` of the playthrough or the view would bring reduce or the store in unnamed.
  const wholesale = /\b(?:import\s+\*\s+as\s+\w+|export\s+\*(?:\s+as\s+\w+)?)\s+from\s*['"]([^'"]+)['"]/g;
  for (const [, spec] of text.matchAll(wholesale)) {
    const target = resolve(file, spec).replace(/\.(ts|js)$/, '');
    if (target === 'src/engine/playthrough' || target.startsWith('src/ui/')) {
      found.push(`${file}: imports all of '${spec}'`);
    }
  }
  for (const name of importedNames(text)) {
    if (FORBIDDEN_NAMES.includes(name)) found.push(`${file}: imports ${name}`);
  }
  const code = codeOnly(text);
  // `.reduce(` on an array is fine; a bare `dispatch(` or any `setUi(` is not.
  if (/(^|[^.\w])dispatch\s*\(|\.dispatch\s*\(/.test(code)) found.push(`${file}: calls dispatch(`);
  if (/\bsetUi\s*\(/.test(code)) found.push(`${file}: calls setUi(`);
  return found;
}

describe('src/ai cannot change the playthrough (AD-11): the checker', () => {
  it.each([
    ["import { reduce } from '../engine/playthrough';", 'imports reduce'],
    ["import { type Playthrough, reduce as r } from '../engine/playthrough';", 'imports reduce'],
    ["import type { Store } from '../ui/store';", 'imports the store'],
    ["import { createStore } from './somewhere';", 'imports createStore'],
    ["export { dispatch } from './somewhere';", 'imports dispatch'],
    ['store.dispatch({ type: "setFloors" });', 'calls dispatch('],
    ['dispatch(command);', 'calls dispatch('],
    ['ui.setUi({ messages: [] });', 'calls setUi('],
    ["import * as pt from '../engine/playthrough';\npt.reduce(s, c);", "imports all of '../engine/playthrough'"],
    ["export * from '../engine/playthrough';", "imports all of '../engine/playthrough'"],
    ["import * as ui from '../ui/app';", "imports all of '../ui/app'"],
  ])('flags %s', (source, message) => {
    expect(violations('src/ai/x.ts', source).join('\n')).toContain(message);
  });

  it.each([
    ['const total = items.reduce((sum, x) => sum + x, 0);'],
    ["import { type Playthrough, type Step } from '../engine/playthrough';"],
    ['// dispatch(command) and setUi( in a comment'],
    ["const s = 'dispatch(command)';"],
  ])('passes %s', source => {
    expect(violations('src/ai/x.ts', source)).toEqual([]);
  });
});

describe('src/ai cannot change the playthrough (AD-11)', () => {
  it('scans the ai files', () => {
    expect(Object.keys(aiFiles)).toContain('./ask.ts');
    expect(Object.keys(aiFiles)).toContain('./facts.ts');
  });

  it('no file imports reduce, dispatch, Store or createStore, or calls dispatch( or setUi(', () => {
    const found = Object.entries(aiFiles).flatMap(([path, text]) => violations(`src/ai/${path.slice(2)}`, text));
    expect(found).toEqual([]);
  });

  it('facts.ts uses Array.prototype.reduce, and that does not count', () => {
    expect(codeOnly(aiFiles['./facts.ts'])).toMatch(/\.reduce\(/);
  });
});
