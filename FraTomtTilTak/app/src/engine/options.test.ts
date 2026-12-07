import { describe, expect, it } from 'vitest';
import { drawTable } from '../../test/draws';
import { baseCost, type Concept, constructionWeeks, type Durations } from './concept';
import {
  hireOption,
  isRefused,
  maxHire,
  type Option,
  overrunOptions,
  overtimeOption,
  changeRequestOptions,
  eventOptions,
  forecastOptions,
  opportunityOptions,
  riskOptions,
} from './options';
import { type Effect, modeAt, type Policy, type ReplayPlan, replay } from './replay';
import { drawAll } from './draws';
import { selectEvents } from './events';
import type { Response, System } from './data/params';
import { knownRisks } from './risks';

const steel7: Concept = { floors: 7, system: 'steel' };
const estimatesC: Durations = { permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 };
const planC: ReplayPlan = {
  concept: steel7,
  durations: estimatesC,
  choices: { E4: 'accept', E5: 'accept', E2: 'accept', E3: 'accept' },
  reserve: { weeks: 4, cost: 3_000_000 },
  upfront: 0,
  costExclReserve: baseCost(steel7, constructionWeeks(estimatesC)),
};
/** Example (c)/(d): E1 (W = 16) and E5 at groundworks, E8 at technical and interior. */
const drawsD = drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.9, 0.1, 0.9, 0.9] });
const decide =
  (effects: Partial<Record<string, Effect>>): Policy =>
  event =>
    effects[event.id] ?? null;
const forecast = (effect: Effect, visibleAt?: number) => {
  const run = replay(planC, drawsD, decide({ E1: effect }), visibleAt === undefined ? {} : { visibleAt });
  return [run.cost, run.week];
};
const hire = (h: number) => {
  const result = hireOption('ground', 16, h, null);
  if (!result || isRefused(result)) throw new Error(`h = ${h} gave no option`);
  return result;
};

describe('R20 overtime', () => {
  it('R20 example (c): overtime on W = 16 gives 14 weeks for 0.546, and the forecast 168.100 in week 63', () => {
    const option = overtimeOption('ground', 16, null) as Option;
    expect(option.effect).toEqual({ cost: 546_000, idle: 0, work: 14, mode: 'overtime' });
    expect(forecast(option.effect)).toEqual([168_100_000, 63]);
  });

  it('R20 overtime a second time is heavy: ×4/3 at 0.078 a week, with a warning that names the 10 h cap', () => {
    const option = overtimeOption('ground', 16, 'overtime') as Option;
    // D = round(16 × 3 ÷ 4) = 12; 12 × 0.078 = 0.936, less the 0.546 already paid.
    expect(option.id).toBe('heavyOvertime');
    expect(option.effect).toEqual({ cost: 390_000, idle: 0, work: 12, mode: 'heavyOvertime' });
    expect(option.warning).toEqual({
      kind: 'warning',
      ruleId: 'R20',
      subject: 'ground',
      values: { hours: 1250, cap: 1000 },
    });
    const run = replay(
      planC,
      drawsD,
      decide({
        E1: (overtimeOption('ground', 16, null) as Option).effect,
        E5: option.effect,
        E8: { cost: 0, idle: 0 },
      }),
    );
    expect(run.cost - baseCost(steel7, 12 + 37)).toBe(12 * 78_000);
    expect(modeAt(run, 'ground')).toBe('heavyOvertime');
  });

  it('R20 only work weeks are compressed: idle weeks at the part stay', () => {
    // E1 overtime on the part's 16 work weeks, and E5's impact of 4 idle weeks at the same part.
    const overtime = (overtimeOption('ground', 16, null) as Option).effect;
    const run = replay(planC, drawsD, decide({ E1: overtime, E5: { cost: 2_000_000, idle: 4 } }));
    expect(run.parts.ground).toEqual({ start: 12, work: 14, idle: 4, finish: 30 });
  });

  it('R20 overtime and hiring never combine on one part, and heavy overtime is the most a part gets', () => {
    expect(overrunOptions('ground', 16, 'overtime').map(o => o.id)).toEqual(['delay', 'heavyOvertime']);
    expect(overrunOptions('ground', 16, 'heavyOvertime').map(o => o.id)).toEqual(['delay']);
    expect(overrunOptions('ground', 16, 'hire').map(o => o.id)).toEqual(['delay']);
    expect(hireOption('ground', 16, 12, 'overtime')).toBeNull();
    expect(overtimeOption('ground', 16, 'hire')).toBeNull();
  });
});

describe('R21 hiring', () => {
  it('R21 example (c): hiring 12 gives 13 weeks for 1.901, and the forecast 169.155 in week 62', () => {
    expect(hire(12).effect).toEqual({ cost: 1_901_000, idle: 0, work: 13, mode: 'hire' });
    expect(forecast(hire(12).effect)).toEqual([169_155_000, 62]);
  });

  it('R21 example (f): h = 4, 8, 12, 16 give 15, 14, 13, 12 weeks for 0.731, 1.365, 1.901, 2.340', () => {
    const rows = [4, 8, 12, 16].map(h => [hire(h).effect.work, hire(h).effect.cost, ...forecast(hire(h).effect)]);
    expect(rows).toEqual([
      [15, 731_000, 168_585_000, 64],
      [14, 1_365_000, 168_919_000, 63],
      [13, 1_901_000, 169_155_000, 62],
      [12, 2_340_000, 169_294_000, 61],
    ]);
  });

  it('R21 the overrun lists take the delay, overtime and hiring, at the default h = 12 unless the student picks another', () => {
    expect(overrunOptions('ground', 16, null).map(o => [o.id, o.effect.work ?? null])).toEqual([
      ['delay', null],
      ['overtime', 14],
      ['hire', 13],
    ]);
    expect(overrunOptions('ground', 16, null, 16).at(-1)?.h).toBe(16);
  });

  it('R21 an h that is not a step of 4 from 4 is refused as a programmer error', () => {
    for (const h of [0, 6, 2.5, -4]) expect(() => hireOption('ground', 16, h, null)).toThrow(RangeError);
    expect(() => overtimeOption('ground', 0, null)).toThrow(RangeError);
  });
});

describe('R32 site capacity', () => {
  it('R32 example (f): h = 20 does not fit (24 + 20 > 40) and gives a capacity record; the stepper stops at 16', () => {
    expect(maxHire()).toBe(16);
    expect(hireOption('ground', 16, 20, null)).toEqual({
      refused: { kind: 'capacity', ruleId: 'R32', subject: 'ground', values: { h: 20, crew: 24, capacity: 40 } },
    });
    expect(overrunOptions('ground', 16, null, 20).map(o => o.id)).toEqual(['delay', 'overtime']);
  });
});

describe('R34 the visible forecast of the overrun options', () => {
  it('R34 example (h): at week 12 overtime shows 165.100 (week 53) and hire 12 166.155 (week 52), each 3.000 and 10 weeks below R24', () => {
    const options = overrunOptions('ground', 16, null);
    const visible = options.map(o => forecast(o.effect, 12));
    const full = options.map(o => forecast(o.effect));
    expect(visible).toEqual([
      [165_154_000, 55],
      [165_100_000, 53],
      [166_155_000, 52],
    ]);
    for (const [i, [cost, week]] of full.entries()) {
      expect([cost - visible[i][0], week - visible[i][1]]).toEqual([3_000_000, 10]);
    }
  });
});

describe('the builders hold for every part size', () => {
  it('for W 1–40 and every allowed h: D ≤ W, heavy ≤ overtime, costs in whole thousands, frozen', () => {
    for (let W = 1; W <= 40; W++) {
      const overtime = overtimeOption('frame', W, null) as Option;
      const heavy = overtimeOption('frame', W, 'overtime') as Option;
      expect(overtime.effect.work).toBeLessThanOrEqual(W);
      expect(heavy.effect.work).toBeLessThanOrEqual(overtime.effect.work ?? W);
      expect(heavy.effect.cost + overtime.effect.cost).toBe((heavy.effect.work ?? 0) * 78_000);
      for (let h = 4; h <= maxHire(); h += 4) {
        const o = hireOption('frame', W, h, null) as Option;
        expect(o.effect.work).toBeLessThanOrEqual(W);
        expect(o.effect.cost % 1_000).toBe(0);
        expect(Object.isFrozen(o.effect)).toBe(true);
      }
    }
  });
});

const take: Effect = { cost: 0, idle: 0 };
const impactE5: Effect = { cost: 2_000_000, idle: 4 };
const forecastAt = (decisions: Effect[], index: number, options: Option[]) =>
  forecastOptions(planC, drawsD, decisions, index, options, 12).map(f => [f.option.id, f.full.cost, f.full.week]);
const riskWith = (id: 'E5' | 'E2', response: Response, mode: Parameters<typeof riskOptions>[5] = null) =>
  riskOptions(steel7, { ...planC.choices, [id]: response }, id, id === 'E5' ? 'ground' : 'frame', 16, mode);

describe('R22 options of a known risk', () => {
  it('R22 example (d): E5 accepted gives 4 weeks and 2.000, or the alternative 2 weeks and 2.500, or overtime on the part', () => {
    const options = riskWith('E5', 'accept');
    expect(options.map(o => [o.id, o.effect.idle, o.effect.cost])).toEqual([
      ['impact', 4, 2_000_000],
      ['alternative', 2, 2_500_000],
      ['overtime', 4, 2_546_000],
    ]);
    expect(options[2].effect.work).toBe(14);
  });

  it('R22 example (d): from the student’s state, the alternative forecasts 171.254 (week 67) and the impact 171.354 (week 69)', () => {
    const rows = forecastAt([take], 1, riskWith('E5', 'accept').slice(0, 2));
    expect(rows).toEqual([
      ['impact', 171_354_000, 69],
      ['alternative', 171_254_000, 67],
    ]);
  });

  it('R22 a reduced risk uses the reduced impact, and the alternative halves that', () => {
    expect(
      riskWith('E5', 'reduce')
        .map(o => [o.id, o.effect.idle, o.effect.cost])
        .slice(0, 2),
    ).toEqual([
      ['impact', 2, 1_000_000],
      ['alternative', 1, 1_500_000],
    ]);
  });

  it('R22 a transferred risk keeps its delay at no cost, and the alternative adds only its own cost', () => {
    expect(
      riskWith('E5', 'transfer')
        .map(o => [o.id, o.effect.idle, o.effect.cost])
        .slice(0, 2),
    ).toEqual([
      ['impact', 4, 0],
      ['alternative', 2, 500_000],
    ]);
  });

  it('R22 E2’s alternative removes the delay: 0 weeks for 0.200 + 0.400', () => {
    expect(riskWith('E2', 'accept')[1].effect).toEqual({ cost: 600_000, idle: 0 });
  });

  it('R22 on a hired part there is no overtime option; on a part with overtime it is heavy, with the cap warning', () => {
    expect(riskWith('E5', 'accept', 'hire').map(o => o.id)).toEqual(['impact', 'alternative']);
    const heavy = riskWith('E5', 'accept', 'overtime')[2];
    expect(heavy.id).toBe('heavyOvertime');
    expect(heavy.warning?.ruleId).toBe('R20');
    expect(heavy.effect.idle).toBe(4);
  });

  it('R22 an avoided risk cannot be offered, and an unknown risk is a programmer error', () => {
    expect(() => riskWith('E5', 'avoid')).toThrow(RangeError);
    expect(() => riskOptions(steel7, planC.choices, 'E9', 'frame', 9, null)).toThrow(RangeError);
  });
});

describe('R23 the change request', () => {
  it('R23 example (d): now forecasts 173.954 (week 71), later 174.354 (week 69)', () => {
    expect(changeRequestOptions().map(o => [o.id, o.effect.cost, o.effect.idle])).toEqual([
      ['now', 2_000_000, 2],
      ['later', 3_000_000, 0],
    ]);
    expect(forecastAt([take, impactE5], 2, changeRequestOptions())).toEqual([
      ['now', 173_954_000, 71],
      ['later', 174_354_000, 69],
    ]);
  });
});

describe('R33 opportunity options', () => {
  it('R33 example (g): taking O1 forecasts 170.454 (week 70), declining 171.354 (week 69)', () => {
    const drawsG = drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.9, 0.1, 0.9, 0.9], opportunity: [0.2, 0.2] });
    const rows = forecastOptions(planC, drawsG, [take, impactE5], 2, opportunityOptions('O1'), 12).map(f => [
      f.option.id,
      f.full.cost,
      f.full.week,
    ]);
    expect(rows).toEqual([
      ['take', 170_454_000, 70],
      ['decline', 171_354_000, 69],
    ]);
    expect(opportunityOptions('O2')[0].effect).toEqual({ cost: -800_000, idle: 1 });
  });
});

describe('R24 every event gets 2–4 options with forecasts', () => {
  const systems: System[] = ['cast', 'precast', 'steel', 'clt'];
  const all: Response[] = ['accept', 'reduce', 'transfer', 'avoid'];
  it('R24 over 300 seeds: 2–4 options per event, no avoided risk, and each forecast is a replay of its option', () => {
    for (let seed = 0; seed < 300; seed++) {
      const concept: Concept = { floors: 3 + (seed % 5), system: systems[seed % 4] };
      const choices = Object.fromEntries(knownRisks(concept).map((r, i) => [r.risk.id, all[(seed >> i) % 4]]));
      const plan: ReplayPlan = { ...planC, concept, choices, durations: estimatesC };
      const draws = drawAll(seed);
      const { actual, events } = selectEvents(plan, draws);
      const decisions: Effect[] = [];
      for (const [index, event] of events.entries()) {
        const mode = modeAt(
          replay(plan, draws, (_e, i) => decisions[i] ?? null),
          event.part,
        );
        const options = eventOptions(event, { concept, choices, W: actual[event.part], mode });
        expect(options.length, `seed ${seed} ${event.id}`).toBeGreaterThanOrEqual(2);
        expect(options.length).toBeLessThanOrEqual(4);
        expect(choices[event.id as keyof typeof choices]).not.toBe('avoid');
        const forecasts = forecastOptions(plan, draws, decisions, index, options, 0);
        for (const f of forecasts) {
          const run = replay(plan, draws, (_e, i) => (i < index ? decisions[i] : i === index ? f.option.effect : null));
          expect([f.full.cost, f.full.week]).toEqual([run.cost, run.week]);
        }
        decisions.push(options[options.length - 1].effect);
      }
    }
  });
});
