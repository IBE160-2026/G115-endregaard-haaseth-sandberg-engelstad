import { describe, expect, it } from 'vitest';
import { parked } from '../../vite.config';

// AD-16: student-facing text lives only in src/content. This scans the string and template
// literals in src/ui/**/*.ts for text between tags and for literal aria-label, title, placeholder
// and alt values. Interpolated ${…} values are allowed: they come from src/content.

/** Stands in for each ${…} in a template literal (a private-use character, never in real text). */
const HOLE = '';

const sources = import.meta.glob<string>('./**/*.ts', { query: '?raw', import: 'default', eager: true });

/** The string and template literals in TypeScript source, with each ${…} replaced by HOLE. */
function literals(source: string): string[] {
  const out: string[] = [];
  let i = 0;
  const n = source.length;

  // Reads a template literal starting after its opening backtick; returns its text.
  function template(): string {
    let text = '';
    while (i < n) {
      const c = source[i];
      if (c === '\\') {
        text += source.slice(i, i + 2);
        i += 2;
      } else if (c === '`') {
        i++;
        return text;
      } else if (c === '$' && source[i + 1] === '{') {
        i += 2;
        code(1);
        text += HOLE;
      } else {
        text += c;
        i++;
      }
    }
    return text;
  }

  // Reads code until the brace depth drops to zero (or the end), collecting literals on the way.
  function code(depth: number) {
    while (i < n) {
      const c = source[i];
      if (c === '/' && source[i + 1] === '/') {
        while (i < n && source[i] !== '\n') i++;
      } else if (c === '/' && source[i + 1] === '*') {
        const end = source.indexOf('*/', i + 2);
        i = end < 0 ? n : end + 2;
      } else if (c === "'" || c === '"') {
        let text = '';
        i++;
        while (i < n && source[i] !== c && source[i] !== '\n') {
          if (source[i] === '\\') {
            text += source.slice(i, i + 2);
            i += 2;
          } else text += source[i++];
        }
        i++;
        out.push(text);
      } else if (c === '`') {
        i++;
        out.push(template());
      } else if (c === '{') {
        depth++;
        i++;
      } else if (c === '}') {
        depth--;
        i++;
        if (depth === 0) return;
      } else i++;
    }
  }

  code(Number.POSITIVE_INFINITY);
  return out;
}

const WORD = /\p{L}{2,}/u;
const TAG = /<\/?[a-zA-Z][^<>]*>/g;
const ATTR = /\b(aria-label|title|placeholder|alt)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
// A literal assigned to a text property, or passed as the value of a text attribute to setAttribute.
const PROP = /\.(textContent|innerText|title)\s*=\s*(['"`])((?:\\.|(?!\2)[^\\])*)\2/g;
const SET_ATTR =
  /setAttribute\(\s*(['"])(aria-label|aria-description|title|alt|placeholder)\1\s*,\s*(['"`])((?:\\.|(?!\3)[^\\])*)\3/g;
const INTERPOLATION = /\$\{[^}]*\}/g;

/** The hard-coded student-facing texts in one source file. */
function hardCodedText(source: string): string[] {
  const found: string[] = [];
  for (const literal of literals(source)) {
    if (!TAG.test(literal)) continue;
    TAG.lastIndex = 0;
    for (const segment of literal.split(TAG)) {
      const text = segment.replaceAll(HOLE, '').replace(/&[a-zA-Z]+;/g, '');
      if (WORD.test(text)) found.push(text.trim());
    }
    for (const m of literal.matchAll(ATTR)) {
      const value = (m[2] ?? m[3]).replaceAll(HOLE, '').trim();
      if (value) found.push(`${m[1]}="${value}"`);
    }
  }
  for (const m of source.matchAll(PROP)) {
    if (WORD.test(m[3].replace(INTERPOLATION, ''))) found.push(`${m[1]} = ${m[3]}`);
  }
  for (const m of source.matchAll(SET_ATTR)) {
    if (WORD.test(m[4].replace(INTERPOLATION, ''))) found.push(`${m[2]}: ${m[4]}`);
  }
  return found;
}

/** Fixture source: `#{` stands for an interpolation opener, so the fixtures stay plain strings. */
const scan = (fixture: string) => hardCodedText(fixture.replaceAll('#{', '\u0024{'));

describe('hardCodedText', () => {
  it('finds text between tags and literal attribute values', () => {
    expect(scan('const a = `<p>Hei du</p>`;')).toEqual(['Hei du']);
    expect(scan("const a = '<b>Neste</b>';")).toEqual(['Neste']);
    expect(scan('const a = `<button aria-label="Lukk"></button>`;')).toEqual(['aria-label="Lukk"']);
    expect(scan("const a = `<img alt='Bygget'>`;")).toEqual(['alt="Bygget"']);
    expect(scan('const a = `<p>#{x} etasjer</p>`;')).toEqual(['etasjer']);
  });

  it('finds literal text set through DOM properties and setAttribute', () => {
    expect(scan("el.textContent = 'Neste';")).toEqual(['textContent = Neste']);
    expect(scan('el.innerText = "Hei du";')).toEqual(['innerText = Hei du']);
    expect(scan("btn.title = 'Lukk';")).toEqual(['title = Lukk']);
    expect(scan("el.setAttribute('aria-label', 'Lukk');")).toEqual(['aria-label: Lukk']);
    expect(scan("el.setAttribute('placeholder', `Skriv #{n} uker`);")).toHaveLength(1);
  });

  it('allows DOM properties and setAttribute values from content', () => {
    expect(scan("el.textContent = T.next; el.textContent = '';")).toEqual([]);
    expect(scan("el.setAttribute('aria-label', T.close); el.setAttribute('data-action', 'step');")).toEqual([]);
    expect(scan('el.textContent = `#{T.a} #{n}`;')).toEqual([]);
  });

  it('allows interpolated values, numbers, empty alt and plain code', () => {
    expect(scan('const a = `<p>#{T.x}</p><span aria-label="#{T.y}">#{i + 1}</span>`;')).toEqual([]);
    expect(scan('const a = `<img alt="">`; const b = `<a href="##{id}">#{t}</a>`;')).toEqual([]);
    expect(scan("const s = el.closest<HTMLElement>('[data-action]'); if (a > b && c < d) f();")).toEqual([]);
    expect(scan('// <p>Kommentar</p>\nconst a = 1; /* <b>Tekst</b> */')).toEqual([]);
    expect(scan('const a = `<p>#{`<b>#{x}</b>`}</p>`;')).toEqual([]);
  });

  it('finds text in a template nested in an interpolation', () => {
    expect(scan('const a = `<p>#{ok ? `<b>Ja</b>` : x}</p>`;')).toEqual(['Ja']);
  });
});

/** Non-test, non-parked files in src/ui and its subfolders. */
const isScanned = (path: string) => !path.endsWith('.test.ts') && !parked.includes(`src/ui/${path.slice(2)}`);

describe('src/ui has no hard-coded student-facing text (AD-16)', () => {
  const files = Object.entries(sources).filter(([path]) => isScanned(path));

  it('scans the ui files', () => {
    expect(files.map(([path]) => path)).toContain('./frame.ts');
  });

  it.each(files)('%s', (_path, source) => {
    expect(hardCodedText(source)).toEqual([]);
  });
});
