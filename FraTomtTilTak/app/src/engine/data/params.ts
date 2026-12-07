// Every parameter of the simulation, in one file (AD-5). To change an estimate, change it here;
// no rule function holds a number of its own. Each S-id is the row with the same id in
// simulation-rules.md §2.1, and params.test.ts fails if the two lists drift apart.
//
// Units are integers (rules §0, AD-3), named in each entry's `unit`:
//   NOK          whole kroner (0.300 MNOK = 300_000)
//   %            whole percent (0.90 = 90)
//   weeks×10     tenths of a week (12 weeks = 120, 1.2 weeks = 12)
//   h×100        hundredths of an hour (37.5 h = 3_750)
//   m², m        whole square metres, whole metres

export type System = 'cast' | 'precast' | 'steel' | 'clt';
export type Part = 'permit' | 'ground' | 'frame' | 'envelope' | 'interior' | 'handover';

/**
 * The rules' Flag column: `sourced` ([SOURCED]), `estimate` ([ESTIMATE], also when anchored or
 * partly sourced, and for rows that mix the two), `design` (a design choice or group decision) or
 * `derived` (flagged "(derived)" in the rules). Whatever the flag, params.test.ts checks the formula
 * of every value the rules compute from others (S2, S7, S12, S31).
 */
export type Flag = 'sourced' | 'estimate' | 'design' | 'derived';

export interface Param<T> {
  readonly value: T;
  readonly unit: string;
  /** The rules' Source column, shortened: P/V ids from the PRD, [n] from the research, or the decision. */
  readonly source: string;
  readonly flag: Flag;
}

type BySystem<T> = Readonly<Record<System, T>>;

const param = <T>(value: T, unit: string, source: string, flag: Flag): Param<T> => ({ value, unit, source, flag });

/** Fixed inputs that the parameters and rules build on: workplaces (rules §1.2) and the reference plan (R14). */
export const fixed = {
  workplaces: param(100, 'count', 'PRD Glossary', 'design'),
  /** R14: the reference plan the targets are derived from. */
  referenceConcept: param({ floors: 7, system: 'steel' as System }, 'concept', 'R14', 'design'),
} as const;

/** S1–S44, simulation rules §2.1. */
export const params = {
  S1: param(23, 'm² per workplace', 'P1', 'sourced'),
  S2: param(2_300, 'm² BTA', 'P1; S1 × workplaces (R1)', 'sourced'),
  S3: param(90, '% of BTA', 'P2', 'estimate'),
  S4: param(4, 'm per floor', 'P3', 'estimate'),
  S5: param(35_000, 'NOK per m² BRA', 'P4a', 'estimate'),
  S6: param(400, '% BRA', 'P5a', 'estimate'),
  S7: param(140_000, 'NOK per m² plot', 'S5 × S6 (R3)', 'derived'),
  S8: param(60, '% BYA', 'P5 / [18]; lowered from P5a', 'estimate'),
  S9: param(28, 'm', 'P5a; heights [20][21]', 'estimate'),
  S10: param(2_000, 'm²', 'Group decision', 'estimate'),
  S11: param(35_000, 'NOK per m² BTA', 'P6 (range; midpoint)', 'estimate'),
  S12: param(29_000, 'NOK per m² BTA', 'S11 less site overhead (R5)', 'estimate'),
  S13: param<BySystem<number>>(
    { cast: 96, precast: 100, steel: 102, clt: 105 },
    '% of S12',
    'CLT +5 %: P7 / [9]; others none found',
    'estimate',
  ),
  S14: param(300_000, 'NOK per construction week', 'P6s (R7)', 'estimate'),
  S15: param(true, 'lifts always included', 'P9 / TEK17 [30]', 'sourced'),
  S16: param({ fewFloorsUpTo: 4, few: 1, many: 2 }, 'lifts by floors', 'none', 'estimate'),
  S17: param(300_000, 'NOK per lift per floor served', 'Anchored on P9', 'estimate'),
  S18: param(
    { bkl2From: 3, bkl3From: 5 },
    'floors (risk class 2: BKL 2 from 3, BKL 3 from 5)',
    'TEK17 § 11-2, § 11-3, § 11-4',
    'sourced',
  ),
  S19: param<BySystem<number>>(
    { cast: 1_500_000, precast: 1_500_000, steel: 3_300_000, clt: 2_500_000 },
    'NOK from S18.bkl3From floors',
    'Fire research §3, §1.2, §6.3',
    'estimate',
  ),
  S20: param(120, 'weeks×10', 'V8 / [14]', 'sourced'),
  S21: param(520, 'weeks×10', 'P11, V1', 'estimate'),
  S22: param({ ground: 25, envelope: 20, interior: 20, handover: 10 }, '% of S21', 'V3, V5, V6, V7 [10]', 'estimate'),
  S23: param<BySystem<number>>(
    { cast: 20, precast: 15, steel: 12, clt: 10 },
    'weeks×10 per floor',
    'P12 / [10][16]; V9; V10',
    'estimate',
  ),
  S24: param([-10, 0, 10, 20, 30] as const, '% deviation from reference', 'V11 / E1', 'estimate'),
  S25: param(20, '% from reference', 'PRD FR-15; V11', 'design'),
  S26: param(3_750, 'h×100 per week', 'v0.5 (Norwegian norm)', 'sourced'),
  S27: param(24, 'workers', 'v0.5 crews', 'estimate'),
  S28: param(650, 'NOK per hour', 'P15', 'estimate'),
  S29: param(40, '% premium on overtime hours', 'P16 / aml § 10-6 [26]', 'sourced'),
  S30: param({ perWeek: 1_000, per4Weeks: 2_500, per52Weeks: 20_000 }, 'h×100', 'P17 / [26]', 'sourced'),
  S31: param(625, 'h×100 per worker per week', 'S30 per4Weeks ÷ 4', 'design'),
  S32: param({ min: 4, max: 16, start: 12 }, 'hired workers', 'v0.5', 'estimate'),
  S33: param({ output: 50, pay: 100 }, '% of a full worker', 'v0.5, PRD FR-20', 'estimate'),
  S34: param(
    { now: { cost: 2_000_000, delay: 20 }, later: { cost: 3_000_000, delay: 0 } },
    'NOK and weeks×10',
    'V12 / E8',
    'estimate',
  ),
  S35: param({ easy: 100, medium: 80, hard: 60 }, '% reliability by difficulty', 'v0.5', 'design'),
  S36: param(40, 'workers on site at once', 'UX placeholder, group 2026-11-18', 'estimate'),
  S37: param(4, 'workers per click', 'Group decision 2026-11-18', 'design'),
  S38: param(30, '% at n = 3', 'Group decision 2026-11-18', 'estimate'),
  S39: param({ cost: -1_200_000, delay: 10 }, 'NOK and weeks×10 (O1, if taken)', 'v0.5', 'estimate'),
  S40: param({ cost: -800_000, delay: 10 }, 'NOK and weeks×10 (O2, if taken)', 'v0.5', 'estimate'),
  S41: param(5, '% over target cost or week', 'PRD FR-26', 'design'),
  S42: param(2, '% of target cost', 'PRD FR-14', 'design'),
  S43: param(
    { overheadWeeks: 3, delay: 30 },
    'cost under overheadWeeks × S14, and delay under weeks×10',
    'Group decision 2026-11-18',
    'design',
  ),
  S44: param(
    2,
    '% more per m² for each floor up from the 3rd (floor k: S44 × (k − 2))',
    'Currie & Brown 2006; RBA RDP 2020-04; SteelConstruction.info 2025; Picken & Ilozor 2003',
    'estimate',
  ),
} as const;

export type SId = keyof typeof params;

/** What the R22 alternative does to the delay when the risk occurs. */
export type AlternativeDelay = 'halved' | 'zero';

export interface Risk {
  readonly id: 'E2' | 'E3' | 'E4' | 'E5' | 'E9' | 'E10';
  /** The systems it applies to; `all` for every concept. */
  readonly appliesTo: 'all' | readonly System[];
  /** Probability in %. For E2 it is per floor (`pPerFloor`), so `p` is 0. */
  readonly p: number;
  readonly pPerFloor: number;
  readonly part: Part;
  /** weeks×10 */
  readonly delay: number;
  /** NOK */
  readonly cost: number;
  readonly alternative: { readonly delay: AlternativeDelay; readonly cost: number };
  readonly source: string;
  readonly flag: Flag;
}

/** R10, the known risks. E1 (estimate overrun, R18) and E8 (change request, R23) are not in this table. */
export const risks: readonly Risk[] = [
  {
    id: 'E4',
    appliesTo: 'all',
    p: 30,
    pPerFloor: 0,
    part: 'ground',
    delay: 80,
    cost: 1_000_000,
    alternative: { delay: 'halved', cost: 1_000_000 },
    source: 'Addendum §4; Bjørvika dig ~6 months',
    flag: 'estimate',
  },
  {
    id: 'E5',
    appliesTo: 'all',
    p: 40,
    pPerFloor: 0,
    part: 'ground',
    delay: 40,
    cost: 2_000_000,
    alternative: { delay: 'halved', cost: 500_000 },
    source: 'Oslo PBE; +2–6 weeks, +1–5 %',
    flag: 'estimate',
  },
  {
    id: 'E2',
    appliesTo: 'all',
    p: 0,
    pPerFloor: 5,
    part: 'frame',
    delay: 10,
    cost: 200_000,
    alternative: { delay: 'zero', cost: 400_000 },
    source: 'Crane out of service at ~20 m/s [16]',
    flag: 'estimate',
  },
  {
    id: 'E9',
    appliesTo: ['cast'],
    p: 40,
    pPerFloor: 0,
    part: 'frame',
    delay: 20,
    cost: 800_000,
    alternative: { delay: 'halved', cost: 300_000 },
    source: 'No Norwegian figure found',
    flag: 'estimate',
  },
  {
    id: 'E3',
    appliesTo: ['precast', 'steel'],
    p: 25,
    pPerFloor: 0,
    part: 'frame',
    delay: 40,
    cost: 0,
    alternative: { delay: 'halved', cost: 1_200_000 },
    source: 'Finnish port strikes 2024 [17][18]',
    flag: 'estimate',
  },
  {
    id: 'E10',
    appliesTo: ['clt'],
    p: 40,
    pPerFloor: 0,
    part: 'frame',
    delay: 30,
    cost: 500_000,
    alternative: { delay: 'halved', cost: 600_000 },
    source: 'NTNU ZEB lab; Danish damage fund [35][36]',
    flag: 'estimate',
  },
];

/** The four responses to a known risk (R11), in the order R12 breaks ties. */
export type Response = 'accept' | 'reduce' | 'transfer' | 'avoid';
export const RESPONSES: readonly Response[] = ['accept', 'reduce', 'transfer', 'avoid'];

/**
 * R11's response table. These factors are rule constants, not S-values, so they live here beside the
 * R10 table (AD-5). I is the full impact c + S14 × d. Percentages are whole percent.
 */
export const responses = {
  /** Reduce: upfront 20 % of I; if it occurs, ⌊d ÷ 2⌋ weeks and 50 % of c. */
  reduce: param(
    { upfrontOfImpact: 20, costIfOccurs: 50, delayDivisor: 2 },
    '% of I, % of c, ⌊d ÷ divisor⌋',
    'R11 table',
    'design',
  ),
  /** Transfer: upfront 125 % × p × c (a premium with a 25 % margin); d weeks, no cost. Not offered when c = 0. */
  transfer: param({ premium: 125 }, '% of p × c', 'R11 table', 'design'),
  /** Avoid: upfront 50 % of I; the risk cannot occur. */
  avoid: param({ upfrontOfImpact: 50 }, '% of I', 'R11 table', 'design'),
} as const;

/** The two opportunities of R33 and the part each fires at. */
export type OpportunityId = 'O1' | 'O2';

/**
 * Event selection's rule constants (R17–R19, R23, R33). Like `responses` they are rule constants, not
 * S-values, so they live here (AD-5). The opportunities' savings are S39 and S40.
 */
export const eventRules = {
  /** R17: at most two known risks occur through `u < p`. */
  maxExternal: param(2, 'risks', 'R17', 'design'),
  /** R33: with this many events no opportunity occurs; with one fewer it occurs when slot 15 < S38. */
  maxEvents: param(4, 'events', 'R33', 'design'),
  /** R20: heavy overtime (overtime chosen a second time on a part) is this many times S31's hours. */
  heavyOvertimeMultiple: param(2, '× S31', 'R20', 'design'),
  /** R22: an alternative that halves the delay gives ⌊delay ÷ this⌋ weeks. */
  halvedDivisor: param(2, '÷', 'R22', 'design'),
  /** R23: the change request fires at the start of part 5. */
  changeRequestPart: param<Part>('interior', 'part', 'R23', 'design'),
  /** R33: the opportunities in the order `floor(u × 2)` picks them, with the part each fires at. */
  opportunities: param<readonly { readonly id: OpportunityId; readonly part: Part }[]>(
    [
      { id: 'O1', part: 'ground' },
      { id: 'O2', part: 'envelope' },
    ],
    'opportunity and part',
    'R33 table',
    'design',
  ),
} as const;
