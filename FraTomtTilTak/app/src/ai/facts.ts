// The approved facts of a stage 1 step (story 3.5, AD-12): the figures that step's prepared answers
// need, read from the engine (derive, suggest, warn, targets, params) and formatted by content. They
// fill the prepared answers, and stories 3.6 and 3.9 send them to the model and guard its reply with
// them. Pure: the same playthrough and step always give the same facts. No command is issued here.

import { openWarningsPhrase, PLAN_STATUS } from '../content/adviser';
import { SYSTEM_LABEL } from '../content/concept';
import {
  formatInt,
  formatNokAsMnok,
  formatNokAsMnokFine,
  formatWeek,
  formatWeeks,
  formatWeeksTenths,
} from '../content/format';
import { WARNING_FACT_PREFIX } from '../content/prepared';
import { warningText } from '../content/present';
import { durationReasons, monthsOf, projectLine } from '../content/durations';
import { PART_NAME } from '../content/schedule';
import { suggest } from '../engine/adviser/suggest';
import { warn } from '../engine/adviser/warn';
import {
  buildingCost,
  type Concept,
  constructionWeeks,
  estimateWarning,
  PARTS,
  referenceDurations,
  zoningBreaches,
} from '../engine/concept';
import { fixed, params, type System } from '../engine/data/params';
import { derive } from '../engine/derive';
import type { Playthrough, Step } from '../engine/playthrough';
import { reserveSharePercent } from '../engine/risks';
import { bandLimits } from '../engine/targets';
import { NOK_PER_MNOK } from '../engine/units';
import type { Fact } from './contract';

const SYSTEMS = Object.keys(SYSTEM_LABEL) as System[];

const fact = (id: string, label: string, value: string): Fact => ({ id, label, value });

const percent = (x: number) => `${formatInt(x)} %`;
const metres = (x: number) => `${formatInt(x)} m`;

/** The most floors the height limit allows (R4): the last count before a height breach. */
function maxFloors(concept: Concept): number {
  let floors = 1;
  while (!zoningBreaches({ ...concept, floors: floors + 1 }).some(b => b.limit === 'height')) floors += 1;
  return floors;
}

/** The estimates that give no warning for a reference (R9, S25): the lowest and the highest. */
function quietRange(reference: number): { low: number; high: number } {
  let low = reference;
  while (low > 0 && !estimateWarning(low - 1, reference)) low -= 1;
  let high = reference;
  while (!estimateWarning(high + 1, reference)) high += 1;
  return { low, high };
}

/** The targets in the meeting's format, and the week target as a week. */
function targetFacts(state: Playthrough): Fact[] {
  const { targets } = derive(state);
  return [
    fact('targetCost', 'Målet for budsjett', formatNokAsMnok(targets.cost)),
    fact('targetWeek', 'Målet for ferdigstillelse', formatWeek(targets.week)),
  ];
}

const bandShare = () => fact('bandShare', 'Litt over: opptil så mye over målet', percent(params.S41.value));

function oppdrag(state: Playthrough): Fact[] {
  return [
    fact('workplaces', 'Arbeidsplasser', formatInt(fixed.workplaces.value)),
    ...targetFacts(state),
    bandShare(),
    fact('mnok', 'Kroner i én MNOK', `${formatNokAsMnok(NOK_PER_MNOK)} = ${formatInt(NOK_PER_MNOK)} kr`),
  ];
}

function konsept(state: Playthrough): Fact[] {
  const { concept } = state.draft;
  const most = maxFloors(concept);
  return [
    fact('floors', 'Etasjer i konseptet', formatInt(concept.floors)),
    fact('maxHeight', 'Høydegrense', metres(params.S9.value)),
    fact('floorHeight', 'Høyde per etasje', metres(params.S4.value)),
    fact('maxFloors', 'Flest etasjer innenfor høydegrensen', formatInt(most)),
    fact('overHeight', 'Høyde med én etasje til', metres((most + 1) * params.S4.value)),
    fact('maxPlot', 'Største tomteareal', `${formatInt(params.S10.value)} m²`),
    ...SYSTEMS.flatMap(system => {
      const c = { floors: concept.floors, system };
      return [
        fact(`cost.${system}`, `Byggekostnad, ${SYSTEM_LABEL[system]}`, formatNokAsMnok(buildingCost(c).total)),
        fact(`frame.${system}`, `Råbygg, ${SYSTEM_LABEL[system]}`, formatWeeks(referenceDurations(c).frame)),
      ];
    }),
  ];
}

function tidsplan(state: Playthrough): Fact[] {
  const { concept } = state.draft;
  const reference = referenceDurations(concept);
  const quiet = quietRange(reference.interior);
  return [
    fact('floors', 'Etasjer i konseptet', formatInt(concept.floors)),
    fact('system', 'Bæresystem', SYSTEM_LABEL[concept.system]),
    ...PARTS.map(part =>
      fact(`reference.${part}`, `Referansevarighet, ${PART_NAME[part]}`, formatWeeks(reference[part])),
    ),
    // Story 3.10: why each duration is what it is, and two listed projects to compare the total with.
    ...Object.entries(durationReasons(concept.floors, concept.system, reference)).map(([id, text]) =>
      fact(`reason.${id}`, 'Begrunnelse for referansevarigheten', text),
    ),
    fact('referenceConstruction', 'Byggetid etter referansen', formatWeeks(constructionWeeks(reference))),
    fact(
      'referenceMonths',
      'Byggetid etter referansen i måneder',
      `rundt ${monthsOf(constructionWeeks(reference))} måneder`,
    ),
    fact('project.statensHus', 'Referanseprosjekt', projectLine('statens-hus-nordfjordeid')),
    fact('project.youngsGate', 'Referanseprosjekt, sentral tomt i Oslo', projectLine('youngs-gate-2-4')),
    fact('deviation', 'Avvik fra referansen før varsel', percent(params.S25.value)),
    fact('interiorLow', 'Korteste anslag uten varsel, teknikk og innredning', formatWeeks(quiet.low)),
    fact('interiorHigh', 'Lengste anslag uten varsel, teknikk og innredning', formatWeeks(quiet.high)),
    fact(
      'overheadPerWeek',
      'Rigg og drift per byggeuke',
      formatNokAsMnokFine(derive(state).concept.siteOverheadPerWeek),
    ),
    ...targetFacts(state).filter(f => f.id === 'targetWeek'),
  ];
}

function risiko(state: Playthrough): Fact[] {
  const { concept } = state.draft;
  const d = derive(state);
  const reserve = suggest(state, 'risiko').find(r => r.subject === 'reserve');
  if (!reserve) throw new Error('No suggested reserve');
  return [
    fact('overheadPerWeek', 'Rigg og drift per byggeuke', formatNokAsMnokFine(d.concept.siteOverheadPerWeek)),
    fact('expectedTotal', 'Forventet kostnad med valgte tiltak', formatNokAsMnokFine(d.exposure.expectedTotal)),
    fact('expectedDelay', 'Forventet forsinkelse med valgte tiltak', formatWeeksTenths(d.exposure.expectedDelayTenths)),
    fact('reserveWeeks', 'Foreslått reserve i tid', formatWeeks(Number(reserve.values.weeks))),
    fact('reserveCost', 'Foreslått reserve i penger', formatNokAsMnokFine(Number(reserve.values.cost))),
    fact('reserveShare', 'Andel av byggetiden i reserve', percent(reserveSharePercent())),
    fact(
      'referenceConstruction',
      'Byggetid etter referansen',
      formatWeeks(constructionWeeks(referenceDurations(concept))),
    ),
  ];
}

function leggFrem(state: Playthrough): Fact[] {
  const { targets } = derive(state);
  const limits = bandLimits(targets);
  const open = warn(state);
  return [
    ...targetFacts(state),
    bandShare(),
    fact('costLimit', 'Grensen for Litt over, budsjett', formatNokAsMnokFine(limits.cost)),
    fact('weekLimit', 'Grensen for Litt over, ferdigstillelse', formatWeek(limits.week)),
    fact('openWarnings', 'Åpne varsler', openWarningsPhrase(open.length)),
    ...open.map((r, i) => fact(`${WARNING_FACT_PREFIX}${i}`, 'Åpent varsel', warningText(r))),
    fact('planStatus', 'Planens status', state.approved ? PLAN_STATUS.approved : PLAN_STATUS.open),
  ];
}

/** The approved facts for a stage 1 step's prepared answers. */
export function factsFor(state: Playthrough, step: Step): Fact[] {
  switch (step) {
    case 'oppdrag':
      return oppdrag(state);
    case 'konsept':
      return konsept(state);
    case 'tidsplan':
      return tidsplan(state);
    case 'risiko':
      return risiko(state);
    case 'leggFrem':
      return leggFrem(state);
    default: {
      const unreachable: never = step;
      throw new Error(`Unknown step: ${unreachable}`);
    }
  }
}
