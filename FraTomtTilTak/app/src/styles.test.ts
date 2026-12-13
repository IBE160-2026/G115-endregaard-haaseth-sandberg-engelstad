import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import design from '../../planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/DESIGN.md?raw';

// Story 2.2: styles.css carries the DESIGN.md tokens as CSS custom properties. Story 2.11: with DESIGN.md's
// values ("Filmisk": a dark frame and cream cards), readable contrast, and fonts served from the app.
// Vitest turns CSS imports (also ?raw) into empty strings, so the file is read from disk.
const css = readFileSync(fileURLToPath(new URL('./styles.css', import.meta.url)), 'utf8');

/** The front matter lines of DESIGN.md; a checkout may have CRLF line ends. */
const frontMatter = design.split('\n---')[0].split(/\r?\n/);

/** The section's lines, up to the next top-level key. */
function sectionLines(section: string): string[] {
  const start = frontMatter.indexOf(`${section}:`);
  const end = frontMatter.findIndex((line, i) => i > start && /^\S/.test(line));
  return frontMatter.slice(start + 1, end === -1 ? undefined : end);
}

/** The keys of one top-level section in DESIGN.md's front matter, e.g. `colors`. */
function tokenKeys(section: string): string[] {
  return sectionLines(section).flatMap(line => /^ {2}'?([\w-]+)'?:/.exec(line)?.[1] ?? []);
}

/** The flat values of one section, e.g. `{ 'surface-app': '#0f0e0c' }` (quotes and comments dropped). */
function tokenValues(section: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const line of sectionLines(section)) {
    const m = /^ {2}'?([\w-]+)'?:\s*(?:'([^']*)'|([^\s#]+))/.exec(line);
    if (m) values[m[1]] = m[2] ?? m[3];
  }
  return values;
}

/** Each typography token's size, weight and whether it is the serif, e.g. `{ title: { size: '40px', weight: '400', serif: true } }`. */
function typeTokens(): Record<string, { size: string; weight: string; serif: boolean }> {
  const tokens: Record<string, { size: string; weight: string; serif: boolean }> = {};
  let name = '';
  for (const line of sectionLines('typography')) {
    const key = /^ {2}([\w-]+):\s*$/.exec(line);
    if (key) {
      name = key[1];
      tokens[name] = { size: '', weight: '', serif: false };
    }
    const size = /^ {4}fontSize:\s*(\S+)/.exec(line);
    const weight = /^ {4}fontWeight:\s*'?(\d+)'?/.exec(line);
    if (size) tokens[name].size = size[1];
    if (weight) tokens[name].weight = weight[1];
    if (/^ {4}fontFamily: 'Instrument Serif/.test(line)) tokens[name].serif = true;
  }
  return tokens;
}

/** A custom property's value in styles.css's `:root`, e.g. `--gold` → `#c8a96a`. */
function rootValue(name: string): string | undefined {
  const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}', css.indexOf(':root {')));
  return new RegExp(`^ *--${name}:\\s*([^;]+);`, 'm').exec(root)?.[1].trim();
}

const property = (name: string) => new RegExp(`^ *--${name}:`, 'm');

/** WCAG 2 contrast ratio of two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map(i => {
      const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('styles.css tokens (DESIGN.md)', () => {
  const sections: [string, (key: string) => string][] = [
    ['colors', key => key],
    ['typography', key => `type-${key}`],
    ['rounded', key => `radius-${key}`],
    ['spacing', key => (/^\d+$/.test(key) ? `space-${key}` : key)],
  ];

  it.each(sections)('has every %s token as a custom property', (section, name) => {
    const keys = tokenKeys(section);
    expect(keys.length).toBeGreaterThan(3);
    const missing = keys.map(name).filter(n => !property(n).test(css));
    expect(missing).toEqual([]);
  });

  it.each(sections.filter(([s]) => s !== 'typography'))('gives every %s token its DESIGN.md value', (section, name) => {
    const values = Object.entries(tokenValues(section));
    expect(values.length).toBe(tokenKeys(section).length);
    const wrong = values
      .filter(([key, value]) => rootValue(name(key))?.toLowerCase() !== value.toLowerCase())
      .map(([key, value]) => `${name(key)}: ${rootValue(name(key))} (DESIGN.md ${value})`);
    expect(wrong).toEqual([]);
  });

  it('gives every type token its DESIGN.md size and weight, in the serif or the sans as DESIGN.md says', () => {
    const wrong = Object.entries(typeTokens()).filter(([key, { size, weight, serif }]) => {
      const value = rootValue(`type-${key}`) ?? '';
      return !value.includes(`${weight} ${size}`) || value.includes('--font-display') !== serif;
    });
    expect(wrong.map(([key]) => key)).toEqual([]);
    // If the font files fail to load, Georgia and Segoe UI take over and the layout stays the same.
    expect(rootValue('font-display')).toBe('"Instrument Serif", Georgia, serif');
    expect(rootValue('font-text')).toBe('Inter, "Segoe UI", system-ui, sans-serif');
  });

  it('hides the frame and shows the desktop notice below 1024 px (laptops with scaling, 2026-12-08)', () => {
    const narrow = css.split('@media (width < 1024px)')[1] ?? '';
    expect(narrow).toMatch(/\.app-frame\s*\{\s*display:\s*none;/);
    expect(narrow).toMatch(/\.desktop-notice\s*\{\s*display:\s*flex;/);
    // The open approval dialog hides too. The base `.dialog-layer { display: grid }` comes later in the file,
    // so a plain `.dialog-layer` here would lose on order (browser check 2026-12-11, story 2.9 row 12).
    expect(narrow.split('}\n}')[0]).toMatch(/\.dialog-layer:not\(\[hidden\]\)\s*\{\s*display:\s*none;/);
    expect(rootValue('frame-min-width')).toBe('1024px');
    expect(rootValue('frame-min-height')).toBe('600px');
  });

  it('tightens the frame between 1024 and 1279 px without hiding it', () => {
    const tight = css.split('@media (width < 1280px)')[1]?.split('@media')[0] ?? '';
    expect(tight).toContain('--nav-width: 168px;');
    expect(tight).toContain('--form-column: 360px;');
    expect(tight).not.toMatch(/display:\s*none/);
  });

  it('has one fixed scheme: no glass, backdrop-filter, HUD or light/dark switch', () => {
    expect(css).not.toMatch(/glass|backdrop-filter|hud|prefers-color-scheme|color-scheme|light mode only/i);
  });

  it('makes the top bar, step rail and 3D card dark by re-mapping the ink, accent and status tokens', () => {
    const block =
      /\.app-frame \.top-bar,\s*\.app-frame \.step-rail,\s*\.app-frame \.view-card \{([^}]*)\}/.exec(css)?.[1] ?? '';
    for (const [token, frame] of [
      ['ink-primary', 'ink-frame'],
      ['ink-secondary', 'ink-frame-secondary'],
      ['surface-card', 'frame-raised'],
      ['border-subtle', 'frame-line'],
      ['accent', 'gold'],
      ['on-accent', 'on-gold'],
      ['good', 'good-on-frame'],
      ['warning', 'warning-on-frame'],
      ['bad', 'bad-on-frame'],
      ['bad-text', 'bad-on-frame'],
    ]) {
      expect(block, token).toContain(`--${token}: var(--${frame});`);
    }
    expect(block).toContain('color: var(--ink-primary);');
  });

  it('keeps light gold off the cream cards: only the frame regions map --accent to --gold', () => {
    const uses = [...css.matchAll(/([^{}]+)\{[^}]*var\(--gold\)/g)].map(m => m[1].trim());
    expect(uses.every(selector => /top-bar|step-rail|view-card|adviser-avatar/.test(selector))).toBe(true);
  });
});

describe('the adviser window (story 3.11)', () => {
  /** The declarations of the first rule whose selector is exactly `selector`. */
  const rule = (selector: string) =>
    new RegExp(`^${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`, 'm').exec(css)?.[1] ?? '';

  it('spans the whole right column under the 3D card, not a corner', () => {
    const zone = rule('.app-frame .adviser-zone');
    expect(zone).toContain('grid-area: adviser;');
    expect(zone).not.toMatch(/justify-self:\s*end/);
    expect(zone).not.toMatch(/^\s*width:/m);
    expect(rule('.app-frame .main-grid')).toMatch(/"form view"\s*"form adviser"/);
    expect(rule('.app-frame .main-grid')).toContain(
      'grid-template-rows: minmax(0, 1fr) minmax(var(--adviser-min-height), 1fr);',
    );
  });

  it('lets the message log fill the window, with no 320 px cap, in the larger adviser type', () => {
    const log = rule('.app-frame .adviser-messages');
    expect(log).not.toMatch(/max-height/);
    expect(log).not.toMatch(/320px/);
    expect(log).toContain('flex: 1;');
    expect(rule('.app-frame .adviser-message')).toContain('font: var(--type-adviser-body);');
  });

  it('fits the frame to the window, so the adviser is on screen without scrolling the page', () => {
    expect(rule('.app-frame')).toContain('height: max(100vh, var(--frame-min-height));');
    expect(rule('.app-frame .form-column')).toContain('overflow-y: auto;');
  });
});

describe('contrast (DESIGN.md, WCAG 2)', () => {
  const v = (name: string) => rootValue(name) ?? '';
  // [text or control, background]: text must reach 4.5:1, controls and focus rings 3:1.
  const text: [string, string][] = [
    ['ink-frame', 'surface-bar'],
    ['ink-frame-secondary', 'surface-bar'],
    ['ink-frame-secondary', 'frame-raised'],
    ['ink-frame-muted', 'surface-bar'],
    // Story 4.11 call-out bubble in the 3D card, where surface-card maps to frame-raised and accent to gold (6.4).
    ['ink-frame', 'frame-raised'],
    ['gold', 'frame-raised'],
    ['ink-frame', 'surface-app'],
    ['gold', 'surface-bar'],
    ['on-gold', 'gold'],
    ['good-on-frame', 'surface-bar'],
    ['warning-on-frame', 'surface-bar'],
    ['bad-on-frame', 'surface-bar'],
    ['ink-primary', 'surface-card'],
    ['ink-secondary', 'surface-card'],
    ['ink-secondary', 'surface-sunken'],
    ['ink-body-muted', 'surface-card'],
    ['accent-strong', 'surface-card'],
    ['surface-card', 'ink-primary'],
    ['on-accent', 'accent'],
    ['good', 'surface-card'],
    ['warning-text', 'surface-card'],
    ['bad-text', 'surface-card'],
    ['bad-text', 'bad-subtle'],
    ['ink-primary', 'bad-subtle'],
    ['ink-primary', 'warning-subtle'],
    ['accent-strong', 'accent-subtle'],
    // R1 follow-ups F9 and F10: the debrief's tinted result figures, verdict and badges.
    ['good', 'good-subtle'],
    ['warning-text', 'warning-subtle'],
    ['ink-primary', 'good-subtle'],
    ['ink-body-muted', 'good-subtle'],
    ['ink-body-muted', 'warning-subtle'],
    ['ink-body-muted', 'bad-subtle'],
    // R1 follow-ups F6 and F4: the cream call-out bubble and labels (--bubble-*), and F3's caption on its dark plate.
    ['ink-primary', 'surface-sunken'],
    ['accent-strong', 'surface-sunken'],
    ['gold', 'surface-app'],
  ];
  const controls: [string, string][] = [
    ['accent', 'surface-card'],
    ['accent', 'surface-sunken'],
    ['gold', 'surface-bar'],
    ['bad', 'surface-card'],
  ];

  it.each(text)('%s on %s is at least 4.5:1', (fg, bg) => {
    expect(contrast(v(fg), v(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(controls)('%s on %s is at least 3:1', (fg, bg) => {
    expect(contrast(v(fg), v(bg))).toBeGreaterThanOrEqual(3);
  });

  it('the call-out bubble and the labels take the cream tokens from the root, not the card remapping (F6)', () => {
    expect(rootValue('bubble-fill')).toBe('var(--surface-sunken)');
    expect(rootValue('bubble-ink')).toBe('var(--ink-primary)');
    expect(rootValue('bubble-who')).toBe('var(--accent-strong)');
    const bubble = /\.view-card \.scene-bubble \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(bubble).toContain('background: var(--bubble-fill);');
    expect(bubble).toContain('color: var(--bubble-ink);');
    expect(bubble).toMatch(/font: 600 16px/);
  });
});

// The app's TypeScript sources outside the landing page and the tests, read as text.
const sources = import.meta.glob(['./**/*.ts', '!./**/landing*.ts', '!./**/*.test.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('fonts (story 2.11)', () => {
  it('loads nothing from Google Fonts outside the landing page', () => {
    const offenders = Object.keys(sources).filter(file => sources[file].includes('fonts.googleapis.com'));
    const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
    expect(Object.keys(sources).length).toBeGreaterThan(20);
    expect(offenders).toEqual([]);
    expect(html).not.toContain('fonts.googleapis.com');
  });

  it('imports both fonts from @fontsource in the entry point', () => {
    expect(sources['./main.ts']).toContain('@fontsource/instrument-serif/');
    expect(sources['./main.ts']).toContain('@fontsource/inter/');
  });
});
