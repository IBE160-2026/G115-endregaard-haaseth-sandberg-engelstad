import { describe, expect, it } from 'vitest';
import addendum from '../../../../planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/addendum.md?raw';
import type { Part, System } from './params';
import { genericSources, references, scheduleSource } from './references';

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
      const frame = r.frame ? [r.frame.weeksPerFloor, r.frame.floorAreaM2, r.frame.year] : [];
      for (const n of [r.areaM2, r.floors, r.durationMonths, r.year, ...frame]) {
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

describe('B1 the sources an R9 schedule warning cites', () => {
  it('frame figures: Elvebredden reported 3 weeks per ~1,400 m², Valle Wood planned 2.5 per ~960 m²', () => {
    const frame = (id: string) => references.find(r => r.id === id)?.frame;
    expect(frame('elvebredden')).toEqual({
      weeksPerFloor: 30,
      floorAreaM2: 1_400,
      kind: 'reported',
      source: 'Byggeindustrien',
      year: 2025,
    });
    expect(frame('valle-wood')).toEqual({
      weeksPerFloor: 25,
      floorAreaM2: 960,
      kind: 'planned',
      source: 'TU',
      year: 2018,
    });
    expect(references.filter(r => r.frame).map(r => r.id)).toEqual(['elvebredden', 'valle-wood']);
  });

  it('generic sources: TU 2015 for cast-in-place (about twice timber), Oslo kommune for the permit', () => {
    expect(genericSources['tu-2015']).toMatchObject({ source: 'TU', year: 2015, castToTimber: 2 });
    expect(genericSources['pbl-21-7']).toMatchObject({ source: 'Oslo kommune' });
  });

  it('scheduleSource for all 6 parts × 4 systems', () => {
    const systems: readonly System[] = ['cast', 'precast', 'steel', 'clt'];
    const parts: readonly Part[] = ['permit', 'ground', 'frame', 'envelope', 'interior', 'handover'];
    const table = Object.fromEntries(parts.map(p => [p, systems.map(s => scheduleSource(p, s))]));
    expect(table).toEqual({
      permit: ['pbl-21-7', 'pbl-21-7', 'pbl-21-7', 'pbl-21-7'],
      ground: ['elvebredden', 'elvebredden', 'elvebredden', 'elvebredden'],
      frame: ['tu-2015', 'elvebredden', 'elvebredden', 'valle-wood'],
      envelope: ['elvebredden', 'elvebredden', 'elvebredden', 'elvebredden'],
      interior: ['elvebredden', 'elvebredden', 'elvebredden', 'elvebredden'],
      handover: ['elvebredden', 'elvebredden', 'elvebredden', 'elvebredden'],
    });
  });

  it('a project cited for a frame has a frame figure', () => {
    for (const system of ['cast', 'precast', 'steel', 'clt'] as const) {
      const id = scheduleSource('frame', system);
      if (id in genericSources) continue;
      expect(references.find(r => r.id === id)?.frame, `${system}: ${id}`).toBeDefined();
    }
  });
});
