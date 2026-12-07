// Known risks and responses in stage 1 (simulation rules R10–R12, FR-10–FR-12). Pure, integer units
// (AD-3). Expected values are kept exact, in NOK × 10,000 (p is a percent and the response factors
// are percents), compared exactly, and rounded once to 1,000 NOK only when shown.

import { type Concept, checkConcept, constructionWeeks, referenceDurations } from './concept';
import { params, RESPONSES, type Response, type Risk, responses, risks } from './data/params';
import { floorDiv, NOK_STEP, roundDiv, TENTHS_PER_WEEK } from './units';

/** NOK × 10,000: room for a percent of a percent, so nothing rounds before a comparison. */
const SCALE = 100 * 100;
/** An exact amount (NOK × 10,000) rounded once to 1,000 NOK, as shown. */
const shown = (exact: number) => roundDiv(exact, SCALE * NOK_STEP) * NOK_STEP;

/** A known risk of one concept, with its probability for that concept. */
export interface ConceptRisk {
  readonly risk: Risk;
  /** Probability in whole percent, 0–100 (E2: its S-value per floor × floors). */
  readonly p: number;
}

/** R10: the four known risks of a concept, in R10's table order: E4, E5, E2 and the system's risk. */
export function knownRisks(concept: Concept): ConceptRisk[] {
  checkConcept(concept);
  return risks
    .filter(r => r.appliesTo === 'all' || r.appliesTo.includes(concept.system))
    .map(risk => {
      const p = risk.p + risk.pPerFloor * concept.floors;
      if (p < 0 || p > 100) throw new Error(`The probability of ${risk.id} is out of range: ${p} %`);
      return { risk, p };
    });
}

/** Delay of a risk in whole weeks. The table stores tenths, and R10's delays are whole weeks. */
function delayWeeks(risk: Risk): number {
  if (risk.delay % TENTHS_PER_WEEK !== 0) throw new Error(`The delay of ${risk.id} is not whole weeks`);
  return risk.delay / TENTHS_PER_WEEK;
}

/** R11: the full impact I = c + S14 × d, in NOK. */
export function fullImpact(risk: Risk): number {
  return risk.cost + params.S14.value * delayWeeks(risk);
}

/** One response to one risk: what it costs up front and what happens if the risk occurs. */
export interface ResponseOutcome {
  readonly response: Response;
  readonly offered: boolean;
  /** Upfront cost: exact (NOK × 10,000) and shown (NOK, rounded to 1,000). */
  readonly upfrontExact: number;
  readonly upfront: number;
  /** If the risk occurs: false for avoid. Delay in whole weeks; cost shown in NOK. */
  readonly occurs: boolean;
  readonly delay: number;
  readonly cost: number;
  /** Expected total = upfront + p × (cost + S14 × delay): exact (NOK × 10,000) and shown. */
  readonly expectedExact: number;
  readonly expected: number;
  /** Expected delay p × delay in percent-weeks (exact: 420 is 4.2 weeks). */
  readonly expectedDelay: number;
  /** Expected cost excl. site overhead p × cost, exact (NOK × 10,000). */
  readonly expectedCostExact: number;
}

/** R11: the four responses to one risk of a concept, in the order accept, reduce, transfer, avoid. */
export function responseOutcomes({ risk, p }: ConceptRisk): ResponseOutcome[] {
  const d = delayWeeks(risk);
  const c = risk.cost;
  const impact = fullImpact(risk);
  const { reduce, transfer, avoid } = responses;
  /** cost100 is the cost if it occurs in NOK × 100, so reduce's half cost stays exact. */
  const outcome = (response: Response, upfrontExact: number, occurs: boolean, delay: number, cost100: number) => {
    const ifOccurs100 = occurs ? cost100 + params.S14.value * delay * 100 : 0;
    return {
      response,
      offered: response !== 'transfer' || c > 0,
      upfrontExact,
      upfront: shown(upfrontExact),
      occurs,
      delay: occurs ? delay : 0,
      cost: occurs ? roundDiv(cost100, 100) : 0,
      expectedExact: upfrontExact + p * ifOccurs100,
      expected: shown(upfrontExact + p * ifOccurs100),
      expectedDelay: occurs ? p * delay : 0,
      expectedCostExact: occurs ? p * cost100 : 0,
    };
  };
  return [
    outcome('accept', 0, true, d, c * 100),
    outcome(
      'reduce',
      reduce.value.upfrontOfImpact * impact * 100,
      true,
      floorDiv(d, reduce.value.delayDivisor),
      c * reduce.value.costIfOccurs,
    ),
    outcome('transfer', transfer.value.premium * p * c, true, d, 0),
    outcome('avoid', avoid.value.upfrontOfImpact * impact * 100, false, 0, 0),
  ];
}

/** R12's order: lowest expected total, then lowest expected delay, then accept, reduce, transfer, avoid. */
export function byR12(a: ResponseOutcome, b: ResponseOutcome): number {
  return (
    a.expectedExact - b.expectedExact ||
    a.expectedDelay - b.expectedDelay ||
    RESPONSES.indexOf(a.response) - RESPONSES.indexOf(b.response)
  );
}

/** R12: the suggested response, the first offered one in R12's order. */
export function suggestedResponse(conceptRisk: ConceptRisk): Response {
  return [...responseOutcomes(conceptRisk).filter(o => o.offered)].sort(byR12)[0].response;
}

/** The chosen response for each risk id of a concept. */
export type Choices = Readonly<Partial<Record<Risk['id'], Response>>>;

/** R12: the suggested response for every known risk of a concept. */
export function suggestedResponses(concept: Concept): Choices {
  return Object.fromEntries(knownRisks(concept).map(cr => [cr.risk.id, suggestedResponse(cr)]));
}

/** R11: risk exposure of a concept under the chosen responses (FR-11). */
export interface Exposure {
  /** Σ upfront cost of the chosen responses, NOK rounded once to 1,000 (it goes into the plan cost, R8). */
  readonly upfront: number;
  /** Expected delay in percent-weeks (exact: 420 is 4.2 weeks), and in tenths of a week as shown. */
  readonly expectedDelay: number;
  readonly expectedDelayTenths: number;
  /** Expected cost excl. site overhead, NOK rounded to 1,000, and exact (NOK × 10,000) for R12. */
  readonly expectedCost: number;
  readonly expectedCostExact: number;
  /** Expected cost incl. site overhead, NOK rounded to 1,000. */
  readonly expectedTotal: number;
}

/**
 * R11: exposure of a concept with the given responses. A known risk without a choice is accepted;
 * a choice for a risk the concept does not have, or a response that is not offered, throws.
 */
export function exposure(concept: Concept, choices: Choices): Exposure {
  const known = knownRisks(concept);
  for (const id of Object.keys(choices)) {
    if (!known.some(cr => cr.risk.id === id)) throw new Error(`${id} is not a known risk of this concept`);
  }
  let upfront = 0;
  let expectedDelay = 0;
  let expectedCostExact = 0;
  let expectedTotalExact = 0;
  for (const cr of known) {
    const chosen = choices[cr.risk.id] ?? 'accept';
    const o = responseOutcomes(cr).find(x => x.response === chosen);
    if (!o?.offered) throw new Error(`${chosen} is not offered for ${cr.risk.id}`);
    upfront += o.upfrontExact;
    expectedDelay += o.expectedDelay;
    expectedCostExact += o.expectedCostExact;
    expectedTotalExact += o.expectedExact - o.upfrontExact;
  }
  return {
    upfront: shown(upfront),
    expectedDelay,
    expectedDelayTenths: roundDiv(expectedDelay * TENTHS_PER_WEEK, 100),
    expectedCost: shown(expectedCostExact),
    expectedCostExact,
    expectedTotal: shown(expectedTotalExact),
  };
}

/** The suggested reserve (R12): whole weeks and NOK rounded to 1,000. */
export interface Reserve {
  readonly weeks: number;
  readonly cost: number;
}

/** R12: the share of the reference construction weeks held as reserve, the mean of S24, in percent. */
export function reserveSharePercent(): number {
  const list: readonly number[] = params.S24.value;
  if (list.length === 0) throw new Error('S24 has no deviations');
  return list.reduce((total, x) => total + x, 0) / list.length;
}

/**
 * R12: suggested reserve. weeks = round(mean of S24 × reference construction weeks + expected delay),
 * with the mean taken exactly (Σ S24 ÷ its length) so the formula rounds once; cost = S14 × weeks +
 * expected cost excl. site overhead.
 */
export function suggestedReserve(concept: Concept, choices: Choices): Reserve {
  const e = exposure(concept, choices);
  const reference = constructionWeeks(referenceDurations(concept));
  const list: readonly number[] = params.S24.value;
  if (list.length === 0) throw new Error('S24 has no deviations');
  const sum = list.reduce((total, x) => total + x, 0);
  const weeks = roundDiv(sum * reference + e.expectedDelay * list.length, 100 * list.length);
  const cost = shown(params.S14.value * weeks * SCALE + e.expectedCostExact);
  return { weeks, cost };
}
