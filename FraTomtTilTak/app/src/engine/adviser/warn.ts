// The adviser's warnings in stage 1 (R4, R9 – the FR-15 schedule warning, FR-13, FR-36): every open warning on the draft
// plan, as records with ids, whole numbers and flags only, no text (AD-10). The UI words them
// (story 3.3). The schedule warning carries the id of the source its reference rests on (B1). Pure: the
// same playthrough always gives the same, deeply frozen records. Unfilled fields (null) never warn.

import { type Concept, type Durations, estimateWarning, PARTS, referenceDurations, totalWeeks } from '../concept';
import { scheduleSource } from '../data/references';
import { derive } from '../derive';
import type { Playthrough } from '../playthrough';
import { type Choices, knownRisks, responseOutcomes } from '../risks';
import { type AdviserRecord, deepFreeze } from './record';

/** One warning record: the rule behind it, what it is about (an engine id) and its values. */
export type Warning = AdviserRecord<'warning', 'R4' | 'R9' | 'FR-36' | 'FR-13'>;

/**
 * A warning's key, `ruleId:subject` (e.g. `R9:frame`, `FR-36:reserve`, `R4:height`): it names one open
 * warning across renders, in the decision log and in the UI's diff of opened warnings (story 3.3 part 2).
 */
export type WarningKey = `${Warning['ruleId']}:${string}`;

export const warningKey = (r: Warning): WarningKey => `${r.ruleId}:${r.subject}`;

/**
 * R9 (S25): one warning per main part whose filled estimate is too far from its reference, in R6 order,
 * with the id of the reference's source (B1: a listed project or a generic source in references.ts).
 */
function R9(concept: Concept, estimates: Playthrough['draft']['estimates']): Warning[] {
  const reference = referenceDurations(concept);
  return PARTS.flatMap((part): Warning[] => {
    const estimate = estimates[part];
    if (estimate === null || !estimateWarning(estimate, reference[part])) return [];
    const source = scheduleSource(part, concept.system);
    return [{ kind: 'warning', ruleId: 'R9', subject: part, values: { estimate, reference: reference[part], source } }];
  });
}

/**
 * F1 (manual test round 1): the schedule as a whole, when it is too far below the references. The sum
 * of the six estimates (R6) against the sum of the reference durations (R6 on R5), by the same R9 test
 * (S25). Null until every estimate is filled, and when the sum is within S25 % or above the references.
 * A headline, not a warning record: if every part is within S25 % of its reference, so is the sum, so
 * it only shows with at least one open R9 warning, and those are already logged (FR-15).
 */
export function unrealisticSchedule(state: Playthrough): Readonly<{ estimate: number; reference: number }> | null {
  const { concept, estimates } = state.draft;
  if (PARTS.some(part => estimates[part] === null)) return null;
  const estimate = totalWeeks(estimates as Durations);
  const reference = totalWeeks(referenceDurations(concept));
  if (estimate >= reference || !estimateWarning(estimate, reference)) return null;
  return deepFreeze({ estimate, reference });
}

/** FR-36: a filled reserve with zero weeks or zero cost. */
function FR36reserve(reserve: Playthrough['draft']['reserve']): Warning[] {
  const { weeks, cost } = reserve;
  if (weeks === null || cost === null || (weeks !== 0 && cost !== 0)) return [];
  return [{ kind: 'warning', ruleId: 'FR-36', subject: 'reserve', values: { weeks, cost } }];
}

/**
 * FR-36: a chosen reduce or transfer whose upfront cost is above the risk's expected cost p × I (the
 * accept outcome's expected total), compared exactly; one per known risk in R10 order.
 */
function FR36responses(concept: Concept, choices: Choices): Warning[] {
  return knownRisks(concept).flatMap((conceptRisk): Warning[] => {
    const response = choices[conceptRisk.risk.id];
    if (response !== 'reduce' && response !== 'transfer') return [];
    const outcomes = responseOutcomes(conceptRisk);
    const chosen = outcomes.find(o => o.response === response);
    const accept = outcomes.find(o => o.response === 'accept');
    if (!chosen || !accept) throw new Error(`Missing outcomes for ${conceptRisk.risk.id}`);
    if (chosen.upfrontExact <= accept.expectedExact) return [];
    return [
      {
        kind: 'warning',
        ruleId: 'FR-36',
        subject: conceptRisk.risk.id,
        values: { response, upfront: chosen.upfront, expectedCost: accept.expected },
      },
    ];
  });
}

/**
 * Every open warning on the playthrough's draft plan, in this order: R4 zoning breaches, R9 estimates,
 * the FR-36 reserve, FR-36 responses, and FR-13 missed targets (only once the plan is complete).
 */
export function warn(state: Playthrough): readonly Warning[] {
  const { concept, estimates, choices, reserve } = state.draft;
  const derived = derive(state);
  const records: Warning[] = [
    ...derived.breaches.map(
      (b): Warning => ({ kind: 'warning', ruleId: 'R4', subject: b.limit, values: { value: b.value, max: b.max } }),
    ),
    ...R9(concept, estimates),
    ...FR36reserve(reserve),
    ...FR36responses(concept, choices),
  ];
  const { plan, bands, targets } = derived;
  if (plan && bands) {
    if (derived.warnings.includes('costTarget'))
      records.push({
        kind: 'warning',
        ruleId: 'FR-13',
        subject: 'cost',
        values: { plan: plan.cost, target: targets.cost, band: bands.cost },
      });
    if (derived.warnings.includes('weekTarget'))
      records.push({
        kind: 'warning',
        ruleId: 'FR-13',
        subject: 'week',
        values: { plan: plan.week, target: targets.week, band: bands.week },
      });
  }
  return deepFreeze(records);
}
