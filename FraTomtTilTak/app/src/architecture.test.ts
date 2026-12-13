// The spine's import arrows (ARCHITECTURE-SPINE.md, "Arrows are the only allowed imports"):
// engine → engine; content → content, engine; ai → ai, content, engine; the view (ui/, main.ts,
// landing*.ts and the other listed files at src/) → anything in src, and package.json; api → api.
// A source file in no layer fails. Nothing imports from 02. Arkiv, test files included, and nothing
// imports a parked v0.5 file (story 1.6). Parked files are not scanned as sources.
import { describe, expect, it } from 'vitest';
import { computedImport, resolve, specifiers } from '../test/scan';
import { parked } from '../vite.config';

const srcFiles = import.meta.glob(['./**/*.{ts,tsx,mts,js,mjs}', '!./**/*.test.*'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const apiFiles = import.meta.glob(['../api/**/*.{js,mjs,cjs,ts}', '!../api/**/*.test.*'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const testFiles = import.meta.glob(['./**/*.test.*', '../api/**/*.test.*'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/** `root` is a file at the app root, e.g. package.json, which only the view may read (src/version.ts). */
type Layer = 'engine' | 'content' | 'ai' | 'view' | 'api' | 'root';

const allowed: Record<Layer, Layer[]> = {
  engine: ['engine'],
  content: ['content', 'engine'],
  ai: ['ai', 'content', 'engine'],
  view: ['view', 'ai', 'content', 'engine', 'root'],
  api: ['api'],
  root: [],
};

/** The view: ui/, the entry point, the landing page, and the small shell files beside them. */
const view = /^src\/(ui\/|main(\.ts)?$|landing[^/]*$|version(\.ts)?$|node\.d\.ts$|styles\.css$)/;

/** The layer of an app-relative path (e.g. `src/ui/app.ts`), or undefined if it is in none. */
function layerOf(path: string): Layer | undefined {
  if (path.startsWith('<outside>')) return undefined;
  if (path.startsWith('api/')) return 'api';
  if (!path.includes('/')) return 'root';
  if (/^src\/(engine|content|ai)\//.test(path)) return path.split('/')[1] as Layer;
  if (view.test(path)) return 'view';
  return undefined;
}

const withoutExt = (path: string) => path.replace(/\.(ts|tsx|mts|js|mjs|cjs)$/, '');
const parkedPaths = new Set(parked.map(withoutExt));
const fromArchive = (spec: string) => /02\. Arkiv|AI_BYGGplant/.test(spec);

/** Arrow violations in one source file at app-relative path `file` (e.g. `src/content/adviser.ts`). */
function arrowViolations(file: string, text: string): string[] {
  const from = layerOf(file);
  if (!from) return [`${file}: is in no layer of the spine`];
  const found: string[] = [];
  if (computedImport(text)) found.push(`${file}: has a dynamic import with a computed path`);
  for (const spec of specifiers(text)) {
    if (fromArchive(spec)) {
      found.push(`${file}: imports from the archive ('${spec}')`);
      continue;
    }
    if (!spec.startsWith('.')) {
      if (from === 'engine') found.push(`${file}: engine imports the package '${spec}'`);
      continue;
    }
    const target = resolve(file, spec);
    if (parkedPaths.has(withoutExt(target))) found.push(`${file}: imports the parked file '${spec}'`);
    const to = layerOf(target);
    if (!to || !allowed[from].includes(to)) found.push(`${file}: ${from} → ${to ?? 'outside the layers'} ('${spec}')`);
  }
  return found;
}

describe('spine arrows: the checker', () => {
  it.each([
    ['src/content/adviser.ts', "import type { R } from '../ai/ask';", "content → ai ('../ai/ask')"],
    ['src/engine/draws.ts', "import { x } from '../content/format';", "engine → content ('../content/format')"],
    ['src/ai/ask.ts', "import { frameHtml } from '../ui/frame';", "ai → view ('../ui/frame')"],
    ['api/_lib/adviser.js', "import { guard } from '../../src/ai/guard';", "api → ai ('../../src/ai/guard')"],
    ['api/_lib/adviser.js', "import { m } from '../../src/main';", "api → view ('../../src/main')"],
    ['src/engine/draws.ts', "import * as THREE from 'three';", "engine imports the package 'three'"],
    ['src/engine/units.ts', "import pkg from '../../package.json';", "engine → root ('../../package.json')"],
    [
      'src/ui/app.ts',
      "import x from '../../../planlegging/epics.md';",
      "view → outside the layers ('../../../planlegging/epics.md')",
    ],
    // Climbing above the app must not land back on an app path.
    [
      'src/ui/app.ts',
      "import pkg from '../../../package.json';",
      "view → outside the layers ('../../../package.json')",
    ],
    [
      'src/ui/app.ts',
      "import { h } from '../../../api/_lib/x.js';",
      "view → outside the layers ('../../../api/_lib/x.js')",
    ],
    ['src/ui/app.ts', "import { s } from '../rules';", "view → outside the layers ('../rules')"],
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a planted source snippet, not a template
    ['src/ui/app.ts', 'const m = await import(`./${name}`);', 'has a dynamic import with a computed path'],
  ])('%s: fails on %s', (file, snippet, message) => {
    expect(arrowViolations(file, snippet)).toEqual([`${file}: ${message}`]);
  });

  it('fails on a source file in no layer, e.g. a new src/rules.ts or src/state/ folder', () => {
    expect(arrowViolations('src/rules.ts', '')).toEqual(['src/rules.ts: is in no layer of the spine']);
    expect(arrowViolations('src/state/store.ts', '')).toEqual(['src/state/store.ts: is in no layer of the spine']);
  });

  it('fails on any import from the archive, from any layer', () => {
    const spec = '../../../02. Arkiv/AI_BYGGplant/server/x';
    expect(arrowViolations('src/ui/app.ts', `import { y } from '${spec}';`)).toEqual([
      `src/ui/app.ts: imports from the archive ('${spec}')`,
    ]);
  });

  it('passes the allowed arrows', () => {
    const ok: [string, string][] = [
      ['src/engine/data/params.ts', "import { roundDiv } from '../units';"],
      ['src/content/adviser.ts', "import { params } from '../engine/data/params';"],
      ['src/ai/ask.ts', "import { fallbackLine } from '../content/adviser';"],
      ['src/ui/app.ts', "import { mountLanding } from '../landing';"],
      ['src/main.ts', "import './styles.css';"],
      ['src/version.ts', "import pkg from '../package.json';"],
      ['api/adviser/index.js', "import { handleAdviser } from '../_lib/adviser.js';"],
      ['api/_lib/adviser.js', "import Anthropic from '@anthropic-ai/sdk';"],
    ];
    for (const [file, snippet] of ok) expect(arrowViolations(file, snippet), file).toEqual([]);
  });
});

describe('spine arrows: the code follows them', () => {
  const appPath = (key: string) => (key.startsWith('../') ? key.slice(3) : `src/${key.slice(2)}`);
  const files = [...Object.entries(srcFiles), ...Object.entries(apiFiles)]
    .map(([key, text]) => [appPath(key), text] as const)
    .filter(([file]) => !parked.includes(file));

  it('scans src and api', () => {
    expect(files.filter(([f]) => f.startsWith('src/')).length).toBeGreaterThan(10);
    expect(files.filter(([f]) => f.startsWith('api/')).length).toBeGreaterThan(3);
  });

  it('every parked source file is among the scanned paths, so the parked filter matches', () => {
    const scanned = new Set(Object.keys(srcFiles).map(appPath));
    for (const path of parked.filter(p => !/\.test\./.test(p))) expect(scanned.has(path), path).toBe(true);
  });

  it('no file imports against the arrows', () => {
    expect(files.flatMap(([file, text]) => arrowViolations(file, text))).toEqual([]);
  });

  it('no test file imports from the archive either', () => {
    // Only real import lines: test files hold planted import snippets inside strings.
    const importLines = (text: string) =>
      [...text.matchAll(/^\s*(?:import|export)\b[^;'"`]*?(?:from\s*)?['"]([^'"]+)['"]/gm)].map(m => m[1]);
    const found = Object.entries(testFiles).flatMap(([key, text]) =>
      importLines(text)
        .filter(fromArchive)
        .map(spec => `${appPath(key)}: imports from the archive ('${spec}')`),
    );
    expect(Object.keys(testFiles).length).toBeGreaterThan(10);
    expect(found).toEqual([]);
  });
});

/** Static, non-type imports in a file (a dynamic import() and `import type` are not followed). */
const staticImports = (text: string) =>
  [
    ...text.matchAll(
      /^\s*(?:import|export)\s+(?!type\b)[^'"`;]*?from\s*['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]/gm,
    ),
  ].map(m => (m[1] ?? m[2]).split('?')[0]);

describe('lazy 3D (story 2.4): three never reaches the entry chunk', () => {
  const sourceAt = (path: string) =>
    srcFiles[`./${path.slice(4)}.ts`] ?? srcFiles[`./${path.slice(4)}`] ?? srcFiles[`./${path.slice(4)}/index.ts`];

  /** Every src file reachable from main.ts through static imports, and the packages they import. */
  function reachable(): { files: Set<string>; packages: Set<string> } {
    const files = new Set<string>();
    const packages = new Set<string>();
    const queue = ['src/main'];
    while (queue.length > 0) {
      const path = queue.pop() as string;
      if (files.has(path)) continue;
      const text = sourceAt(path);
      if (text === undefined) continue;
      files.add(path);
      for (const spec of staticImports(text)) {
        if (!spec.startsWith('.')) packages.add(spec);
        else queue.push(resolve(path, spec).replace(/\.ts$/, ''));
      }
    }
    return { files, packages };
  }

  it('the entry reaches the app and the card, but not three or the 3D modules', () => {
    const { files, packages } = reachable();
    expect(files).toContain('src/ui/app');
    expect(files).toContain('src/ui/scene/card');
    for (const pkg of packages) expect(pkg.startsWith('three'), pkg).toBe(false);
    for (const lazy of ['view3d', 'building', 'materials', 'sky']) expect(files).not.toContain(`src/ui/scene/${lazy}`);
  });
});

describe('part names (story 2.6 review): one source, no cycle', () => {
  it('content/parts.ts imports types only, so the landing page bundles no engine code through it', () => {
    expect(staticImports(srcFiles['./content/parts.ts'])).toEqual([]);
  });

  it('content/durations.ts does not import content/schedule.ts, which imports it', () => {
    expect(staticImports(srcFiles['./content/schedule.ts'])).toContain('./durations');
    expect(specifiers(srcFiles['./content/durations.ts'])).not.toContain('./schedule');
  });
});

describe('three 0.186: no removed API', () => {
  it('no source sets PCFSoftShadowMap, which three replaces with PCFShadowMap and a console warning', () => {
    const using = Object.entries(srcFiles)
      .filter(([, text]) => text.includes('PCFSoftShadowMap'))
      .map(([path]) => path);
    expect(using).toEqual([]);
  });
});
