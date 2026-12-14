import { describe, expect, it } from 'vitest';
import { STEP_ORDER } from '../../engine/playthrough';
import {
  ASPECT,
  buildProgress,
  inHut,
  inHutOn,
  moodOf,
  lookChanged,
  sceneLook,
  sceneState,
  walkable,
  walkBlockedByQuality,
  wipes,
} from './sceneState';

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

describe('buildProgress (story 4.10)', () => {
  /** Parts done before `upTo`, `upTo` at done/of, the rest not started (durations 12, 10, 10, 9, 10, 2). */
  const of = { permit: 12, ground: 10, frame: 10, envelope: 9, interior: 10, handover: 2 } as const;
  const at = (upTo: keyof typeof of | 'end', done = 0) => {
    const order = Object.keys(of) as (keyof typeof of)[];
    const i = upTo === 'end' ? order.length : order.indexOf(upTo);
    return Object.fromEntries(
      order.map((p, k) => [p, { done: k < i ? of[p] : k === i ? done : 0, of: of[p] }]),
    ) as Parameters<typeof buildProgress>[0];
  };

  it('week 0: the permit runs, nothing is built, only the outline would show', () => {
    expect(buildProgress(at('permit', 0), 7, 0)).toEqual({
      week: 0,
      step: 'permit',
      percent: 0,
      ground: 'none',
      skeleton: 0,
      closed: 0,
      lit: 0,
      event: null,
    });
  });

  it('groundworks: the pit from its first week and through the first half, then the foundation', () => {
    expect(buildProgress(at('ground', 0), 7, 12).ground).toBe('pit');
    expect(buildProgress(at('ground', 2), 7, 14).ground).toBe('pit');
    expect(buildProgress(at('ground', 6), 7, 18).ground).toBe('foundation');
  });

  it('frame at 60 % of 7 floors: 5 skeleton floors, none closed (ceil, a started floor counts)', () => {
    const p = buildProgress(at('frame', 6), 7, 28);
    expect([p.step, p.percent, p.ground, p.skeleton, p.closed]).toEqual(['frame', 60, 'foundation', 5, 0]);
  });

  it('envelope at 3 of 9 weeks: 3 floors closed under 4 skeleton floors, no room lit', () => {
    const p = buildProgress(at('envelope', 3), 7, 35);
    expect([p.skeleton, p.closed, p.lit]).toEqual([7, 3, 0]);
  });

  it('fit-out half done: the facade is whole and half the lit rooms are lit', () => {
    const p = buildProgress(at('interior', 5), 7, 46);
    expect([p.closed, p.lit]).toEqual([7, 0.5]);
  });

  it('all parts done: finished at 100 %, every room lit', () => {
    const p = buildProgress(at('end'), 7, 53);
    expect([p.step, p.percent, p.skeleton, p.closed, p.lit]).toEqual(['finished', 100, 7, 7, 1]);
  });

  it('a zero-length part counts as done', () => {
    const parts = { ...at('frame', 0), ground: { done: 0, of: 0 } };
    expect(buildProgress(parts, 7, 12).step).toBe('frame');
  });

  it('waiting at an event: the title is carried for the text', () => {
    expect(buildProgress(at('ground', 0), 7, 12, 'Grunnarbeid tar lengre tid enn du anslo').event).toBe(
      'Grunnarbeid tar lengre tid enn du anslo',
    );
  });

  it('the state carries progress, and progress never counts as a change of look', () => {
    const facts = { floors: 7, system: 'steel', footprintM2: 329, plotM2: 548 } as const;
    const before = sceneState({ ...facts, progress: buildProgress(at('frame', 2), 7, 24) });
    const after = sceneState({ ...facts, progress: buildProgress(at('frame', 6), 7, 28) });
    expect(after.kind === 'building' && after.progress?.skeleton).toBe(5);
    expect(lookChanged(before, after)).toBe(false);
    expect('progress' in sceneState(facts)).toBe(false);
  });
});

describe('story 4.12 the hut', () => {
  it('inHut marks a state as seen from the hut, keeping the rest', () => {
    const s = sceneState(null);
    expect(inHut(s)).toEqual({ ...s, place: 'hut' });
    expect(s.place).toBeUndefined();
  });

  it('the start meeting and Legg frem are held in the hut; the other steps are not', () => {
    expect(STEP_ORDER.filter(inHutOn)).toEqual(['oppdrag', 'leggFrem']);
  });

  it('R1 F12: the closing meeting carries a good or bad outcome; a mixed one shows the room as at the start', () => {
    const s = sceneState(null);
    expect(moodOf('bad')).toBe('bad');
    expect(moodOf('good')).toBe('good');
    expect(moodOf('mixed')).toBeUndefined();
    expect(inHut(s, moodOf('bad'))).toEqual({ ...s, place: 'hut', mood: 'bad' });
    expect(inHut(s, moodOf('mixed'))).toEqual({ ...s, place: 'hut' });
  });
});

describe('story 4.12 walkable', () => {
  const facts = { floors: 7, system: 'steel' as const, footprintM2: 329, plotM2: 548 };
  const part = (done: number, of: number) => ({ done, of });
  const progress = buildProgress(
    {
      permit: part(12, 12),
      ground: part(2, 10),
      frame: part(0, 7),
      envelope: part(0, 8),
      interior: part(0, 8),
      handover: part(0, 4),
    },
    7,
    14,
  );
  const site = (open: boolean) => ({ open, active: true, crane: false, excavator: true, workers: 24, hired: 0 });
  it('only in stage 2 with the site open, on a step where the site moves', () => {
    const open = sceneState({ ...facts, progress, site: site(true) });
    expect(walkable(open, true)).toBe(true);
    expect(walkable(open, false)).toBe(false);
    expect(walkable(sceneState({ ...facts, progress, site: site(false) }), true)).toBe(false);
    expect(walkable(sceneState({ ...facts, progress }), true)).toBe(false);
    expect(walkable(sceneState(facts), true)).toBe(false);
    expect(walkable(sceneState(null), true)).toBe(false);
    expect(walkable(null, true)).toBe(false);
  });

  it('F15: blocked by quality only where the low step alone stops walking', () => {
    const open = sceneState({ ...facts, progress, site: site(true) });
    expect(walkBlockedByQuality(open, false)).toBe(true);
    expect(walkBlockedByQuality(open, true)).toBe(false);
    expect(walkBlockedByQuality(sceneState({ ...facts, progress, site: site(false) }), false)).toBe(false);
    expect(walkBlockedByQuality(sceneState({ ...facts, progress }), false)).toBe(false);
    expect(walkBlockedByQuality(sceneState(facts), false)).toBe(false);
    expect(walkBlockedByQuality(null, false)).toBe(false);
  });
});
