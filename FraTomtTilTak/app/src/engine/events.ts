// Event selection for stage 2 (simulation rules R16–R19, R33, FR-19, FR-21, FR-35). Pure and fixed at
// approval (AD-6): the result depends only on the plan and the draw table, so no decision in stage 2 can
// change which events occur. It names the events and where they fire; their options, costs and idle
// weeks are the replay's (stories 4.2–4.4).

import { deepFreeze } from './adviser/record';
import { type Concept, type Durations, PARTS, referenceDurations } from './concept';
import { eventRules, type OpportunityId, type Part, params, type Risk } from './data/params';
import { DRAW_COUNT, type Draws, slots } from './draws';
import { knownRisks } from './risks';
import type { Plan } from './targets';
import { roundDiv } from './units';

/** One event of a playthrough and the main part it fires at the start of (R19). */
export type GameEvent =
  /** R18: the estimate overrun; `size` is the gap in whole weeks. */
  | { readonly id: 'E1'; readonly part: Part; readonly size: number }
  /** R17: a known risk; R23: the change request; R33: an opportunity. */
  | { readonly id: Risk['id'] | 'E8' | OpportunityId; readonly part: Part };

export interface Selection {
  /** R16: the actual duration of every main part, in whole weeks. */
  readonly actual: Durations;
  /** R19: the events in firing order. */
  readonly events: readonly GameEvent[];
}

/** What event selection reads from the approved plan: `durations` are the student's estimates. */
export type EventPlan = Pick<Plan, 'concept' | 'durations' | 'choices'>;

/** The draw table must be R15's: DRAW_COUNT numbers in [0, 1). Anything else is a programmer error. */
function checkDraws(draws: Draws): void {
  if (draws.length !== DRAW_COUNT) throw new RangeError(`Expected ${DRAW_COUNT} draws, got ${draws.length}`);
  for (const u of draws) {
    if (!Number.isFinite(u) || u < 0 || u >= 1) throw new RangeError(`A draw must be in [0, 1), got ${u}`);
  }
}

/**
 * R16: the permit takes its reference weeks (12, statutory). Parts 2 to 6 take
 * round(reference × (100 + deviation) ÷ 100), with the deviation picked from S24 by each part's slot.
 * Estimates play no part.
 */
export function actualDurations(concept: Concept, draws: Draws): Durations {
  checkDraws(draws);
  const reference = referenceDurations(concept);
  const list: readonly number[] = params.S24.value;
  const deviation = slots(draws, 'deviation');
  const actual: Record<Part, number> = { ...reference };
  PARTS.slice(1).forEach((part, i) => {
    const percent = list[Math.floor(deviation[i] * list.length)];
    actual[part] = roundDiv(reference[part] * (100 + percent), 100);
  });
  return Object.freeze(actual);
}

/** A known risk the student did not avoid, with its draw and its place in R10's table. */
interface Candidate {
  readonly risk: Risk;
  /** Probability in whole percent. */
  readonly p: number;
  readonly u: number;
  readonly order: number;
}

const byU = (a: Candidate, b: Candidate) => a.u - b.u || a.order - b.order;
/** R17, R18: the lowest u ÷ p first. Only the order matters; a tie falls back to R10 order. */
const byRatio = (a: Candidate, b: Candidate) => a.u / a.p - b.u / b.p || a.order - b.order;

/** R18: the part (2 to 6) with the largest positive gap, the earlier part on a tie, or null. */
function overrun(actual: Durations, estimates: Durations): { part: Part; size: number } | null {
  let worst: { part: Part; size: number } | null = null;
  for (const part of PARTS.slice(1)) {
    const size = actual[part] - estimates[part];
    if (size > 0 && (!worst || size > worst.size)) worst = { part, size };
  }
  return worst;
}

/**
 * R16–R19 and R33: the actual durations and the events of a playthrough, in firing order. Within one part:
 * the overrun, then risks in R10 table order (revision 9), then the change request, then the opportunity.
 */
export function selectEvents(plan: EventPlan, draws: Draws): Selection {
  const actual = actualDurations(plan.concept, draws);
  const riskDraws = slots(draws, 'risk');

  // R17: an avoided risk never occurs, but keeps its slot. A risk with p = 0 cannot occur.
  const eligible: Candidate[] = knownRisks(plan.concept)
    .map(({ risk, p }, order) => ({ risk, p, u: riskDraws[order], order }))
    .filter(c => plan.choices[c.risk.id] !== 'avoid' && c.p > 0);
  const occurring = eligible
    .filter(c => c.u < c.p / 100)
    .sort(byU)
    .slice(0, eventRules.maxExternal.value);
  const next = () => eligible.filter(c => !occurring.includes(c)).sort(byRatio)[0];
  if (occurring.length === 0 && eligible.length > 0) occurring.push(next());

  // R18: the overrun, or one more eligible risk in its place.
  const e1 = overrun(actual, plan.durations);
  if (!e1) {
    const extra = next();
    if (extra) occurring.push(extra);
  }

  // R33: n counts the overrun, the risks and the change request.
  const n = (e1 ? 1 : 0) + occurring.length + 1;
  const [whether, which] = slots(draws, 'opportunity');
  const choices = eventRules.opportunities.value;
  const max = eventRules.maxEvents.value;
  const opportunity =
    n < max - 1 || (n === max - 1 && whether < params.S38.value / 100)
      ? choices[Math.floor(which * choices.length)]
      : null;

  // R19: by part, and within a part in the fixed order.
  const events: GameEvent[] = [];
  for (const part of PARTS) {
    if (e1?.part === part) events.push({ id: 'E1', part, size: e1.size });
    for (const c of [...occurring].sort((a, b) => a.order - b.order)) {
      if (c.risk.part === part) events.push({ id: c.risk.id, part });
    }
    if (eventRules.changeRequestPart.value === part) events.push({ id: 'E8', part });
    if (opportunity?.part === part) events.push({ id: opportunity.id, part });
  }
  return deepFreeze({ actual, events });
}
