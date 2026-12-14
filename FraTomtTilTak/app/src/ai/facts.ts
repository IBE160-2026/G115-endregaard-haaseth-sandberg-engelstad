// The approved facts of each step (story 3.5, AD-12), stage 1's steps, stage 2's run and stage 3's debrief: the figures
// that step's prepared answers need, read from the engine (derive, suggest, warn, targets, params) and
// formatted by content. They fill the prepared answers and the chips. Story 3.14: the model gets the whole plan instead
// (`contextFactsFor`), and its reply is guarded with exactly those facts. Pure: the same playthrough and
// step always give the same facts. No command is issued here.

import { openWarningsPhrase, PLAN_STATUS } from '../content/adviser';
import { SYSTEM_LABEL } from '../content/concept';
import { BRIDGE_LABEL, bridgeValue, decisionName, impactWording, shownCauseNok } from '../content/debrief';
import { BAND_NAME } from '../content/frame';
import {
  formatInt,
  formatNokAsMnok,
  formatNokAsMnokFine,
  formatWeek,
  formatWeeks,
  formatWeeksTenths,
} from '../content/format';
import { ADVICE_FACT_PREFIX, type AdviserTopic, EVENT_FACT, WARNING_FACT_PREFIX } from '../content/prepared';
import { CARD, consequenceText, EVENT_DETAIL, eventText, OPTION_NAME } from '../content/events';
import { warningText } from '../content/present';
import { durationReasons, monthsOf, projectLine } from '../content/durations';
import { RESPONSE_NAME, RISK_NAME } from '../content/risk';
import { PART_NAME } from '../content/schedule';
import { suggest } from '../engine/adviser/suggest';
import { warn } from '../engine/adviser/warn';
import {
  buildingCost,
  type Concept,
  constructionWeeks,
  estimateWarning,
  PARTS,
  plotCost,
  referenceDurations,
  siteOverhead,
  zoningBreaches,
} from '../engine/concept';
import { fixed, params, type System } from '../engine/data/params';
import type { DebriefView } from '../engine/debrief/types';
import { derive, deriveCard, deriveDebrief, deriveRun } from '../engine/derive';
import type { OptionId } from '../engine/options';
import { type Playthrough, STEP_ORDER } from '../engine/playthrough';
import {
  type ConceptRisk,
  knownRisks,
  reserveSharePercent,
  responseOutcomes,
  suggestedResponse,
} from '../engine/risks';
import { bandLimits } from '../engine/targets';
import { NOK_PER_MNOK } from '../engine/units';
import type { Fact } from './contract';
import { termFacts } from './termFacts';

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

/**
 * The targets from Oppdrag, on every step (story 3.12): the adviser ties its answers to them, and a
 * prepared answer is rendered from its own step's facts and these. The cost target also in kroner.
 */
function targetFacts(state: Playthrough): Fact[] {
  const { targets } = derive(state);
  return [
    fact('targetCost', 'Målet for budsjett', formatNokAsMnok(targets.cost)),
    fact('targetCostKr', 'Målet for budsjett i kroner', `${formatInt(targets.cost)} kr`),
    fact('targetWeek', 'Målet for ferdigstillelse', formatWeek(targets.week)),
    fact('bandShare', 'Litt over: opptil så mye over målet', percent(params.S41.value)),
  ];
}

function oppdrag(): Fact[] {
  return [
    fact('workplaces', 'Arbeidsplasser', formatInt(fixed.workplaces.value)),
    fact('mnok', 'Kroner i én MNOK', `${formatNokAsMnok(NOK_PER_MNOK)} = ${formatInt(NOK_PER_MNOK)} kr`),
  ];
}

/** Joins names as Norwegian prose: "a, b og c". */
const names = (items: readonly string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} og ${items.at(-1)}`;

/**
 * R3 follow-up F13: the systems with the lowest figure as it is shown, so two systems that show the same cost or
 * the same weeks are both named.
 */
export function namesOfLowest(
  rows: readonly { readonly name: string; readonly value: number }[],
  shown: (x: number) => string,
): string {
  const least = shown(Math.min(...rows.map(r => r.value)));
  return names(rows.filter(r => shown(r.value) === least).map(r => r.name));
}

const lowest = (concept: Concept, figure: (c: Concept) => number, shown: (x: number) => string) =>
  namesOfLowest(
    SYSTEMS.map(system => ({ name: SYSTEM_LABEL[system], value: figure({ floors: concept.floors, system }) })),
    shown,
  );

function konsept(state: Playthrough): Fact[] {
  const { concept } = state.draft;
  const most = maxFloors(concept);
  return [
    fact('floors', 'Etasjer i konseptet', formatInt(concept.floors)),
    fact('maxHeight', 'Høydegrense', metres(params.S9.value)),
    fact('floorHeight', 'Høyde per etasje', metres(params.S4.value)),
    fact('maxFloors', 'Flest etasjer innenfor høydegrensen', formatInt(most)),
    fact('overHeight', 'Høyde med én etasje over høydegrensen', metres((most + 1) * params.S4.value)),
    fact('maxPlot', 'Største tomteareal', `${formatInt(params.S10.value)} m²`),
    ...SYSTEMS.flatMap(system => {
      const c = { floors: concept.floors, system };
      return [
        fact(`cost.${system}`, `Byggekostnad, ${SYSTEM_LABEL[system]}`, formatNokAsMnok(buildingCost(c).total)),
        fact(`frame.${system}`, `Råbygg, ${SYSTEM_LABEL[system]}`, formatWeeks(referenceDurations(c).frame)),
      ];
    }),
    fact(
      'cheapest',
      'Bæresystemet med lavest byggekostnad',
      lowest(concept, c => buildingCost(c).total, formatNokAsMnok),
    ),
    fact(
      'fastest',
      'Bæresystemet med kortest råbygg',
      lowest(concept, c => referenceDurations(c).frame, formatWeeks),
    ),
    ...floorCalculation(concept, most),
  ];
}

/**
 * Story 2.13: what one more floor does to the base cost (R2–R8, S44), for the student's system. Below the
 * height limit it compares the student's floors with one more; at or above it, the last allowed floor.
 * The area is fixed (R1), so the gain is less plot; the costs are the height premium, lifts and fire
 * class, and site overhead for the longer frame.
 */
function floorCalculation(concept: Concept, most: number): Fact[] {
  const lower = Math.min(concept.floors, most - 1);
  const from = { ...concept, floors: lower };
  const to = { ...concept, floors: lower + 1 };
  const [b0, b1] = [buildingCost(from), buildingCost(to)];
  const extraWeeks = constructionWeeks(referenceDurations(to)) - constructionWeeks(referenceDurations(from));
  // The parts as shown, so the net the student reads is their sum to the krone.
  const plotSaved = plotCost(from) - plotCost(to);
  const workExtra = b1.work - b0.work;
  const liftsFireExtra = b1.liftCost + b1.fire - b0.liftCost - b0.fire;
  const timeCost = siteOverhead(extraWeeks);
  const net = plotSaved - workExtra - liftsFireExtra - timeCost;
  return [
    fact('workplaces', 'Arbeidsplasser', formatInt(fixed.workplaces.value)),
    fact('floorCalc.from', 'Etasjer i regnestykket', formatInt(from.floors)),
    fact('floorCalc.to', 'Med én etasje til', formatInt(to.floors)),
    fact('floorCalc.premium', 'Økning i pris per m² for hver etasje oppover fra 3. etasje', percent(params.S44.value)),
    fact('floorCalc.plotSaved', 'Tomt spart med én etasje til', formatNokAsMnokFine(plotSaved)),
    fact('floorCalc.workExtra', 'Mer i byggekostnad av høydepremien', formatNokAsMnokFine(workExtra)),
    fact('floorCalc.liftsFireExtra', 'Mer til heis og brannkrav', formatNokAsMnokFine(liftsFireExtra)),
    fact('floorCalc.extraWeeks', 'Lengre byggetid for råbygget', formatWeeks(extraWeeks)),
    fact('floorCalc.timeCost', 'Rigg og drift for den lengre byggetiden', formatNokAsMnokFine(timeCost)),
    fact('floorCalc.longer', 'Tar råbygget lengre tid', extraWeeks > 0 ? 'ja' : 'nei'),
    fact('floorCalc.net', 'Netto spart med én etasje til', formatNokAsMnokFine(Math.abs(net))),
    fact('floorCalc.pays', 'Lønner én etasje til seg', net > 0 ? 'ja' : 'nei'),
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
    // 2026-12-11 (live test, 3.14): the student's own estimates, so the adviser does not answer with the reference.
    ...PARTS.flatMap(part => {
      const weeks = state.draft.estimates[part];
      return weeks === null ? [] : [fact(`estimate.${part}`, `Ditt anslag, ${PART_NAME[part]}`, formatWeeks(weeks))];
    }),
    ...estimatedFinish(state),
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
  ];
}

/**
 * The week the student's estimates finish, without reserve; nothing until every part has an estimate.
 * Stage 1 only, as planFacts: stage 2 and 3 have their own forecast and result, and the 100-fact limit.
 */
function estimatedFinish(state: Playthrough): Fact[] {
  if (state.stage !== 'plan') return [];
  const week = derive(state).schedule.estimatedWeek;
  return week === null ? [] : [fact('estimatedWeek', 'Ferdig etter anslagene dine, uten reserve', formatWeek(week))];
}

/**
 * 2026-12-11 (live test, 3.15): the complete plan and how far it is from each target, ready made. A question
 * like «Hvor mye under kostnadsmålet er jeg?» then needs no calculate round, which took the reply past 7 s.
 */
function planFacts(state: Playthrough): Fact[] {
  const { plan, targets } = derive(state);
  if (!plan || state.stage !== 'plan') return [];
  const costGap = plan.cost - targets.cost;
  const weekGap = plan.week - targets.week;
  const side = (gap: number, over: string, under: string) => (gap > 0 ? over : gap < 0 ? under : 'akkurat på');
  return [
    fact('planCost', 'Planens kostnad med reserve', formatNokAsMnokFine(plan.cost)),
    fact('planWeek', 'Planen ferdig med reserve', formatWeek(plan.week)),
    fact(
      'planCostGap',
      `Planen ${side(costGap, 'over', 'under')} målet for budsjett med`,
      formatNokAsMnokFine(Math.abs(costGap)),
    ),
    fact(
      'planWeekGap',
      `Planen ${side(weekGap, 'etter', 'før')} målet for ferdigstillelse med`,
      formatWeeks(Math.abs(weekGap)),
    ),
  ];
}

/**
 * R3 follow-up F13: the suggested response for one known risk (R12: lowest expected cost, then shortest expected
 * delay), what it costs now, and its expected cost against accepting the risk. One fact per risk, so a prepared answer can list them.
 */
function adviceFact(cr: ConceptRisk): Fact {
  const outcomes = responseOutcomes(cr);
  const of = (response: string) => {
    const found = outcomes.find(o => o.response === response);
    if (!found) throw new Error(`No outcome for ${response}`);
    return found;
  };
  const best = of(suggestedResponse(cr));
  const accept = of('accept');
  const name = RESPONSE_NAME[best.response].toLowerCase();
  const shown = formatNokAsMnokFine(best.expected);
  const now = `${formatNokAsMnokFine(best.upfront)} nå`;
  // The rule's second key: where the expected cost shows the same as accepting, the response is suggested for its
  // shorter expected delay, and the fact says so instead of presenting a tie as a saving (review 2026-12-14).
  const tied = shown === formatNokAsMnokFine(accept.expected);
  const value =
    best.response === 'accept'
      ? `${name}, ingen kostnad nå og forventet kostnad ${shown}`
      : tied
        ? `${name}, ${now} og samme forventede kostnad som å akseptere, ${shown}${best.expectedDelay < accept.expectedDelay ? ', men kortere forventet forsinkelse' : ''}`
        : `${name}, ${now} og forventet kostnad ${shown}, mot ${formatNokAsMnokFine(accept.expected)} ved å akseptere`;
  return fact(
    `${ADVICE_FACT_PREFIX}${cr.risk.id}`,
    `Foreslått tiltak, ${RISK_NAME[cr.risk.id]}`,
    `${RISK_NAME[cr.risk.id]}: ${value}`,
  );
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
    fact(
      'reserveShare',
      'Grunnandel i reserveforslaget: andel av byggetiden etter referansen, før forventet forsinkelse',
      percent(reserveSharePercent()),
    ),
    fact(
      'referenceConstruction',
      'Byggetid etter referansen',
      formatWeeks(constructionWeeks(referenceDurations(concept))),
    ),
    ...knownRisks(concept).map(adviceFact),
  ];
}

function leggFrem(state: Playthrough): Fact[] {
  const { targets } = derive(state);
  const limits = bandLimits(targets);
  const open = warn(state);
  return [
    ...planFacts(state),
    fact('costLimit', 'Grensen for Litt over, budsjett', formatNokAsMnokFine(limits.cost)),
    fact('weekLimit', 'Grensen for Litt over, ferdigstillelse', formatWeek(limits.week)),
    fact('openWarnings', 'Åpne varsler', openWarningsPhrase(open.length)),
    ...open.map((r, i) => fact(`${WARNING_FACT_PREFIX}${i}`, 'Åpent varsel', warningText(r))),
    fact('planStatus', 'Planens status', state.approved ? PLAN_STATUS.approved : PLAN_STATUS.open),
  ];
}

/**
 * Stage 2 polish (2026-12-08): the run at playback week `week` as stage 2's chips need it: the visible
 * forecast (R34) and the reserve left (R13), the same figures as the top bar.
 */
function bygging(state: Playthrough, week: number, hire: number): Fact[] {
  const f = deriveRun(state, week);
  return [
    fact('runWeek', 'Uke i byggingen', formatWeek(week)),
    fact('forecastCost', 'Prognose sluttkostnad', formatNokAsMnok(f.visible.cost)),
    fact('forecastWeek', 'Prognose ferdig', formatWeek(f.visible.week)),
    fact('reserveLeftCost', 'Reserve igjen, penger', formatNokAsMnok(f.reserveLeft.cost)),
    fact('reserveLeftWeeks', 'Reserve igjen, tid', formatWeeks(f.reserveLeft.weeks)),
    ...waitingEvent(state, f, hire),
  ];
}

/**
 * R1 follow-up F5 (closes the 3.14 deferral): the event the run waits at, as its card shows it with the hire
 * stepper at `hire`: what happened, what it means, each option's figures (FR-20) and what it leads to (F8), and
 * the option Rådgiver recommends (R25). None while the run plays, so an event is never told before it fires.
 */
function waitingEvent(state: Playthrough, f: ReturnType<typeof deriveRun>, hire: number): Fact[] {
  const { waitingFor, week } = f.timeline;
  if (state.stage !== 'run' || waitingFor === null || f.run.events[waitingFor].week !== week) return [];
  const card = deriveCard(state, hire);
  if (!card) return [];
  const { event, W } = card.pending;
  const { title, text } = eventText(event, state.approved?.durations[event.part] ?? 0, W);
  return [
    fact(EVENT_FACT.title, 'Hendelsen som venter på valget ditt', title),
    fact(EVENT_FACT.text, 'Hva som har skjedd', text),
    fact(EVENT_FACT.detail, 'Hva hendelsen betyr', EVENT_DETAIL[event.id]),
    ...card.rows.map(row => {
      const name = OPTION_NAME[row.option.id];
      const now = CARD.nowValue(event.part, row.now.weeks, row.now.cost);
      const later = CARD.laterValue(row.later.week, row.later.cost);
      const delta = CARD.delta(row.delta.weeks, row.delta.cost);
      return fact(
        `${EVENT_FACT.optionPrefix}${row.option.id}`,
        `Valg ved hendelsen: ${name}`,
        `${name}. ${CARD.now}: ${now}. ${CARD.later}: ${later}. ${CARD.deltaLabel}: ${delta}. ${consequenceText(row)}`,
      );
    }),
    fact(
      EVENT_FACT.recommended,
      'Valget Rådgiver anbefaler',
      OPTION_NAME[card.recommendation.values.option as OptionId],
    ),
  ];
}

/**
 * The debrief of a finished playthrough, once per state: it replays the run many times (story 5.4). The debrief
 * page reads the same view (ui/app.ts), so a chip's figures and the page's are one computation.
 */
const debriefs = new WeakMap<Playthrough, DebriefView>();
export function debriefOf(state: Playthrough): DebriefView {
  let view = debriefs.get(state);
  if (!view) {
    view = deriveDebrief(state);
    debriefs.set(state, view);
  }
  return view;
}

/**
 * Stage 3: the finished run as the debrief page shows it (`deriveDebrief`, the same view the page renders):
 * the result and its bands, the two largest bridge causes (R26) and the reserve, the decision that mattered
 * most (R30), and the trust count (R27). Every value is formatted as the page formats it.
 */
function debrief(state: Playthrough): Fact[] {
  const view = debriefOf(state);
  // Largest absolute change first; a tie keeps the bridge's order.
  // Each cause carries its shown value (shownCauseNok), so Rådgiver quotes the figure the bridge chart shows.
  const shown = shownCauseNok(
    view.bridge.causes.map(c => c.nok),
    view.targets.cost,
    view.final.cost,
  );
  const [first, second] = view.bridge.causes
    .map((c, i) => ({ ...c, shown: shown[i] }))
    .sort((a, b) => Math.abs(b.nok) - Math.abs(a.nok));
  const top = view.impact.at(0);
  const t = view.trust;
  const yesNo = (x: boolean) => (x ? 'ja' : 'nei');
  return [
    fact('finalCost', 'Sluttkostnad', formatNokAsMnok(view.final.cost)),
    fact('finalWeek', 'Ferdigstillelse', formatWeek(view.final.week)),
    fact('costBand', 'Bånd for sluttkostnaden', BAND_NAME[view.bands.cost]),
    fact('weekBand', 'Bånd for ferdigstillelsen', BAND_NAME[view.bands.week]),
    fact('cause.first.name', 'Årsaken i budsjettbroen med størst utslag', BRIDGE_LABEL[first.cause]),
    fact('cause.first.value', 'Utslaget for den største årsaken', bridgeValue(first.shown, false)),
    fact('cause.second.name', 'Årsaken i budsjettbroen med nest størst utslag', BRIDGE_LABEL[second.cause]),
    fact('cause.second.value', 'Utslaget for den nest største årsaken', bridgeValue(second.shown, false)),
    fact('reserveBudget', 'Reserve i planen, penger', formatNokAsMnok(view.bridge.reserve.budget)),
    fact('reserveUsed', 'Reserve brukt, penger', formatNokAsMnok(view.bridge.reserve.used)),
    fact('impact.any', 'Flyttet en beslutning resultatet', yesNo(top !== undefined)),
    ...(top
      ? [
          fact('impact.name', 'Beslutningen som betydde mest', decisionName(top.decision)),
          fact('impact.wording', 'Hva beslutningen som betydde mest gjorde', impactWording(top)),
        ]
      : []),
    fact('trust.any', 'Ga Rådgiver forslag eller anbefalinger', yesNo(t.recommendations > 0)),
    fact('trust.anyFollowed', 'Fulgte du noen av dem', yesNo(t.followed > 0)),
    fact('trust.recommendations', 'Anbefalinger', formatInt(t.recommendations)),
    fact('trust.followed', 'Fulgt', formatInt(t.followed)),
    fact('trust.right', 'Riktige', formatInt(t.right)),
    fact('trust.rightNotFollowed', 'Riktige, men ikke fulgt', formatInt(t.rightNotFollowed)),
    fact('trust.deviation', 'Avvik fra forslaget til varighet som fortsatt er riktig', percent(params.S25.value)),
  ];
}

/**
 * The approved facts for a stage 1 step, for stage 2 at playback week `week`, or for the debrief: the topic's
 * own, then the targets, then the game's term explanations (story 3.16).
 */
export function factsFor(state: Playthrough, step: AdviserTopic, week = 0, hire = params.S32.value.start): Fact[] {
  return [...stepFacts(state, step, week, hire), ...targetFacts(state), ...termFacts()];
}

/**
 * Story 3.14 (decision 2a): the facts the model gets and its reply is guarded with, the whole plan. In stage
 * 1 the topic's own facts first, then every other stage 1 step's in step order, then the targets; in stage 2
 * the run's facts at playback week `week`, then the approved plan's steps, then the targets; in stage 3 the same
 * with the debrief's facts in place of the run's. Story 3.16 adds the
 * term explanations last. Each id once, where it first comes. Prepared answers and chips keep `factsFor`.
 */
export function contextFactsFor(
  state: Playthrough,
  topic: AdviserTopic,
  week = 0,
  hire = params.S32.value.start,
): Fact[] {
  const others = STEP_ORDER.filter(step => step !== topic);
  const all = [
    ...stepFacts(state, topic, week, hire),
    ...others.flatMap(step => stepFacts(state, step, week, hire)),
    ...targetFacts(state),
    ...termFacts(),
  ];
  const seen = new Set<string>();
  return all.filter(f => {
    if (seen.has(f.id)) return false;
    seen.add(f.id);
    return true;
  });
}

function stepFacts(state: Playthrough, step: AdviserTopic, week: number, hire: number): Fact[] {
  switch (step) {
    case 'bygging':
      return bygging(state, week, hire);
    case 'debrief':
      return debrief(state);
    case 'oppdrag':
      return oppdrag();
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
