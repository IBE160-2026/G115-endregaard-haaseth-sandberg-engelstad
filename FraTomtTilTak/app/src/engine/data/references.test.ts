import { describe, expect, it } from 'vitest';
import addendum from '../../../../planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/addendum.md?raw';
import { references } from './references';

/** Project names in the table of addendum §2, in document order. */
function addendumProjects(): string[] {
  const start = addendum.indexOf('## 2. Reference projects');
  const end = addendum.indexOf('\n## 3.', start);
  expect(start, 'addendum §2 not found').toBeGreaterThan(-1);
  expect(end, 'addendum §3 not found after §2').toBeGreaterThan(start);
  return addendum
    .slice(start, end)
    .split('\n')
    .filter(line => line.startsWith('| ') && !line.startsWith('| Project') && !line.startsWith('|---'))
    .map(line => line.split('|')[1].trim());
}

describe('AD-5 references.ts holds exactly the projects in addendum §2', () => {
  it('the same six names, in the same order', () => {
    const names = addendumProjects();
    expect(names).toHaveLength(6);
    expect(references.map(r => r.name)).toEqual(names);
  });

  it('each has a figure, a source and a year', () => {
    for (const r of references) {
      expect(r.areaM2, r.name).toBeGreaterThan(0);
      expect(r.source, r.name).not.toBe('');
      expect(r.year, r.name).toBeGreaterThanOrEqual(2015);
      expect(r.year, r.name).toBeLessThanOrEqual(2026);
    }
  });

  it('figures are integers (AD-3)', () => {
    for (const r of references) {
      for (const n of [r.areaM2, r.floors, r.durationMonths, r.frameWeeksPerFloor, r.year]) {
        if (n !== undefined) expect(Number.isInteger(n), `${r.name}: ${n}`).toBe(true);
      }
    }
  });

  it('a duration always says whether it is reported or planned', () => {
    for (const r of references) {
      expect(r.durationMonths === undefined, r.name).toBe(r.durationKind === undefined);
    }
  });

  it('HasleTre has no duration, so it is never cited for one (research §D)', () => {
    const hasle = references.find(r => r.name === 'HasleTre');
    expect(hasle?.durationMonths).toBeUndefined();
  });

  it('ids are unique', () => {
    expect(new Set(references.map(r => r.id)).size).toBe(references.length);
  });
});
