import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Round 3 (exp): a merge once left conflict markers in styles.css, and the browser silently dropped the rules
// after them. This scan fails on any marker line in the app's own text files.
const root = fileURLToPath(new URL('..', import.meta.url));
const DIRS = ['src', 'e2e', 'api', 'eval', 'docs', 'scripts', 'test'];
const SKIP = new Set(['node_modules', 'dist', 'test-results', 'playwright-report']);
const TEXT = /\.(ts|tsx|mts|js|mjs|cjs|css|html|json|jsonc|md|txt|yml|yaml)$/;
/** In code and CSS a bare `=======` line is a marker; in markdown it can be a setext heading underline. */
const CODE = /\.(ts|tsx|mts|js|mjs|cjs|css|html|json|jsonc)$/;

function files(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e): string[] => {
    if (SKIP.has(e.name)) return [];
    const path = `${dir}/${e.name}`;
    if (e.isDirectory()) return files(path);
    return TEXT.test(e.name) ? [path] : [];
  });
}

/** The marker lines of one file, as `path:line: text`. */
function markerLines(path: string, text: string): string[] {
  const lines = text.split(/\r?\n/);
  const opened = lines.some(l => l.startsWith('<<<<<<< '));
  return lines.flatMap((line, i) => {
    const marker =
      line.startsWith('<<<<<<< ') || line.startsWith('>>>>>>> ') || (line === '=======' && (CODE.test(path) || opened));
    return marker ? [`${path}:${i + 1}: ${line}`] : [];
  });
}

describe('merge-conflict markers', () => {
  it('finds the three marker lines, and not a markdown heading underline', () => {
    const conflict = ['a {', '<<<<<<< HEAD', '  color: red;', '=======', '  color: blue;', '>>>>>>> branch', '}'];
    expect(markerLines('x.css', conflict.join('\n'))).toHaveLength(3);
    expect(markerLines('x.md', 'Title\n=======\n\nText')).toEqual([]);
    expect(markerLines('x.ts', 'const a = 1;\n=======\n')).toHaveLength(1);
  });

  it('no file in the app has a conflict marker line', () => {
    const all = DIRS.flatMap(d => files(`${root}${d}`));
    expect(all.length).toBeGreaterThan(50);
    const found = all.flatMap(path => markerLines(path, readFileSync(path, 'utf8')));
    expect(found).toEqual([]);
  });
});
