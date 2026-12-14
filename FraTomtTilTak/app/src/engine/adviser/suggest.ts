// The adviser's suggestions in stage 1 (R12, R30, FR-9, FR-14): one Forslag per step, as records
// with ids and integers only, no text (AD-10). The UI words them (story 3.3). Pure: the same
// playthrough and step always give the same, deeply frozen records. No command is issued here.

import { type Concept, PARTS, referenceDurations, zoningBreaches } from '../concept';
import type { System } from '../data/params';
import { STEP_ORDER, type Playthrough, type Step } from '../playthrough';
import { knownRisks, suggestedReserve, suggestedResponses } from '../risks';
import { type Band, type Plan, suggestedPlan, type Targets, targets, weekBand } from '../targets';
import { closeness } from './closeness';
import { type AdviserRecord, deepFreeze, type RecordValue } from './record';

/** A value in a suggestion record (the shared record value). */
export type SuggestionValue = RecordValue;

/** One suggestion record: the rule behind it, what it is about (an engine id) and its values. */
export type Suggestion = AdviserRecord<'suggestion', 'R12' | 'R30'>;

/** R10's system order, the last tie-break when ranking systems. */
const SYSTEM_ORDER: readonly System[] = ['cast', 'precast', 'steel', 'clt'];
/** R29's bands, best first. */
const BAND_ORDER: readonly Band[] = ['on', 'slightly', 'clearly'];

/**
 * The floors the concept suggestion is made at: the student's floors, or the highest allowed count
 * below them when they break a zoning limit (R4: 8 floors is never suggested, so 7 is used).
 */
function allowedFloors(concept: Concept): number {
  let floors = concept.floors;
  while (floors > 1 && zoningBreaches({ ...concept, floors }).length > 0) floors -= 1;
  return floors;
}

/** Best week band first, then lowest plan cost, then lower plan week, then R10's system order. */
function byConceptRank(target: Targets) {
  return (a: Plan, b: Plan) =>
    BAND_ORDER.indexOf(weekBand(a.week, target)) - BAND_ORDER.indexOf(weekBand(b.week, target)) ||
    a.cost - b.cost ||
    a.week - b.week ||
    SYSTEM_ORDER.indexOf(a.concept.system) - SYSTEM_ORDER.indexOf(b.concept.system);
}

/**
 * Konsept (R12 plans, R30 closeness). Option A (Hedda, 2026-12-01), confirmed with S42 = 2 % by
 * Oskar on 2026-12-08 (retro actions A8 and B2): at the student's floors, the four systems are ranked
 * by their suggested plan; the first is suggested and R30 compares it with the second.
 */
function konsept(concept: Concept): Suggestion[] {
  const target = targets();
  const floors = allowedFloors(concept);
  const [best, runnerUp] = SYSTEM_ORDER.map(system => suggestedPlan({ floors, system })).sort(byConceptRank(target));
  const { close, difference } = closeness(best, runnerUp, target);
  return [
    {
      kind: 'suggestion',
      ruleId: 'R30',
      subject: 'concept',
      values: {
        system: best.concept.system,
        runnerUp: runnerUp.concept.system,
        floors,
        requestedFloors: concept.floors,
        difference,
        close,
      },
    },
  ];
}

/**
 * Tidsplan (R12, FR-9): the R6 reference duration of each main part, in R6 order. The frame also carries
 * the floors and the system, so its reason can say floors × weeks per floor (story 3.10).
 */
function tidsplan(concept: Concept): Suggestion[] {
  const durations = referenceDurations(concept);
  return PARTS.map(
    (part): Suggestion => ({
      kind: 'suggestion',
      ruleId: 'R12',
      subject: part,
      values:
        part === 'frame'
          ? { weeks: durations[part], floors: concept.floors, system: concept.system }
          : { weeks: durations[part] },
    }),
  );
}

/** Risiko og reserve (R12): the suggested response to each known risk in R10 order, then the reserve. */
function risiko(concept: Concept): Suggestion[] {
  const choices = suggestedResponses(concept);
  const reserve = suggestedReserve(concept, choices);
  return [
    ...knownRisks(concept).map(({ risk }): Suggestion => {
      const response = choices[risk.id];
      if (response === undefined) throw new Error(`No suggested response for ${risk.id}`);
      return { kind: 'suggestion', ruleId: 'R12', subject: risk.id, values: { response } };
    }),
    { kind: 'suggestion', ruleId: 'R12', subject: 'reserve', values: { weeks: reserve.weeks, cost: reserve.cost } },
  ];
}

/**
 * The suggestions for a stage 1 step, from the playthrough's draft concept. Oppdrag and Legg frem
 * have none here (the greeting and the Vurdering are story 3.3). An unknown step throws.
 */
export function suggest(state: Playthrough, step: Step): readonly Suggestion[] {
  if (!STEP_ORDER.includes(step)) throw new Error(`Unknown step: ${step}`);
  const { concept } = state.draft;
  switch (step) {
    case 'konsept':
      return deepFreeze(konsept(concept));
    case 'tidsplan':
      return deepFreeze(tidsplan(concept));
    case 'risiko':
      return deepFreeze(risiko(concept));
    case 'oppdrag':
    case 'leggFrem':
      return deepFreeze([]);
    default: {
      const unreachable: never = step;
      throw new Error(`Unknown step: ${unreachable}`);
    }
  }
}
