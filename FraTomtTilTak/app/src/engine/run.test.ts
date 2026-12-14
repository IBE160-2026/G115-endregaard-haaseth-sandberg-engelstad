// Story 4.6: the stage moves (startRun, finishRun) and stage 2's figures (deriveRun).
import { describe, expect, it } from 'vitest';
import { PARTS } from './concept';
import type { Part } from './data/params';
import { deriveCard, derivePaths, deriveRun, milestoneState } from './derive';
import { selectEvents } from './events';
import { type Command, decisionsOf, type Playthrough, pendingEvent, reduce, start } from './playthrough';
import { eventOptions } from './options';
import { knownRisks } from './risks';
import { replay, reserveUse } from './replay';
import { costBand, targets, weekBand } from './targets';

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

describe('story 4.7 decideEvent', () => {
  const runningC = (seed = 115) => reduce(approvedC(seed), { type: 'startRun', at: 1 });
  const optionsAt = (state: Playthrough, h?: number) => {
    const p = pendingEvent(state)!;
    const plan = state.approved!;
    return eventOptions(p.event, { concept: plan.concept, choices: plan.choices, W: p.W, mode: p.mode, h });
  };

  it('R25 logs one entry with the choice, the recommendation and no warning, and the run moves on', () => {
    const state = runningC();
    const first = pendingEvent(state)!;
    const option = optionsAt(state)[0];
    const next = reduce(state, { type: 'decideEvent', at: 5, index: first.index, option: option.id });
    expect(next.log).toHaveLength(state.log.length + 1);
    const entry = next.log.at(-1)!;
    expect(entry).toMatchObject({ kind: 'eventDecided', at: 5, index: 0, event: first.event, warning: null });
    if (entry.kind !== 'eventDecided') throw new Error('not decided');
    expect(entry.choice).toEqual({ option: option.id, effect: option.effect });
    expect(entry.recommendation).toMatchObject({ kind: 'recommendation', ruleId: 'R25', subject: first.event.id });
    expect(decisionsOf(next)[0]).toEqual(option.effect);
    expect(pendingEvent(next)?.index ?? null).toBe(decisionsOf(next).length > 1 ? 1 : null);
  });

  it('R21 the hire choice keeps the stepper h, and the recommendation is ranked at 12', () => {
    for (let seed = 0; seed < 200; seed++) {
      const state = runningC(seed);
      const p = pendingEvent(state)!;
      if (p.event.id !== 'E1' || p.mode !== null) continue;
      const next = reduce(state, { type: 'decideEvent', at: 5, index: 0, option: 'hire', h: 16 });
      const entry = next.log.at(-1)!;
      if (entry.kind !== 'eventDecided') throw new Error('not decided');
      expect(entry.choice.h).toBe(16);
      expect(entry.choice.effect).toEqual(optionsAt(state, 16).find(o => o.id === 'hire')!.effect);
      return;
    }
    throw new Error('no seed with E1 first');
  });

  it('refuses a wrong index, an option the event lacks, an h off the stepper, and outside stage 2', () => {
    const state = runningC();
    const id = optionsAt(state)[0].id;
    expect(reduce(state, { type: 'decideEvent', at: 5, index: 1, option: id })).toBe(state);
    expect(reduce(state, { type: 'decideEvent', at: 5, index: 0, option: 'take' })).toBe(state);
    for (const h of [20, 6, 0])
      expect(reduce(state, { type: 'decideEvent', at: 5, index: 0, option: id, h })).toBe(state);
    const approved = approvedC();
    expect(reduce(approved, { type: 'decideEvent', at: 5, index: 0, option: id })).toBe(approved);
  });

  it('R20 heavy overtime is logged with its cap warning', () => {
    for (let seed = 0; seed < 500; seed++) {
      let state = runningC(seed);
      const first = optionsAt(state).find(o => o.id === 'overtime');
      if (!first) continue;
      state = reduce(state, { type: 'decideEvent', at: 5, index: 0, option: 'overtime' });
      if (!pendingEvent(state)) continue;
      const heavy = optionsAt(state).find(o => o.id === 'heavyOvertime');
      if (!heavy) continue;
      const next = reduce(state, { type: 'decideEvent', at: 6, index: 1, option: 'heavyOvertime' });
      expect(next.log.at(-1)).toMatchObject({ kind: 'eventDecided', warning: { ruleId: 'R20' } });
      return;
    }
    throw new Error('no seed with heavy overtime');
  });

  it('every event decided by its first option: finishRun then opens stage 3', () => {
    for (const seed of [0, 7, 115, 4242]) {
      let state = runningC(seed);
      while (pendingEvent(state)) {
        const p = pendingEvent(state)!;
        state = reduce(state, { type: 'decideEvent', at: 5, index: p.index, option: optionsAt(state)[0].id });
      }
      expect(decisionsOf(state).every(d => d !== null)).toBe(true);
      expect(reduce(state, { type: 'finishRun', at: 9 }).stage).toBe('debrief');
    }
  });

  const hires = (state: Playthrough) => optionsAt(state).some(o => o.id === 'hire');
  const seedWhere = (ok: (state: Playthrough) => boolean) => {
    for (let seed = 0; seed < 300; seed++) if (ok(runningC(seed))) return seed;
    throw new Error('no seed');
  };

  it('FR-33 reachCapacity logs one capacityReached entry for the pending event, the first time only', () => {
    const state = runningC(seedWhere(hires));
    const p = pendingEvent(state)!;
    const next = reduce(state, { type: 'reachCapacity', at: 6, index: p.index });
    expect(next.log).toHaveLength(state.log.length + 1);
    expect(next.log.at(-1)).toEqual({
      at: 6,
      kind: 'capacityReached',
      index: p.index,
      part: p.event.part,
      recommendation: null,
      warnings: [],
    });
    expect(Object.isFrozen(next.log.at(-1))).toBe(true);
    // Again, for the same event or a later one: unchanged.
    expect(reduce(next, { type: 'reachCapacity', at: 7, index: p.index })).toBe(next);
    const decided = reduce(next, { type: 'decideEvent', at: 8, index: p.index, option: optionsAt(next)[0].id });
    const later = pendingEvent(decided);
    if (later) expect(reduce(decided, { type: 'reachCapacity', at: 9, index: later.index })).toBe(decided);
  });

  it('FR-33 reachCapacity is refused with the wrong index, an event without hiring, no pending event, or outside stage 2', () => {
    const noHire = runningC(seedWhere(s => !hires(s)));
    expect(reduce(noHire, { type: 'reachCapacity', at: 6, index: 0 })).toBe(noHire);
    const state = runningC(seedWhere(hires));
    expect(reduce(state, { type: 'reachCapacity', at: 6, index: 1 })).toBe(state);
    const approved = approvedC();
    expect(reduce(approved, { type: 'reachCapacity', at: 6, index: 0 })).toBe(approved);
    let done = state;
    while (pendingEvent(done)) {
      const p = pendingEvent(done)!;
      done = reduce(done, { type: 'decideEvent', at: 5, index: p.index, option: optionsAt(done)[0].id });
    }
    expect(reduce(done, { type: 'reachCapacity', at: 6, index: 0 })).toBe(done);
  });
});

describe('R34 fixes after the stage 2 screenshots', () => {
  const runningC = (seed: number) => reduce(approvedC(seed), { type: 'startRun', at: 1 });

  it('R34 the visible timeline counts a part that has not started at its estimate, never its actual weeks', () => {
    for (const seed of [0, 1, 115]) {
      const f = deriveRun(runningC(seed), 3);
      expect(f.visibleTimeline.parts.permit).toEqual({ done: 3, of: 12 });
      for (const part of ['ground', 'frame', 'envelope', 'interior', 'handover'] as const)
        expect(f.visibleTimeline.parts[part].of).toBe(estimatesC[part]);
    }
  });

  it('R19 "now" builds on earlier decisions at the same part: overtime first, then a risk adds its idle weeks', () => {
    for (let seed = 0; seed < 300; seed++) {
      let state = runningC(seed);
      const first = pendingEvent(state)!;
      if (first.event.id !== 'E1') continue;
      state = reduce(state, { type: 'decideEvent', at: 2, index: first.index, option: 'overtime' });
      const next = pendingEvent(state);
      if (!next || next.event.part !== first.event.part) continue;
      const card = deriveCard(state, 12)!;
      const compressed = decisionsOf(state)[first.index]!.work!;
      expect(next.part).toEqual({ work: compressed, idle: 0 });
      for (const row of card.rows)
        expect(row.now.weeks).toBe((row.option.effect.work ?? compressed) + row.option.effect.idle);
      return;
    }
    throw new Error('no seed with two events at one part');
  });
});

describe('R1 follow-up F8: what each option leads to', () => {
  const runningC = (seed: number) => reduce(approvedC(seed), { type: 'startRun', at: 1 });

  it('each row has the later bands (R29), the reserve left (R13) and the milestones in danger (R31) of its own forecast', () => {
    let inDanger = 0;
    let usedUp = 0;
    for (let seed = 0; seed < 40; seed++) {
      let state = runningC(seed);
      for (let p = pendingEvent(state); p; p = pendingEvent(state)) {
        const plan = state.approved!;
        const card = deriveCard(state, 12)!;
        for (const row of card.rows) {
          const policy = (_e: unknown, i: number) =>
            i < p.index ? p.decisions[i] : i === p.index ? row.option.effect : null;
          const shown = replay(plan, state.draws, policy, { visibleAt: p.week });
          expect({ cost: shown.cost, week: shown.week }).toEqual(row.later);
          expect(row.bands).toEqual({ cost: costBand(shown.cost, targets()), week: weekBand(shown.week, targets()) });
          const used = reserveUse(plan, shown);
          expect(row.reserveLeft).toEqual({
            cost: plan.reserve.cost - used.cost,
            weeks: plan.reserve.weeks - used.weeks,
          });
          const expected = plan.milestones
            .map(m => ({ ...m, state: milestoneState(m.week, shown.parts[m.part].finish, p.week) }))
            .filter(m => m.state === 'atRisk' || m.state === 'missed');
          expect(row.milestonesInDanger).toEqual(expected);
          inDanger += expected.length;
          usedUp += row.reserveLeft.cost === 0 || row.reserveLeft.weeks === 0 ? 1 : 0;
        }
        state = reduce(state, { type: 'decideEvent', at: 2, index: p.index, option: card.rows[0].option.id });
      }
    }
    // The seeds cover both clauses of the line, not only the quiet case.
    expect(inDanger).toBeGreaterThan(0);
    expect(usedUp).toBeGreaterThan(0);
  });

  it('the same state and stepper give the same rows', () => {
    const state = runningC(115);
    expect(deriveCard(state, 12)).toEqual(deriveCard(state, 12));
  });
});

describe('story 4.8 derivePaths', () => {
  it('throws for an event with no decision', () => {
    const state = reduce(approvedC(), { type: 'startRun', at: 1 });
    expect(() => derivePaths(state, 0)).toThrow(RangeError);
  });
});

describe('R31 milestone status during the run (story 4.9)', () => {
  /** Example (c)'s plan run to the end, every event decided by its first option; `frame` edits Råbygg ferdig. */
  function finishedC(seed: number, frame?: number): Playthrough {
    let state = draftC(seed);
    if (frame !== undefined) state = reduce(state, { type: 'setMilestoneWeek', at: 0, part: 'frame', week: frame });
    state = reduce(reduce(state, { type: 'approvePlan', at: 0 }), { type: 'startRun', at: 1 });
    while (pendingEvent(state)) {
      const p = pendingEvent(state)!;
      const plan = state.approved!;
      const [first] = eventOptions(p.event, { concept: plan.concept, choices: plan.choices, W: p.W, mode: p.mode });
      state = reduce(state, { type: 'decideEvent', at: 5, index: p.index, option: first.id });
    }
    return state;
  }

  it('R31 checks Nådd, Ikke nådd, I fare, Planlagt in that order', () => {
    // milestone week, part finish (visible), playback week
    expect(milestoneState(29, 29, 0)).toBe('planned');
    expect(milestoneState(29, 39, 12)).toBe('atRisk');
    expect(milestoneState(29, 39, 30)).toBe('missed');
    expect(milestoneState(29, 28, 28)).toBe('reached');
    expect(milestoneState(29, 29, 40)).toBe('reached');
    expect(milestoneState(29, 32, 32)).toBe('missed');
    expect(milestoneState(29, 29, 29)).toBe('reached');
  });

  it('R31 example (c) at week 0: Råbygg ferdig 29 and Tett bygg 37, both Planlagt', () => {
    expect(deriveRun(approvedC(), 0).milestones).toEqual([
      { part: 'frame', week: 29, state: 'planned' },
      { part: 'envelope', week: 37, state: 'planned' },
    ]);
  });

  it('R31 at the end each milestone is Nådd exactly when its part finished in time, never Planlagt or I fare', () => {
    for (const seed of [0, 7, 115, 4242]) {
      const state = finishedC(seed);
      const f = deriveRun(state, 1_000);
      for (const m of f.milestones) {
        const finish = f.run.parts[m.part].finish;
        expect(m.state).toBe(finish <= m.week ? 'reached' : 'missed');
      }
    }
  });

  it('R31 an edited week the part meets ends Nådd, and shows it from the week the part finishes', () => {
    const state = finishedC(115, 200);
    const finish = deriveRun(state, 1_000).run.parts.frame.finish;
    const frameAt = (week: number) => deriveRun(state, week).milestones.find(m => m.part === 'frame')!;
    expect(frameAt(finish - 1)).toEqual({ part: 'frame', week: 200, state: 'planned' });
    expect(frameAt(finish).state).toBe('reached');
  });
});
