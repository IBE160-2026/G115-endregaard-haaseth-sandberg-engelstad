// AD-18 / FR-31: the worked examples in simulation-rules.md §4 as tests. Inputs, draws and answers
// are copied from the document; money is written as the document's MNOK string so it can be
// checked by hand. What the engine can already do runs now (R1–R9 in story 1.12, R15); every other answer
// is an `it.todo` titled by its rule id, enabled by the story that builds the rule. A failing
// example is fixed in the code, or, if the rule changes, in the document first.
// Numbers are the document's; a test checks every MNOK amount against its example's text. Choices
// and outcomes are written as short tokens ('overtime', 'take', 'best', 'firmly', …), except where
// the document names them in Norwegian ('Litt over', 'Ikke nådd'): these tokens are provisional, and
// the story that builds a rule maps them to the engine's ids when it turns the todo into a test.
import { describe, expect, it } from 'vitest';
import rules from '../../../planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md?raw';
import fixtureSource from './worked-examples.test.ts?raw';
import {
  baseCost,
  buildingCost,
  type Concept,
  constructionWeeks,
  estimateWarning,
  footprint,
  PARTS,
  planCost,
  planWeek,
  plotArea,
  plotCost,
  referenceDurations,
  siteOverhead,
  totalWeeks,
  zoningBreaches,
} from './concept';
import { closeness } from './adviser/closeness';
import { aiOwnAt, aiOwnFinal, aiOwnRun } from './adviser/ownPlan';
import { recommend } from './adviser/recommend';
import { bridge } from './debrief/bridge';
import { type Goal, goals } from './debrief/goals';
import { impact } from './debrief/impact';
import { type StudentChoice, trust } from './debrief/trust';
import type { Part, System } from './data/params';
import { type MilestoneState, milestoneState, plannedFinishes } from './derive';
import { DRAW_COUNT, drawAll, SLOTS, slots } from './draws';
import { type EventPlan, type Selection, selectEvents } from './events';
import {
  hireOption,
  isRefused,
  maxHire,
  type Option,
  overrunOptions,
  overtimeOption,
  changeRequestOptions,
  forecastOptions,
  opportunityOptions,
  riskOptions,
  eventOptions,
} from './options';
import { type Effect, type Policy, type ReplayPlan, replay, reserveUse, modeAt } from './replay';
import { exposure, knownRisks, responseOutcomes, suggestedReserve, suggestedResponses } from './risks';
import { aiOwnPlan, type Band, bandLimits, costBand, suggestedPlan, targets, weekBand } from './targets';
import { drawTable } from '../../test/draws';

const steel = (floors: number): Concept => ({ floors, system: 'steel' });
const durations = (floors: number) => {
  const d = referenceDurations(steel(floors));
  return [d.frame, constructionWeeks(d), totalWeeks(d)];
};

/** The shown expected totals of the four responses to one risk of 7 floors steel (R11). */
const totals = (id: string) => {
  const cr = knownRisks(steel(7)).find(r => r.risk.id === id);
  return cr ? responseOutcomes(cr).map(o => (o.offered ? o.expected : 'not offered')) : [];
};

/**
 * R30 closeness of two systems' suggested plans at one floor count. Only the difference and `close`
 * ('both') come from the engine's `closeness`. The other two tokens are this test's own mapping of
 * example (k)'s wording: the cheaper system ('precast') when the week bands match, and 'firmly'
 * when they differ.
 */
const verdict = (floors: number, a: System, b: System) => {
  const [pa, pb] = [suggestedPlan({ floors, system: a }), suggestedPlan({ floors, system: b })];
  const { close, difference } = closeness(pa, pb);
  if (close) return [difference, 'both'];
  const sameBand = weekBand(pa.week, targets()) === weekBand(pb.week, targets());
  return [difference, sameBand ? (pa.cost <= pb.cost ? a : b) : 'firmly'];
};

/** The document's band names, so R29 answers read as the document writes them. */
/** The targets examples (d), (g) and (j) state: 171 MNOK and week 67 (R14 checks that targets() gives them). */
const exampleTargets = { week: 67, cost: 171_000_000 };
const bandName: Record<Band, string> = { on: 'På mål', slightly: 'Litt over', clearly: 'Klart over' };
/** R29: [week band, cost band] of a result against the derived targets. */
const bands = (week: number, cost: string) => [
  bandName[weekBand(week, exampleTargets)],
  bandName[costBand(mnok(cost), exampleTargets)],
];

/** A document amount in MNOK (up to 4 decimals, as written) in whole NOK, parsed exactly. */
function mnok(text: string): number {
  const m = /^(-?)(\d+)(?:\.(\d{1,4}))?$/.exec(text);
  if (!m) throw new Error(`Not an MNOK amount with at most 4 decimals: ${text}`);
  const nok = Number(m[2]) * 1_000_000 + Number((m[3] ?? '').padEnd(6, '0'));
  return m[1] === '-' && nok !== 0 ? -nok : nok;
}

/** Whole weeks, as rules output them (AD-3): wk(46) = 46. Throws on a fraction; use tenths() for those. */
function wk(weeks: number): number {
  if (!Number.isSafeInteger(weeks)) throw new Error(`Not a whole number of weeks: ${weeks}`);
  return weeks;
}

/** A fractional week inside a rule, as tenths (rules §0): tenths(4.2) = 42. At most one decimal. */
function tenths(weeks: number): number {
  if (!Number.isFinite(weeks)) throw new Error(`Not a number of weeks: ${weeks}`);
  const t = Math.round(weeks * 10);
  if (Math.abs(t - weeks * 10) > 1e-9) throw new Error(`More than one decimal in ${weeks} weeks`);
  return t;
}

type Weeks = Record<Part, number>;

/** One checkable answer: the rule that produces it, what it is, and the value in engine units. */
interface Answer {
  rule: string;
  what: string;
  value: unknown;
  /** What the engine computes for it, once the rule is built; without it the answer is a todo. */
  actual?: () => unknown;
}

interface Example {
  id: string;
  /** The rule ids the example checks, in the order the document uses them. */
  rules: string[];
  inputs: Record<string, unknown>;
  /** Injected draws by slot, where the example fixes them. */
  draws?: Partial<Record<number, number>>;
  answers: Answer[];
}

const reference: Weeks = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };
const actualC: Weeks = { permit: 12, ground: 16, frame: 9, envelope: 10, interior: 13, handover: 5 };
const estimatesC: Weeks = { permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 };
const planC = {
  concept: { floors: 7, system: 'steel' },
  estimates: estimatesC,
  responses: { E4: 'accept', E5: 'accept', E2: 'accept', E3: 'accept' },
  reserve: { weeks: wk(4), cost: mnok('3.000') },
};

/** The playthrough of (c), (d) and (g) as event selection reads it (the estimates are the plan's durations). */
const eventPlanC = {
  concept: steel(7),
  durations: estimatesC,
  choices: planC.responses,
} as EventPlan;
/**
 * (c), (d), (g) state the seed's results, not its numbers: the deviations of (c), only E5 occurring (d),
 * and slots 15–16 (d: ≥ 0.30, so none; g: 0.20 and 0.20). This builds a draw table that gives them.
 */
const tableCD = (opportunity?: [number, number]) =>
  drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.9, 0.1, 0.9, 0.9], opportunity });
/** Example (i): the reference plan (suggested responses), optionally with E5 avoided. */
const planI = (avoidE5 = false): EventPlan => {
  const plan = suggestedPlan(steel(7));
  return avoidE5 ? { ...plan, choices: { ...plan.choices, E5: 'avoid' } } : plan;
};
/** The plan of (c) as the replay reads it: upfront 0, reserve 4 weeks and 3.000 (R8). */
const replayPlanC: ReplayPlan = {
  ...eventPlanC,
  reserve: planC.reserve,
  upfront: 0,
  costExclReserve: baseCost(steel(7), constructionWeeks(estimatesC)),
};
/** A policy from effects by event id; ids not listed are undecided. */
const decide =
  (effects: Partial<Record<string, Effect>>): Policy =>
  event =>
    effects[event.id] ?? null;
/**
 * Example (d), the student's choices as effects. The impacts are the ones (d) states (E5 accepted: 4 weeks
 * and 2.000; E8 later: 3.000); story 4.4 builds them as options.
 */
const studentD = decide({
  E1: { cost: 0, idle: 0 },
  E5: { cost: mnok('2.000'), idle: wk(4) },
  E8: { cost: mnok('3.000'), idle: 0 },
});
/** The overrun in (c), (f), (h): groundworks, W = 16 work weeks, no work mode yet (R20, R21). */
const overtimeC = () => overtimeOption('ground', 16, null) as Option;
const hireC = (h: number) => {
  const result = hireOption('ground', 16, h, null);
  if (!result || isRefused(result)) throw new Error(`h = ${h} gave no option`);
  return result;
};
/** [cost, week] of the (c) playthrough with E1 decided as `effect`, full (R24) or visible at a week (R34). */
const forecastC = (effect: Effect, visibleAt?: number) => {
  const run = replay(replayPlanC, tableCD(), decide({ E1: effect }), visibleAt === undefined ? {} : { visibleAt });
  return [run.cost, run.week];
};
/** The overrun's options ordered by forecast cost, then week (as R25 ranks), in one view. */
const rankC = (visibleAt?: number) =>
  overrunOptions('ground', 16, null)
    .map(o => ({ id: o.id, f: forecastC(o.effect, visibleAt) }))
    .sort((a, b) => a.f[0] - b.f[0] || a.f[1] - b.f[1])
    .map(o => o.id);
/** The student's state in (d) and (g) before E8 or O1: E1 taken as the delay, E5's impact taken. */
const stateD: Effect[] = [
  { cost: 0, idle: 0 },
  { cost: mnok('2.000'), idle: wk(4) },
];
/** [option, full cost, full week] for each option of event `index`, forecast from the decisions before it. */
const optionForecasts = (index: number, options: Option[], opportunity?: [number, number]) =>
  forecastOptions(replayPlanC, tableCD(opportunity), stateD.slice(0, index), index, options, 0).map(f => [
    f.option.id,
    f.full.cost,
    f.full.week,
  ]);
/** R25: the AI's rank ('best' or 'second') at every event of seed 115 on the reference plan, each event decided as its first option. */
const ranksI = (difficulty: 'medium' | 'hard') => {
  const plan = suggestedPlan(steel(7));
  const draws = drawAll(115);
  const { actual, events } = selectEvents(plan, draws);
  const decisions: Effect[] = [];
  return events.map((event, index) => {
    const run = replay(plan, draws, (_e, i) => decisions[i] ?? null);
    const ctx = { concept: plan.concept, choices: plan.choices, W: actual[event.part], mode: modeAt(run, event.part) };
    const options = eventOptions(event, ctx);
    const { record } = recommend(plan, draws, difficulty, decisions, index, options, run.events[index].week);
    decisions.push(options[0].effect);
    return record.values.rank;
  });
};
/** R26: the bridge of (d) and (g), the student's effects in event order (E1, E5, [O1,] E8), on easy. */
const bridgeD = () =>
  bridge(replayPlanC, tableCD(), 'easy', [stateD[0], stateD[1], { cost: mnok('3.000'), idle: 0 }], exampleTargets);
const bridgeG = () =>
  bridge(
    replayPlanC,
    tableCD([0.2, 0.2]),
    'easy',
    [stateD[0], stateD[1], opportunityOptions('O1')[0].effect, { cost: mnok('3.000'), idle: 0 }],
    exampleTargets,
  );
/** R31, example (e): the (c) playthrough with E1 and E5 decided as in (d), visible at a week (R34). */
const decidedE = { E1: { cost: 0, idle: 0 }, E5: { cost: mnok('2.000'), idle: wk(4) } };
const runE = (effects: Partial<Record<string, Effect>>, visibleAt: number) =>
  replay(replayPlanC, tableCD(), decide(effects), { visibleAt });
const STATE_NAME: Record<MilestoneState, string> = {
  planned: 'Planlagt',
  atRisk: 'I fare',
  reached: 'Nådd',
  missed: 'Ikke nådd',
};
/** The states of Råbygg ferdig (29) and Tett bygg (37) at playback week `now`. */
const statesE = (effects: Partial<Record<string, Effect>>, now: number) => {
  const { frame, envelope } = runE(effects, now).parts;
  return [
    STATE_NAME[milestoneState(wk(29), frame.finish, now)],
    STATE_NAME[milestoneState(wk(37), envelope.finish, now)],
  ];
};
/** R27, R28: the student's choices in (d), as option ids in event order (E1, E5, E8). */
const choicesD: StudentChoice[] = [{ option: 'delay' }, { option: 'impact' }, { option: 'later' }];
const trustD = () => trust(replayPlanC, tableCD(), 'easy', choicesD);
/** R30: example (k), the ranked impact rows of the (d) playthrough. */
const impactK = () => impact(replayPlanC, tableCD(), 'easy', choicesD);
/** [cost, weeks] of each of rows `from`–`to` (1-based ranks) of (k). */
const impactRows = (from: number, to: number) =>
  impactK()
    .slice(from - 1, to)
    .flatMap(r => [r.cost, r.weeks]);
/** [recommendations, followed, right] of one stage of a trust count. */
const trustStage = (t: ReturnType<typeof trust>, stage: 1 | 2) => {
  const r = t.records.filter(x => x.stage === stage);
  return [r.length, r.filter(x => x.followed).length, r.filter(x => x.right).length];
};
const goalOf = (gs: readonly Goal[], id: Goal['id']) => gs.find(g => g.id === id);
const runOf = ({ cost, week }: { cost: number; week: number }) => [cost, week];
/** R26: causes 1 and 2 and the sum of all four, as (d) and (g) state them. */
const causesOf = (b: ReturnType<typeof bridge>) => {
  const [plan, estimate] = b.causes.map(c => c.cost);
  return [plan, estimate, b.causes.reduce((sum, c) => sum + c.cost, 0)];
};
/** R26: causes 3 and 4 (events, the student's decisions); run 3 is the AI's own run (rules revision 14). */
const laterCausesOf = (b: ReturnType<typeof bridge>) => b.causes.slice(2).map(c => c.cost);
const knownIds = new Set<string>(knownRisks(steel(7)).map(r => r.risk.id));
const risksOf = (s: Selection) => s.events.filter(e => knownIds.has(e.id)).map(e => e.id);
const overrunOf = (s: Selection) => s.events.find(e => e.id === 'E1')?.part;
const opportunityOf = (s: Selection) => s.events.find(e => e.id === 'O1' || e.id === 'O2')?.id ?? false;
const orderOf = (s: Selection) => s.events.map(e => `${e.id} at ${e.part}`);

const examples: Example[] = [
  {
    id: 'a',
    rules: ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R10', 'R11', 'R12', 'R14'],
    inputs: { concept: { floors: 7, system: 'steel' } },
    answers: [
      { rule: 'R4', what: 'height 28 m ≤ 28 m: no breach', value: [], actual: () => zoningBreaches(steel(7)) },
      { rule: 'R2', what: 'footprint 329 m²', value: 329, actual: () => footprint(steel(7)) },
      { rule: 'R2', what: 'plot area 548 m²', value: 548, actual: () => plotArea(steel(7)) },
      { rule: 'R3', what: 'plot cost 76.720', value: mnok('76.720'), actual: () => plotCost(steel(7)) },
      { rule: 'R5', what: 'work cost 68.034', value: mnok('68.034'), actual: () => buildingCost(steel(7)).work },
      {
        rule: 'R5',
        what: 'lift cost 4.200 (2 lifts)',
        value: mnok('4.200'),
        actual: () => buildingCost(steel(7)).liftCost,
      },
      {
        rule: 'R5',
        what: 'fire cost 3.300 (BKL 3, steel)',
        value: mnok('3.300'),
        actual: () => buildingCost(steel(7)).fire,
      },
      {
        rule: 'R5',
        what: 'building cost 75.534',
        value: mnok('75.534'),
        actual: () => buildingCost(steel(7)).total,
      },
      {
        rule: 'R6',
        what: 'frame 8 weeks; construction 46, total 58',
        value: [wk(8), wk(46), wk(58)],
        actual: () => durations(7),
      },
      {
        rule: 'R7',
        what: 'site overhead 13.800',
        value: mnok('13.800'),
        actual: () => siteOverhead(constructionWeeks(referenceDurations(steel(7)))),
      },
      { rule: 'R8', what: 'base cost 166.054', value: mnok('166.054'), actual: () => baseCost(steel(7)) },
      {
        rule: 'R11',
        what: 'expected totals E4 accept 1.020, reduce 1.190, transfer 1.095, avoid 1.700',
        value: [mnok('1.020'), mnok('1.190'), mnok('1.095'), mnok('1.700')],
        actual: () => totals('E4'),
      },
      {
        rule: 'R11',
        what: 'expected totals E5 accept 1.280, reduce 1.280, transfer 1.480, avoid 1.600',
        value: [mnok('1.280'), mnok('1.280'), mnok('1.480'), mnok('1.600')],
        actual: () => totals('E5'),
      },
      {
        rule: 'R11',
        what: 'expected totals E2 accept 0.175, reduce 0.135, transfer 0.193, avoid 0.250',
        value: [mnok('0.175'), mnok('0.135'), mnok('0.193'), mnok('0.250')],
        actual: () => totals('E2'),
      },
      {
        rule: 'R11',
        what: 'expected totals E3 accept 0.300, reduce 0.390, transfer not offered, avoid 0.600',
        value: [mnok('0.300'), mnok('0.390'), 'not offered', mnok('0.600')],
        actual: () => totals('E3'),
      },
      {
        rule: 'R12',
        what: 'suggested responses E4 accept, E5 reduce (tie broken on delay), E2 reduce, E3 accept',
        value: ['accept', 'reduce', 'reduce', 'accept'],
        actual: () => {
          const s = suggestedResponses(steel(7));
          return [s.E4, s.E5, s.E2, s.E3];
        },
      },
      {
        rule: 'R12',
        what: 'upfront cost 0.740',
        value: mnok('0.740'),
        actual: () => exposure(steel(7), suggestedResponses(steel(7))).upfront,
      },
      {
        rule: 'R12',
        what: 'expected delay 4.2 weeks, expected cost 0.735',
        value: [tenths(4.2), mnok('0.735')],
        actual: () => {
          const e = exposure(steel(7), suggestedResponses(steel(7)));
          return [e.expectedDelayTenths, e.expectedCost];
        },
      },
      {
        rule: 'R12',
        what: 'reserve 9 weeks and 3.435',
        value: [wk(9), mnok('3.435')],
        actual: () => {
          const r = suggestedReserve(steel(7), suggestedResponses(steel(7)));
          return [r.weeks, r.cost];
        },
      },
      {
        rule: 'R14',
        what: 'plan week 67, plan cost 170.229',
        value: [wk(67), mnok('170.229')],
        actual: () => [suggestedPlan(steel(7)).week, suggestedPlan(steel(7)).cost],
      },
      {
        rule: 'R14',
        what: 'target week 67, target cost 171 (rounded up)',
        value: [wk(67), mnok('171')],
        actual: () => [targets().week, targets().cost],
      },
    ],
  },
  {
    id: 'b',
    rules: ['R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R14'],
    inputs: {
      concepts: [
        { floors: 4, system: 'steel' },
        { floors: 7, system: 'steel' },
        { floors: 8, system: 'steel' },
      ],
    },
    answers: [
      { rule: 'R2', what: '4 floors: plot area 958 m²', value: 958, actual: () => plotArea(steel(4)) },
      { rule: 'R3', what: '4 floors: plot cost 134.120', value: mnok('134.120'), actual: () => plotCost(steel(4)) },
      {
        rule: 'R5',
        what: '4 floors: lifts 1.200, fire class 0',
        value: [mnok('1.200'), 0],
        actual: () => [buildingCost(steel(4)).liftCost, buildingCost(steel(4)).fire],
      },
      {
        rule: 'R6',
        what: '4 floors: frame 5, construction 43, total 55',
        value: [wk(5), wk(43), wk(55)],
        actual: () => durations(4),
      },
      {
        rule: 'R7',
        what: '4 floors: site overhead 12.900',
        value: mnok('12.900'),
        actual: () => siteOverhead(constructionWeeks(referenceDurations(steel(4)))),
      },
      { rule: 'R8', what: '4 floors: base cost 214.437', value: mnok('214.437'), actual: () => baseCost(steel(4)) },
      {
        rule: 'R8',
        what: '7 floors: base cost 166.054, total 58',
        value: [mnok('166.054'), wk(58)],
        actual: () => [baseCost(steel(7)), totalWeeks(referenceDurations(steel(7)))],
      },
      {
        rule: 'R8',
        what: '4 floors cost 48.383 more and save 3 weeks',
        value: [mnok('48.383'), wk(3)],
        actual: () => [
          baseCost(steel(4)) - baseCost(steel(7)),
          totalWeeks(referenceDurations(steel(7))) - totalWeeks(referenceDurations(steel(4))),
        ],
      },
      {
        rule: 'R4',
        what: '8 floors: 32 m > 28 m, not allowed (a breach as data, not an error)',
        value: [{ limit: 'height', value: 32, max: 28 }],
        actual: () => zoningBreaches(steel(8)),
      },
    ],
  },
  {
    id: 'c',
    rules: ['R8', 'R9', 'R16', 'R18', 'R20', 'R21', 'R24', 'R25', 'R28'],
    inputs: { ...planC, deviations: { ground: 20, frame: 10, envelope: 0, interior: 30, handover: -10 } },
    answers: [
      {
        rule: 'R9',
        what: 'stage 1 warning on groundworks only (|10 − 13| = 3 > 2.6)',
        value: ['ground'],
        actual: () => PARTS.filter(part => estimateWarning(estimatesC[part], referenceDurations(steel(7))[part])),
      },
      {
        rule: 'R8',
        what: 'plan cost excl. reserve 163.354',
        value: mnok('163.354'),
        actual: () => baseCost(steel(7), constructionWeeks(estimatesC)),
      },
      {
        rule: 'R8',
        what: 'plan cost 166.354, plan week 53',
        value: [mnok('166.354'), wk(53)],
        actual: () => [
          planCost(baseCost(steel(7), constructionWeeks(estimatesC)), 0, planC.reserve.cost),
          planWeek(estimatesC, planC.reserve.weeks),
        ],
      },
      {
        rule: 'R16',
        what: 'actual durations 12, 16, 9, 10, 13, 5',
        value: Object.values(actualC),
        actual: () => PARTS.map(p => selectEvents(eventPlanC, tableCD()).actual[p]),
      },
      {
        rule: 'R18',
        what: 'the overrun hits groundworks (largest gap, 6 weeks)',
        value: 'ground',
        actual: () => overrunOf(selectEvents(eventPlanC, tableCD())),
      },
      {
        rule: 'R24',
        what: 'take the delay: 168.154, week 65',
        value: [mnok('168.154'), wk(65)],
        actual: () => {
          const run = replay(replayPlanC, tableCD(), decide({ E1: { cost: 0, idle: 0 } }));
          return [run.cost, run.week];
        },
      },
      {
        rule: 'R20',
        what: 'overtime: 14 weeks for 0.546',
        value: [wk(14), mnok('0.546')],
        actual: () => [overtimeC().effect.work, overtimeC().effect.cost],
      },
      {
        rule: 'R24',
        what: 'overtime: 168.100, week 63',
        value: [mnok('168.100'), wk(63)],
        actual: () => forecastC(overtimeC().effect),
      },
      {
        rule: 'R21',
        what: 'hire 12: 13 weeks for 1.901',
        value: [wk(13), mnok('1.901')],
        actual: () => [hireC(12).effect.work, hireC(12).effect.cost],
      },
      {
        rule: 'R24',
        what: 'hire 12: 169.155, week 62',
        value: [mnok('169.155'), wk(62)],
        actual: () => forecastC(hireC(12).effect),
      },
      {
        rule: 'R25',
        what: 'the AI recommends overtime',
        value: 'overtime',
        actual: () =>
          recommend(replayPlanC, tableCD(), 'easy', [], 0, overrunOptions('ground', 16, null), 12).record.values.option,
      },
      {
        rule: 'R28',
        what: 'taking the delay misses "time costs money" (0.546 < 0.600)',
        value: true,
        // The playthrough of (d) with E5's alternative, so only the overrun decides the goal.
        actual: () =>
          goalOf(
            goals(replayPlanC, tableCD(), 'easy', [
              { option: 'delay' },
              { option: 'alternative' },
              { option: 'later' },
            ]),
            'time',
          )?.missed,
      },
    ],
  },
  {
    id: 'd',
    rules: ['R13', 'R17', 'R19', 'R22', 'R23', 'R24', 'R25', 'R26', 'R27', 'R28', 'R29'],
    inputs: {
      ...planC,
      actual: actualC,
      events: ['E1 at ground', 'E5 at ground, after E1', 'E8 at interior'],
      difficulty: 'easy',
      student: { E1: 'take the delay', E5: 'take the impact', E8: 'later' },
    },
    answers: [
      {
        rule: 'R19',
        what: 'E1 at groundworks, E5 at groundworks after E1, E8 at technical and interior',
        value: ['E1 at ground', 'E5 at ground', 'E8 at interior'],
        actual: () => orderOf(selectEvents(eventPlanC, tableCD())),
      },
      {
        rule: 'R22',
        what: 'E5 alternative: 2 weeks, 2.500; forecast 171.254 (week 67) against 171.354 (week 69)',
        value: [wk(2), mnok('2.500'), mnok('171.254'), wk(67), mnok('171.354'), wk(69)],
        actual: () => {
          const options = riskOptions(steel(7), eventPlanC.choices, 'E5', 'ground', 16, null);
          const [impact, alternative] = optionForecasts(1, options);
          return [options[1].effect.idle, options[1].effect.cost, alternative[1], alternative[2], impact[1], impact[2]];
        },
      },
      {
        rule: 'R23',
        what: 'E8 now 173.954 (week 71) against later 174.354 (week 69)',
        value: [mnok('173.954'), wk(71), mnok('174.354'), wk(69)],
        actual: () => optionForecasts(2, changeRequestOptions()).flatMap(([, cost, week]) => [cost, week]),
      },
      {
        rule: 'R26',
        what: 'plan run: 163.354, week 49',
        value: [mnok('163.354'), wk(49)],
        actual: () => runOf(bridgeD().runs.plan),
      },
      {
        rule: 'R26',
        what: 'run 2: 168.154, week 65',
        value: [mnok('168.154'), wk(65)],
        actual: () => runOf(bridgeD().runs.estimate),
      },
      {
        rule: 'R26',
        what: 'run 3 (AI choices): 173.690, week 67',
        value: [mnok('173.690'), wk(67)],
        actual: () => runOf(bridgeD().runs.ai),
      },
      {
        rule: 'R26',
        what: 'run 4 (student): 174.354, week 69',
        value: [mnok('174.354'), wk(69)],
        actual: () => runOf(bridgeD().runs.final),
      },
      {
        rule: 'R26',
        what: 'bridge causes 1 and 2: −7.646, +4.800; sum +3.354',
        value: [mnok('-7.646'), mnok('4.800'), mnok('3.354')],
        actual: () => causesOf(bridgeD()),
      },
      {
        rule: 'R26',
        what: 'bridge causes 3 and 4: +5.536, +0.664',
        value: [mnok('5.536'), mnok('0.664')],
        actual: () => laterCausesOf(bridgeD()),
      },
      {
        rule: 'R13',
        what: 'reserve: all 3.000 used, the reserve ran out',
        value: [mnok('3.000'), true],
        actual: () => {
          const use = reserveUse(replayPlanC, replay(replayPlanC, tableCD(), studentD));
          return [use.cost, use.ranOut];
        },
      },
      {
        rule: 'R29',
        what: 'student: slightly over on week and cost',
        value: ['Litt over', 'Litt over'],
        actual: () => bands(69, '174.354'),
      },
      {
        rule: 'R29',
        what: "run 3 (Rådgiver's run): on target for the week, slightly over on cost",
        value: ['På mål', 'Litt over'],
        actual: () => bands(67, '173.690'),
      },
      {
        rule: 'R27',
        what: 'stage 2: 3 recommendations, 0 followed, 3 right',
        value: [3, 0, 3],
        actual: () => trustStage(trustD(), 2),
      },
      {
        rule: 'R27',
        what: 'stage 1: 6 suggestions, 1 followed, 4 right',
        value: [6, 1, 4],
        actual: () => trustStage(trustD(), 1),
      },
      {
        rule: 'R27',
        what: 'totals: 9, 1 followed, 7 right, 6 right not followed',
        value: [9, 1, 7, 6],
        actual: () => {
          const t = trustD();
          return [t.recommendations, t.followed, t.right, t.rightNotFollowed];
        },
      },
      {
        rule: 'R28',
        what: 'missed: time costs money, risk is managed, AI advice; not missed: resources have limits',
        value: ['time', 'risk', 'ai'],
        actual: () =>
          goals(replayPlanC, tableCD(), 'easy', choicesD)
            .filter(g => g.missed)
            .map(g => g.id),
      },
    ],
  },
  {
    id: 'e',
    rules: ['R31', 'R34'],
    inputs: { ...planC, actual: actualC, milestones: { frame: wk(29), envelope: wk(37) } },
    answers: [
      {
        rule: 'R31',
        what: 'pre-filled weeks: Råbygg ferdig 29, Tett bygg 37',
        value: [wk(29), wk(37)],
        actual: () => {
          const finish = plannedFinishes(estimatesC);
          return [finish.frame, finish.envelope];
        },
      },
      { rule: 'R31', what: 'week 0: both Planlagt', value: ['Planlagt', 'Planlagt'], actual: () => statesE({}, 0) },
      {
        rule: 'R31',
        what: 'week 12: visible 39 and 47, both I fare',
        value: [wk(39), wk(47), 'I fare', 'I fare'],
        actual: () => {
          const run = runE(decidedE, 12);
          return [run.parts.frame.finish, run.parts.envelope.finish, ...statesE(decidedE, 12)];
        },
      },
      {
        rule: 'R31',
        what: 'week 30: Råbygg ferdig Ikke nådd, Tett bygg I fare',
        value: ['Ikke nådd', 'I fare'],
        actual: () => statesE(decidedE, 30),
      },
      {
        rule: 'R31',
        what: 'debrief: actual 41 and 51, Ikke nådd, 12 and 14 weeks late',
        value: [wk(41), wk(51), wk(12), wk(14)],
        actual: () => {
          const { frame, envelope } = replay(replayPlanC, tableCD(), studentD).parts;
          return [frame.finish, envelope.finish, frame.finish - wk(29), envelope.finish - wk(37)];
        },
      },
      {
        rule: 'R31',
        what: 'edited week 41 for Råbygg ferdig ends Nådd',
        value: 'Nådd',
        actual: () => {
          const run = replay(replayPlanC, tableCD(), studentD);
          return STATE_NAME[milestoneState(wk(41), run.parts.frame.finish, run.week)];
        },
      },
      {
        rule: 'R31',
        what: 'milestones change nothing: 174.354, week 69',
        value: [mnok('174.354'), wk(69)],
        actual: () => runOf(replay(replayPlanC, tableCD(), studentD)),
      },
    ],
  },
  {
    id: 'f',
    rules: ['R21', 'R32', 'R28'],
    inputs: { ...planC, actual: actualC, event: 'E1 at ground, W = 16' },
    answers: [
      {
        rule: 'R21',
        what: 'D for h = 4, 8, 12, 16: 15, 14, 13, 12',
        value: [wk(15), wk(14), wk(13), wk(12)],
        actual: () => [4, 8, 12, 16].map(h => hireC(h).effect.work),
      },
      {
        rule: 'R21',
        what: 'extra cost 0.731, 1.365, 1.901, 2.340',
        value: [mnok('0.731'), mnok('1.365'), mnok('1.901'), mnok('2.340')],
        actual: () => [4, 8, 12, 16].map(h => hireC(h).effect.cost),
      },
      {
        rule: 'R21',
        what: 'forecast 168.585, 168.919, 169.155, 169.294; weeks 64, 63, 62, 61',
        value: [mnok('168.585'), mnok('168.919'), mnok('169.155'), mnok('169.294'), wk(64), wk(63), wk(62), wk(61)],
        actual: () => {
          const f = [4, 8, 12, 16].map(h => forecastC(hireC(h).effect));
          return [...f.map(x => x[0]), ...f.map(x => x[1])];
        },
      },
      {
        rule: 'R21',
        what: 'against taking the delay +0.431, +0.765, +1.001, +1.140',
        value: [mnok('0.431'), mnok('0.765'), mnok('1.001'), mnok('1.140')],
        actual: () => [4, 8, 12, 16].map(h => forecastC(hireC(h).effect)[0] - forecastC({ cost: 0, idle: 0 })[0]),
      },
      {
        rule: 'R32',
        what: 'h = 20 is not possible (44 > 40); the plus stops at 16',
        value: 16,
        actual: () => (isRefused(hireOption('ground', 16, 20, null)) ? maxHire() : 'h = 20 allowed'),
      },
      {
        rule: 'R28',
        what: 'hiring 4 or 8 misses "resources have limits"',
        value: [4, 8],
        actual: () =>
          [4, 8, 12, 16].filter(
            h =>
              goalOf(
                goals(replayPlanC, tableCD(), 'easy', [
                  { option: 'hire', h },
                  { option: 'alternative' },
                  { option: 'later' },
                ]),
                'resources',
              )?.missed,
          ),
      },
    ],
  },
  {
    id: 'g',
    rules: ['R33', 'R24', 'R25', 'R26', 'R29'],
    inputs: { ...planC, actual: actualC, student: { E1: 'take the delay', E5: 'take the impact', E8: 'later' } },
    draws: { 15: 0.2, 16: 0.2 },
    answers: [
      {
        rule: 'R33',
        what: 'n = 3 and slot 15 0.20 < 0.30: O1 occurs at groundworks',
        value: 'O1',
        actual: () => opportunityOf(selectEvents(eventPlanC, tableCD([0.2, 0.2]))),
      },
      {
        rule: 'R24',
        what: 'take it: 170.454, week 70',
        value: [mnok('170.454'), wk(70)],
        actual: () => optionForecasts(2, opportunityOptions('O1'), [0.2, 0.2])[0].slice(1),
      },
      {
        rule: 'R24',
        what: 'decline: 171.354, week 69',
        value: [mnok('171.354'), wk(69)],
        actual: () => optionForecasts(2, opportunityOptions('O1'), [0.2, 0.2])[1].slice(1),
      },
      {
        rule: 'R25',
        what: 'the AI recommends taking it',
        value: 'take',
        actual: () =>
          recommend(replayPlanC, tableCD([0.2, 0.2]), 'easy', stateD, 2, opportunityOptions('O1'), 12).record.values
            .option,
      },
      {
        rule: 'R26',
        what: 'student takes it: 173.454, week 70',
        value: [mnok('173.454'), wk(70)],
        actual: () => runOf(bridgeG().runs.final),
      },
      {
        rule: 'R26',
        what: 'run 3: 172.790, week 68',
        value: [mnok('172.790'), wk(68)],
        actual: () => runOf(bridgeG().runs.ai),
      },
      {
        rule: 'R26',
        what: 'bridge causes 1 and 2: −7.646, +4.800; sum +2.454',
        value: [mnok('-7.646'), mnok('4.800'), mnok('2.454')],
        actual: () => causesOf(bridgeG()),
      },
      {
        rule: 'R26',
        what: 'bridge causes 3 and 4: +4.636, +0.664',
        value: [mnok('4.636'), mnok('0.664')],
        actual: () => laterCausesOf(bridgeG()),
      },
      {
        rule: 'R29',
        what: 'both slightly over (limits 179.550 and week 71)',
        value: ['Litt over', 'Litt over'],
        actual: () => bands(70, '173.454'),
      },
    ],
  },
  {
    id: 'h',
    rules: ['R34', 'R24', 'R13'],
    inputs: { ...planC, actual: actualC },
    answers: [
      {
        rule: 'R34',
        what: 'week 0: visible 163.354, week 49; full 168.154, week 65',
        value: [mnok('163.354'), wk(49), mnok('168.154'), wk(65)],
        actual: () => {
          const visible = replay(replayPlanC, tableCD(), decide({}), { visibleAt: 0 });
          const full = replay(replayPlanC, tableCD(), decide({}));
          return [visible.cost, visible.week, full.cost, full.week];
        },
      },
      {
        rule: 'R34',
        what: 'week 12, take the delay: visible 165.154, week 55',
        value: [mnok('165.154'), wk(55)],
        actual: () => {
          const run = replay(replayPlanC, tableCD(), decide({ E1: { cost: 0, idle: 0 } }), { visibleAt: 12 });
          return [run.cost, run.week];
        },
      },
      {
        rule: 'R34',
        what: 'week 12, overtime: visible 165.100, week 53',
        value: [mnok('165.100'), wk(53)],
        actual: () => forecastC(overtimeC().effect, 12),
      },
      {
        rule: 'R34',
        what: 'week 12, hire 12: visible 166.155, week 52',
        value: [mnok('166.155'), wk(52)],
        actual: () => forecastC(hireC(12).effect, 12),
      },
      {
        rule: 'R34',
        what: 'each option is 3.000 and 10 weeks below R24',
        value: [mnok('3.000'), wk(10)],
        actual: () => {
          const gaps = overrunOptions('ground', 16, null).map(o => {
            const [full, visible] = [forecastC(o.effect), forecastC(o.effect, 12)];
            return `${full[0] - visible[0]}/${full[1] - visible[1]}`;
          });
          const [cost, weeks] = gaps[0].split('/').map(Number);
          return gaps.every(g => g === gaps[0]) ? [cost, weeks] : gaps;
        },
      },
      {
        rule: 'R34',
        what: 'the ranking is the same as R24: overtime, delay, hire 12',
        value: ['overtime', 'delay', 'hire'],
        actual: () => (rankC(12).join() === rankC().join() ? rankC(12) : ['differs', ...rankC()]),
      },
    ],
  },
  {
    id: 'i',
    rules: ['R15', 'R16', 'R17', 'R18', 'R25', 'R33'],
    inputs: { seed: 115, concept: { floors: 7, system: 'steel' }, estimates: reference },
    draws: {
      0: 0.2682,
      1: 0.9728,
      2: 0.9265,
      3: 0.2672,
      4: 0.587,
      5: 0.6846,
      6: 0.047,
      7: 0.4766,
      8: 0.7998,
      9: 0.7585,
      10: 0.5543,
      11: 0.6627,
      12: 0.6074,
      13: 0.7396,
      14: 0.6515,
      15: 0.5104,
      16: 0.4384,
    },
    answers: [
      {
        rule: 'R16',
        what: 'deviations 0, +30, +30, 0, +10 %; actual 13, 10, 13, 10, 6',
        value: [wk(13), wk(10), wk(13), wk(10), wk(6)],
        actual: () => PARTS.slice(1).map(p => selectEvents(planI(), drawAll(115)).actual[p]),
      },
      {
        rule: 'R17',
        what: 'only E5 occurs (0.0470 < 0.40)',
        value: ['E5'],
        actual: () => risksOf(selectEvents(planI(), drawAll(115))),
      },
      {
        rule: 'R18',
        what: 'the overrun hits the envelope (gaps 0, 2, 3, 0, 1)',
        value: 'envelope',
        actual: () => overrunOf(selectEvents(planI(), drawAll(115))),
      },
      {
        rule: 'R25',
        what: 'event order E5, E1, E8; medium best each time',
        value: ['best', 'best', 'best'],
        actual: () => ranksI('medium'),
      },
      {
        rule: 'R25',
        what: 'hard: second-best, best, second-best',
        value: ['second', 'best', 'second'],
        actual: () => ranksI('hard'),
      },
      {
        rule: 'R33',
        what: 'n = 3 and 0.5104 ≥ 0.30: no opportunity',
        value: false,
        actual: () => opportunityOf(selectEvents(planI(), drawAll(115))),
      },
      {
        rule: 'R17',
        what: 'if E5 is avoided, E2 occurs (u ÷ p 1.362 < 2.282 < 3.199)',
        value: ['E2'],
        actual: () => risksOf(selectEvents(planI(true), drawAll(115))),
      },
    ],
  },
  {
    id: 'j',
    rules: ['R29'],
    inputs: { target: { cost: mnok('171'), week: wk(67) } },
    answers: [
      {
        rule: 'R29',
        what: 'limits 179.550 and week 71',
        value: [mnok('179.550'), wk(71)],
        actual: () => [bandLimits(targets()).cost, bandLimits(targets()).week],
      },
      {
        rule: 'R29',
        what: '171.000 and week 67: På mål',
        value: ['På mål', 'På mål'],
        actual: () => bands(67, '171.000'),
      },
      {
        rule: 'R29',
        what: '174.354 and week 69: Litt over',
        value: ['Litt over', 'Litt over'],
        actual: () => bands(69, '174.354'),
      },
      {
        rule: 'R29',
        what: '179.550 and week 71: Litt over',
        value: ['Litt over', 'Litt over'],
        actual: () => bands(71, '179.550'),
      },
      {
        rule: 'R29',
        what: '179.551 and week 72: Klart over',
        value: ['Klart over', 'Klart over'],
        actual: () => bands(72, '179.551'),
      },
    ],
  },
  {
    id: 'k',
    rules: ['R30'],
    inputs: { playthrough: 'example (d)', final: { cost: mnok('174.354'), week: wk(69) } },
    answers: [
      {
        rule: 'R30',
        what: 'ranked impacts: ground +1.800/+6, interior +1.500/+5, E5 response −0.960/−2, frame +0.600/+2',
        value: [mnok('1.800'), wk(6), mnok('1.500'), wk(5), mnok('-0.960'), wk(-2), mnok('0.600'), wk(2)],
        actual: () => impactRows(1, 4),
      },
      {
        rule: 'R30',
        what: 'then envelope +0.600/+2, E8 −0.400/+2, handover +0.300/+1, E5 −0.100/−2, E2 +0.100/0, E1 −0.054/−2',
        value: [
          mnok('0.600'),
          wk(2),
          mnok('-0.400'),
          wk(2),
          mnok('0.300'),
          wk(1),
          mnok('-0.100'),
          wk(-2),
          mnok('0.100'),
          0,
          mnok('-0.054'),
          wk(-2),
        ],
        actual: () => impactRows(5, 10),
      },
      {
        rule: 'R30',
        what: 'rows 4–10 are small (under 0.900 and under 3 weeks)',
        value: [4, 10],
        actual: () => {
          const small = impactK()
            .slice(0, 10)
            .filter(r => r.small)
            .map(r => r.rank);
          // Contiguous: the first and last small rank, and exactly the rows between them.
          const [first, last] = [small[0], small[small.length - 1]];
          return small.length === last - first + 1 ? [first, last] : small;
        },
      },
      {
        rule: 'R30',
        what: 'estimate rows sum to 4.800 and 16 weeks (bridge cause 2)',
        value: [mnok('4.800'), wk(16)],
        actual: () => {
          const rows = impactK().filter(r => r.kind === 'estimate');
          return [rows.reduce((s, r) => s + r.cost, 0), rows.reduce((s, r) => s + r.weeks, 0)];
        },
      },
      {
        rule: 'R30',
        what: 'closeness at 7 floors: steel 170.229 and CLT 171.210 differ 0.981, both work',
        value: [mnok('0.981'), 'both'],
        actual: () => verdict(7, 'steel', 'clt'),
      },
      {
        rule: 'R30',
        what: 'closeness at 5 floors: precast and CLT differ 3.455 ≥ 3.420, recommends precast',
        value: [mnok('3.455'), 'precast'],
        actual: () => verdict(5, 'precast', 'clt'),
      },
      {
        rule: 'R30',
        what: 'closeness at 6 floors: 2.522 but the week bands differ, recommends firmly',
        value: [mnok('2.522'), 'firmly'],
        actual: () => verdict(6, 'precast', 'steel'),
      },
    ],
  },
  {
    id: 'l',
    rules: ['R18', 'R25', 'R34', 'R29'],
    inputs: { playthrough: 'example (d)', aiVeien: 'the reference plan (R14), the best option at every event' },
    answers: [
      {
        rule: 'R18',
        what: "AI-veien's overrun hits groundworks with 3 weeks (tie with technical and interior)",
        value: ['ground', wk(3)],
        actual: () => {
          const e1 = selectEvents(aiOwnPlan(), tableCD()).events.find(e => e.id === 'E1');
          return [e1?.part, e1?.size];
        },
      },
      {
        rule: 'R25',
        what: 'AI-veien picks overtime 168.840, heavy overtime 170.230, approve now 172.830',
        value: [
          ['overtime', mnok('168.840')],
          ['heavyOvertime', mnok('170.230')],
          ['now', mnok('172.830')],
        ],
        actual: () => aiOwnRun(tableCD()).records.map(r => [r.values.option, r.values.cost]),
      },
      {
        rule: 'R25',
        what: "AI-veien's final result: week 65 and 172.830",
        value: [mnok('172.830'), wk(65)],
        actual: () => {
          const f = aiOwnFinal(tableCD());
          return [f.cost, f.week];
        },
      },
      {
        rule: 'R34',
        what: "AI-veien after the student's E1, E5 and E8: 167.640 (59), 169.030 (59), 172.830 (65)",
        value: [mnok('167.640'), wk(59), mnok('169.030'), wk(59), mnok('172.830'), wk(65)],
        actual: () =>
          [aiOwnAt(tableCD(), 12, 2, 1), aiOwnAt(tableCD(), 12, 2, 2), aiOwnAt(tableCD(), 51, 5, 1)].flatMap(r => [
            r.cost,
            r.week,
          ]),
      },
      {
        rule: 'R29',
        what: 'AI-veien: on target for the week, slightly over on cost',
        value: ['På mål', 'Litt over'],
        actual: () => bands(65, '172.830'),
      },
    ],
  },
];

describe('FR-31 every worked example in rules §4 has a fixture', () => {
  it('the fixtures are exactly the examples (a)–(l) in the document, in order', () => {
    const headings = [...rules.matchAll(/^### Example \(([a-z])\)/gm)].map(m => m[1]);
    expect(headings.length).toBeGreaterThanOrEqual(12);
    expect(examples.map(e => e.id)).toEqual(headings);
  });

  it('every answer names a rule that the example lists, and every listed rule exists in §3', () => {
    const ids = new Set([...rules.matchAll(/^\*\*(R\d+)\./gm)].map(m => m[1]));
    for (const e of examples) {
      for (const r of e.rules) expect(ids.has(r), `example (${e.id}) lists ${r}`).toBe(true);
      for (const a of e.answers) expect(e.rules, `example (${e.id}): ${a.what}`).toContain(a.rule);
    }
  });

  it('every injected draw is a slot of R15 and in [0, 1)', () => {
    for (const e of examples) {
      for (const [slot, u] of Object.entries(e.draws ?? {})) {
        expect(Number.isInteger(Number(slot)) && Number(slot) >= 0, `example (${e.id}) slot ${slot}`).toBe(true);
        expect(Number(slot), `example (${e.id})`).toBeLessThan(DRAW_COUNT);
        expect(u).toBeGreaterThanOrEqual(0);
        expect(u).toBeLessThan(1);
      }
    }
  });

  it('every MNOK amount in a fixture appears in that example’s text in §4 (no copying typos)', () => {
    const sectionOf = (id: string) => {
      const start = rules.indexOf(`### Example (${id})`);
      const next = rules.slice(start + 1).search(/\n#{2,3} /);
      expect(start, `§4 example (${id})`).toBeGreaterThan(-1);
      return rules.slice(start, start + 1 + next);
    };
    const fixtureOf = (id: string) => {
      const start = fixtureSource.indexOf(`    id: '${id}',`);
      const end = fixtureSource.indexOf("    id: '", start + 1);
      expect(start, `fixture (${id})`).toBeGreaterThan(-1);
      return fixtureSource.slice(start, end < 0 ? fixtureSource.indexOf('\n];', start) : end);
    };
    for (const e of examples) {
      const text = sectionOf(e.id);
      const amounts = [...fixtureOf(e.id).matchAll(/mnok\('-?([\d.]+)'\)/g)].map(m => m[1]);
      for (const amount of amounts) expect(text, `example (${e.id}): ${amount}`).toContain(amount);
      for (const u of Object.values(e.draws ?? {}))
        expect(text, `example (${e.id})`).toContain(u?.toFixed(e.id === 'i' ? 4 : 2));
    }
  });
});

describe('FR-31 the money and week helpers', () => {
  it('mnok parses the document amount exactly into whole NOK', () => {
    expect(mnok('168.154')).toBe(168_154_000);
    expect(mnok('-7.646')).toBe(-7_646_000);
    expect(mnok('0.0875')).toBe(87_500);
    expect(mnok('171')).toBe(171_000_000);
    expect(Object.is(mnok('-0.000'), 0)).toBe(true);
  });
  it('mnok throws on more than 4 decimals or a non-number', () => {
    expect(() => mnok('1.23456')).toThrow();
    expect(() => mnok('1,5')).toThrow();
    expect(() => mnok('')).toThrow();
  });
  it('wk keeps whole weeks (AD-3) and throws on a fraction', () => {
    expect(wk(46)).toBe(46);
    expect(wk(-2)).toBe(-2);
    expect(() => wk(8.4)).toThrow();
    expect(() => wk(Number.NaN)).toThrow();
  });
  it('tenths turns a fractional week into tenths, and throws on more than one decimal', () => {
    expect(tenths(4.2)).toBe(42);
    expect(() => tenths(70.35)).toThrow();
    expect(() => tenths(Number.POSITIVE_INFINITY)).toThrow();
  });
});

/** Every answer of `rule` that has an `actual`, checked against the document's value. */
function checkRule(rule: string): void {
  const answers = examples.flatMap(e => e.answers.filter(a => a.rule === rule && a.actual).map(a => ({ e, a })));
  expect(answers.length, `${rule} has built answers`).toBeGreaterThan(0);
  for (const { e, a } of answers) expect(a.actual?.(), `example (${e.id}): ${a.what}`).toEqual(a.value);
}

/** Rules with worked-example answers built so far (story 1.12: R2–R9; R1 has none, it is tested in concept.test.ts). */
const built = [
  'R2',
  'R3',
  'R4',
  'R5',
  'R6',
  'R7',
  'R8',
  'R9',
  'R11',
  'R12',
  'R13',
  'R14',
  'R16',
  'R17',
  'R18',
  'R19',
  'R20',
  'R21',
  'R22',
  'R23',
  'R24',
  'R25',
  'R27',
  'R28',
  'R29',
  'R30',
  'R31',
  'R32',
  'R33',
  'R34',
];

describe('R2–R14 and R29 worked examples: the building-block model, risks, targets and bands', () => {
  it('every answer of a built rule is computed, not left as a todo', () => {
    for (const e of examples) {
      for (const a of e.answers) {
        if (built.includes(a.rule)) expect(a.actual, `example (${e.id}): ${a.what}`).toBeDefined();
      }
    }
  });
  it('R2 examples (a), (b): footprint 329 m², plot area 548 and 958 m²', () => checkRule('R2'));
  it('R3 examples (a), (b): plot cost 76.720 and 134.120', () => checkRule('R3'));
  it('R4 examples (a), (b): 7 floors allowed, 8 floors break the 28 m height limit', () => checkRule('R4'));
  it('R5 examples (a), (b): work 68.034, lifts 4.200 and 1.200, fire 3.300 and 0, building 75.534', () =>
    checkRule('R5'));
  it('R6 examples (a), (b): frame 8 and 5, construction 46 and 43, total 58 and 55', () => checkRule('R6'));
  it('R7 examples (a), (b): site overhead 13.800 and 12.900', () => checkRule('R7'));
  it('R8 examples (a), (b), (c): base 166.054 and 214.437, plan 163.354 and 166.354, week 53', () => checkRule('R8'));
  it('R9 example (c): only the groundworks estimate warns', () => checkRule('R9'));
  it('R11 example (a): the expected totals of every response to E4, E5, E2 and E3', () => checkRule('R11'));
  it('R12 example (a): suggested responses, upfront 0.740, expected delay 4.2 and cost 0.735, reserve 9 weeks and 3.435', () =>
    checkRule('R12'));
  it('R14 example (a): plan week 67 and cost 170.229, targets week 67 and 171 MNOK', () => checkRule('R14'));
  it('R29 examples (d), (g), (j), (l): limits 179.550 and week 71, and every band', () => checkRule('R29'));
});

describe('R13 example (d): the reserve (story 4.2)', () => {
  it('R13 example (d): all 3.000 of the cost reserve is used, and the reserve ran out', () => checkRule('R13'));
});

describe('R24 and R34 worked examples: replay and the visible forecast (stories 4.2–4.4)', () => {
  it('R24 examples (c), (g): every overrun option, and taking O1 170.454 (week 70) against 171.354 (69)', () =>
    checkRule('R24'));
  it('R34 examples (h), (l): week 0, at week 12 every overrun option 3.000 and 10 weeks below R24, and AI-veien', () =>
    checkRule('R34'));
});

describe('R25 worked examples: the AI recommendation (story 4.5)', () => {
  it('R25 examples (c), (g), (i), (l): overtime, taking O1, the ranks on medium and hard for seed 115, and AI-veien', () =>
    checkRule('R25'));
});

describe('R27 and R28 worked examples: AI trust and learning goals (story 5.2)', () => {
  it('R27 example (d): stage 2 3, 0, 3; stage 1 6, 1, 4; totals 9, 1 followed, 7 right, 6 right not followed', () =>
    checkRule('R27'));
  it('R28 examples (c), (d), (f): the delay misses time; (d) misses time, risk and AI advice; hiring 4 or 8 misses resources', () =>
    checkRule('R28'));
});

describe('R22 and R23 worked examples: risk and change-request options (story 4.4)', () => {
  it('R22 example (d): the E5 alternative 2 weeks and 2.500 forecasts 171.254 (week 67) against 171.354 (69)', () =>
    checkRule('R22'));
  it('R23 example (d): approving E8 now 173.954 (week 71) against later 174.354 (69)', () => checkRule('R23'));
});

describe('R20, R21 and R32 worked examples: overtime and hiring (story 4.3)', () => {
  it('R20 example (c): overtime gives 14 weeks for 0.546', () => checkRule('R20'));
  it('R21 examples (c), (f): hiring 4, 8, 12, 16 gives 15, 14, 13, 12 weeks and every row of (f)', () =>
    checkRule('R21'));
  it('R32 example (f): h = 20 is refused, and the stepper stops at 16', () => checkRule('R32'));
});

describe('R16–R19 and R33 worked examples: event selection (story 4.1)', () => {
  it('R16 examples (c), (i): actual durations 12, 16, 9, 10, 13, 5 and 13, 10, 13, 10, 6', () => checkRule('R16'));
  it('R17 example (i): only E5 occurs, and E2 occurs instead when E5 is avoided', () => checkRule('R17'));
  it('R18 examples (c), (i), (l): the overrun hits groundworks, the envelope, and groundworks on a tie', () =>
    checkRule('R18'));
  it('R19 example (d): E1 and E5 at groundworks, then E8 at technical and interior', () => checkRule('R19'));
  it('R31 example (e): milestone weeks and states at weeks 0, 12 and 30, the debrief, the edited week', () =>
    checkRule('R31'));
  it('R33 examples (g), (i): O1 occurs with slot 15 at 0.20, none at 0.5104', () => checkRule('R33'));
});

// R26 is only partly built: the plan run, run 2, the student's run, causes 1 and 2 and the sum are computed.
// Run 3 and causes 3 and 4 in (d) and (g) stay todos: the document ranks E5 from the student's state (the
// alternative), while in the AI's own run E5 also offers heavy overtime, which R25 ranks best (story 5.1
// spec, Decision; the document's figures are a group point). So R26 is not in `built`.
describe('R26 examples (d), (g): the budget bridge runs (story 5.1)', () => {
  it('R26 examples (d), (g): runs 1, 2 and 4, causes 1 and 2, and the sums +3.354 and +2.454', () => checkRule('R26'));
});

describe('R30 example (k): decision impact ranking (story 5.3) and stage 1 closeness', () => {
  it('R30 example (k): the ten ranked impacts, rows 4–10 small, estimates 4.800 and 16 weeks; closeness 0.981 both, 3.455 precast, 2.522 firmly', () =>
    checkRule('R30'));
});

const exampleI = examples.find(e => e.id === 'i');

describe('R15 example (i): seed 115 on the reference plan', () => {
  it('R15 example (i): drawAll(115) gives the 17 slots of the document, to 4 decimals', () => {
    const draws = drawAll(115);
    expect(draws).toHaveLength(17);
    expect(exampleI, 'fixture (i)').toBeDefined();
    expect(Object.keys(exampleI?.draws ?? {})).toHaveLength(DRAW_COUNT);
    for (const [slot, u] of Object.entries(exampleI?.draws ?? {})) {
      expect(draws[Number(slot)], `slot ${slot}`).toBeCloseTo(u ?? Number.NaN, 4);
    }
  });

  it('R15 example (i): the slot groups are deviation 0–4, risk 5–8, reliability 9–14, opportunity 15–16', () => {
    // The table in example (i): the first and last slot of each group.
    expect(SLOTS).toEqual({
      deviation: { start: 0, count: 5 },
      risk: { start: 5, count: 4 },
      reliability: { start: 9, count: 6 },
      opportunity: { start: 15, count: 2 },
    });
    const draws = drawAll(115);
    expect(slots(draws, 'risk')).toEqual(draws.slice(5, 9));
    expect(slots(draws, 'opportunity')).toEqual([draws[15], draws[16]]);
  });
});

// Every answer the engine cannot compute yet, titled by rule id. The story that builds a rule turns
// its todos into tests: give the answer an `actual: () => …` and add one `it` per rule with a literal
// title that calls `checkRule` (see R2–R9 above), then add the rule to `built`.
for (const e of examples) {
  const todo = e.answers.filter(a => !a.actual);
  if (todo.length === 0) continue;
  describe(`example (${e.id})`, () => {
    for (const a of todo) it.todo(`${a.rule} example (${e.id}): ${a.what}`);
  });
}
