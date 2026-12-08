import { describe, expect, it } from 'vitest';
import { STEP_ORDER } from '../../engine/playthrough';
import { ASPECT, lookChanged, sceneLook, sceneState, wipes } from './sceneState';

describe('sceneState (story 2.4)', () => {
  it('7 floors steel: 28 m, within the limit, a 329 m² footprint drawn as a 1.7 rectangle', () => {
    const s = sceneState({ floors: 7, system: 'steel', footprintM2: 329, plotM2: 548 });
    if (s.kind !== 'building') throw new Error('expected a building');
    expect([s.heightM, s.heightLimitM, s.floorsOverLimit]).toEqual([28, 28, 0]);
    expect(s.widthM * s.depthM).toBeCloseTo(329, 6);
    expect(s.widthM / s.depthM).toBeCloseTo(ASPECT, 6);
    expect(s.plotWidthM * s.plotDepthM).toBeCloseTo(548, 6);
  });

  it('8 floors: 32 m, one floor over the 28 m limit', () => {
    const s = sceneState({ floors: 8, system: 'cast', footprintM2: 288, plotM2: 479 });
    expect(s.kind === 'building' && [s.heightM, s.floorsOverLimit]).toEqual([32, 1]);
  });

  it('no concept: the empty 2,000 m² site with the height limit', () => {
    const s = sceneState(null);
    expect(s.kind).toBe('empty');
    expect([s.plotM2, s.heightLimitM]).toEqual([2_000, 28]);
    expect(s.plotWidthM * s.plotDepthM).toBeCloseTo(2_000, 6);
  });

  it('the same facts always give the same state', () => {
    const facts = { floors: 5, system: 'clt', footprintM2: 460, plotM2: 767 } as const;
    expect(sceneState(facts)).toEqual(sceneState(facts));
  });

  it('bad facts are a programmer error', () => {
    expect(() => sceneState({ floors: 0, system: 'steel', footprintM2: 329, plotM2: 548 })).toThrow();
    expect(() => sceneState({ floors: 7, system: 'steel', footprintM2: 600, plotM2: 548 })).toThrow();
  });
});

describe('the look per stage 1 step (story 2.14)', () => {
  it('empty in the meeting, outline in Konsept until a system is chosen, material from then on', () => {
    const looks = (chosen: boolean) => Object.fromEntries(STEP_ORDER.map(step => [step, sceneLook(step, chosen)]));
    expect(looks(false)).toEqual({
      oppdrag: 'empty',
      konsept: 'outline',
      tidsplan: 'material',
      risiko: 'material',
      leggFrem: 'material',
    });
    expect(looks(true)).toEqual({
      oppdrag: 'empty',
      konsept: 'material',
      tidsplan: 'material',
      risiko: 'material',
      leggFrem: 'material',
    });
  });

  it('the state carries the look; without one the building is drawn in its material', () => {
    const facts = { floors: 5, system: 'cast', footprintM2: 460, plotM2: 767 } as const;
    expect(sceneState({ ...facts, look: 'outline' })).toMatchObject({ kind: 'building', look: 'outline' });
    expect(sceneState(facts)).toMatchObject({ kind: 'building', look: 'material' });
  });
});

describe('which changes the view wipes (story 2.14)', () => {
  const facts = { floors: 5, system: 'cast', footprintM2: 460, plotM2: 767 } as const;
  const outline = sceneState({ ...facts, look: 'outline' });
  const cast = sceneState({ ...facts, look: 'material' });

  it('outline to material and back, and another system in material', () => {
    expect(lookChanged(outline, cast)).toBe(true);
    expect(lookChanged(cast, outline)).toBe(true);
    expect(lookChanged(cast, sceneState({ ...facts, system: 'steel' }))).toBe(true);
  });

  it('not the floors, not a system change in the outline, not the empty site', () => {
    expect(lookChanged(cast, sceneState({ ...facts, floors: 6, footprintM2: 383 }))).toBe(false);
    expect(lookChanged(outline, sceneState({ ...facts, system: 'steel', look: 'outline' }))).toBe(false);
    expect(lookChanged(sceneState(null), outline)).toBe(false);
    expect(lookChanged(cast, sceneState(null))).toBe(false);
    expect(lookChanged(null, cast)).toBe(false);
  });

  it('under reduced motion (or a paused view) a change of look cuts', () => {
    expect(wipes(outline, cast, true)).toBe(true);
    expect(wipes(outline, cast, false)).toBe(false);
  });
});
