import { describe, expect, it } from 'vitest';
import biomeText from '../biome.jsonc?raw';
import tsconfigText from '../tsconfig.json?raw';
import { parked } from '../vite.config';

// Both files allow // comments; drop whole comment lines before parsing.
const parseJsonc = (text: string) =>
  JSON.parse(
    text
      .split('\n')
      .filter(line => !line.trim().startsWith('//'))
      .join('\n'),
  );

describe('parked v0.5 files (story 1.6)', () => {
  it('are the same in tsconfig.json exclude and vite.config.ts parked', () => {
    const exclude: string[] = parseJsonc(tsconfigText).exclude;
    expect([...exclude].sort()).toEqual([...parked].sort());
  });

  it('are the same in biome.jsonc files.includes negations and vite.config.ts parked', () => {
    const includes: string[] = parseJsonc(biomeText).files.includes;
    // The parked block is the negated `.ts` files under src/; the other exclusions have their own reasons.
    const negated = includes
      .filter(entry => entry.startsWith('!src/') && entry.endsWith('.ts'))
      .map(entry => entry.slice(1));
    expect([...negated].sort()).toEqual([...parked].sort());
  });
});
