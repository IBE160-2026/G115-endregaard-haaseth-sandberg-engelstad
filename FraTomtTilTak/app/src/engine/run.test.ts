// Story 4.6: the stage moves (startRun, finishRun) and stage 2's figures (deriveRun).
import { describe, expect, it } from 'vitest';
import { PARTS } from './concept';
import type { Part } from './data/params';
import { deriveRun } from './derive';
import { selectEvents } from './events';
import { type Command, decisionsOf, type Playthrough, reduce, start } from './playthrough';
import { knownRisks } from './risks';

const estimatesC: Record<Part, number> = { permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 };

/** Example (c)'s plan: 7 floors in steel, the (c) estimates, every risk accepted, reserve 4 weeks and 3 MNOK. */
function draftC(seed = 115): Playthrough {
  const at = 0;
  const commands: Command[] = [
    { type: 'setFloors', at, floors: 7 },
    { type: 'setSystem', at, system: 'steel' },
    ...PARTS.map((part): Command => ({ type: 'setDuration', at, part, weeks: estimatesC[part] })),
    ...knownRisks({ floors: 7, system: 'steel' }).map(
      (cr): Command => ({ type: 'setResponse', at, risk: cr.risk.id, response: 'accept' }),
    ),
    { type: 'setReserveWeeks', at, weeks: 4 },
    { type: 'setReserveCost', at, cost: 3_000_000 },
  ];
  return commands.reduce(reduce, start({ seed, difficulty: 'medium' }));
}

const approvedC = (seed = 115) => reduce(draftC(seed), { type: 'approvePlan', at: 0 });

describe('story 4.6 stage moves', () => {
  it('startRun opens stage 2 only after approval, once, and logs nothing', () => {
    const draft = draftC();
    expect(reduce(draft, { type: 'startRun', at: 1 })).toBe(draft);
    const approved = approvedC();
    const running = reduce(approved, { type: 'startRun', at: 1 });
    expect(running.stage).toBe('run');
    expect(running.log).toEqual(approved.log);
    expect(reduce(running, { type: 'startRun', at: 2 })).toBe(running);
    expect(Object.isFrozen(running)).toBe(true);
  });

  it('finishRun is refused while an event is undecided, and outside stage 2', () => {
    const approved = approvedC();
    expect(reduce(approved, { type: 'finishRun', at: 1 })).toBe(approved);
    const running = reduce(approved, { type: 'startRun', at: 1 });
    expect(decisionsOf(running).length).toBe(selectEvents(running.approved!, running.draws).events.length);
    expect(decisionsOf(running).every(d => d === null)).toBe(true);
    expect(reduce(running, { type: 'finishRun', at: 2 })).toBe(running);
  });

  it('a plan command in stage 2 is still refused (the plan is frozen)', () => {
    const running = reduce(approvedC(), { type: 'startRun', at: 1 });
    expect(reduce(running, { type: 'setFloors', at: 2, floors: 3 })).toBe(running);
  });

  it('decisionsOf is empty before approval', () => {
    expect(decisionsOf(draftC())).toEqual([]);
  });
});

describe('R34 stage 2 figures (deriveRun)', () => {
  it('R34 example (c) at week 0: the plan without its reserve, 163.354 and week 49, with all the reserve left', () => {
    const f = deriveRun(approvedC(), 0);
    expect(f.visible).toEqual({ cost: 163_354_000, week: 49 });
    expect(f.reserveLeft).toEqual({ cost: 3_000_000, weeks: 4 });
    expect(f.timeline.week).toBe(0);
    expect(f.targets).toEqual({ cost: 171_000_000, week: 67 });
  });

  it('R34 the cursor stops at the first undecided event, and later weeks give the same figures', () => {
    for (const seed of [0, 7, 115, 4242]) {
      const state = approvedC(seed);
      const first = deriveRun(state, 0).run.events[0].week;
      const at = deriveRun(state, first);
      expect(at.timeline.waitingFor).toBe(0);
      expect(deriveRun(state, first + 30)).toEqual(at);
    }
  });

  it('R13 the reserve left never goes below 0, and is the reserve minus what the visible forecast uses', () => {
    for (let seed = 0; seed < 50; seed++) {
      const state = approvedC(seed);
      const first = deriveRun(state, 0).run.events[0].week;
      const { reserveLeft, visible } = deriveRun(state, first);
      expect(reserveLeft.cost).toBe(3_000_000 - Math.min(3_000_000, Math.max(0, visible.cost - 163_354_000)));
      expect(reserveLeft.weeks).toBe(4 - Math.min(4, Math.max(0, visible.week - 49)));
    }
  });

  it('deriveRun before approval throws', () => {
    expect(() => deriveRun(draftC(), 0)).toThrow();
  });
});
