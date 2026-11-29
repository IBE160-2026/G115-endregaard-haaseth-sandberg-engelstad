import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import design from '../../planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/DESIGN.md?raw';

// Story 2.2: styles.css carries the DESIGN.md tokens as CSS custom properties, light mode only.
// Vitest turns CSS imports (also ?raw) into empty strings, so the file is read from disk.
const css = readFileSync(fileURLToPath(new URL('./styles.css', import.meta.url)), 'utf8');

/** The keys of one top-level section in DESIGN.md's front matter, e.g. `colors`. */
function tokenKeys(section: string): string[] {
  // The front matter ends at the second `---`; a checkout may have CRLF line ends.
  const lines = design.split('\n---')[0].split(/\r?\n/);
  const start = lines.findIndex(line => line === `${section}:`);
  const keys: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\S/.test(line)) break;
    const m = /^ {2}'?([\w-]+)'?:/.exec(line);
    if (m) keys.push(m[1]);
  }
  return keys;
}

const property = (name: string) => new RegExp(`^ *--${name}:`, 'm');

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

  it('hides the frame and shows the desktop notice below 1280 px', () => {
    const narrow = css.split('@media (width < 1280px)')[1] ?? '';
    expect(narrow).toMatch(/\.app-frame\s*\{\s*display:\s*none;/);
    expect(narrow).toMatch(/\.desktop-notice\s*\{\s*display:\s*flex;/);
  });

  it('has no glass, backdrop-filter, HUD or dark-mode rule', () => {
    expect(css).not.toMatch(/glass|backdrop-filter|hud|prefers-color-scheme|color-scheme/i);
  });
});
