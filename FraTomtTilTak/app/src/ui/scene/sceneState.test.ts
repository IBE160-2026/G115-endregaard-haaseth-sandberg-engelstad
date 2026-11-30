import { describe, expect, it } from 'vitest';
import { ASPECT, sceneState } from './sceneState';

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
