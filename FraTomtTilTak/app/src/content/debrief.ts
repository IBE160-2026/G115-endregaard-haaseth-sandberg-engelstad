// Student-facing text for the debrief's first three sections (AD-16, story 5.4): Resultat, Budsjettbroen
// and Det som betydde mest. Norwegian, "du", facts not blame, no praise, pass/fail or exclamation marks.
// Wording from EXPERIENCE.md and simulation rules R26, R29 and R30 (example (k)).

import type { Response } from '../engine/data/params';
import type { Bands, PlanResult } from '../engine/debrief/outcome';
import type { BridgeCause, Decision, EventId, EventOption, ImpactRow } from '../engine/debrief/types';
import type { Band } from '../engine/targets';
import { SYSTEM_LABEL } from './concept';
import { PLAN_ACTUAL } from './debriefPlan';
import { OPPORTUNITY_TITLE, OPTION_NAME } from './events';
import {
  formatNokAsMnok,
  formatNokAsMnokNumber,
  formatNokDeltaAsMnok,
  formatWeek,
  formatWeeks,
  shownNokDifference,
} from './format';
import { NOK_PER_MNOK, roundDiv } from '../engine/units';
import { RISK_NAME } from './risk';
import { PART_NAME } from './schedule';

/** The debrief's sections, in page order; each title is the section's heading and rail anchor. */
export const DEBRIEF_SECTIONS = {
  resultat: 'Resultat',
  bro: 'Budsjettbroen',
  viktigst: 'Det som betydde mest',
  /** Story 5.5's section, placed fourth (ui/surfaces/debriefPlan.ts). */
  plan: PLAN_ACTUAL.title,
  /** Story 5.6's sections 5–8 (ui/surfaces/debriefClose.ts, text in content/debriefClose.ts). */
  risikoer: 'Risikoer',
  ai: 'Din vei mot AI-veien',
  tillit: 'AI-tillit',
  konklusjon: 'Konklusjon',
} as const;

export type DebriefSectionId = keyof typeof DEBRIEF_SECTIONS;

/** The top bar's key figures on the debrief. */
export const DEBRIEF_FIGURES = {
  cost: 'Sluttkostnad (resultat / mål)',
  week: 'Ferdigstillelse (resultat / mål)',
} as const;

export type DebriefFigureId = keyof typeof DEBRIEF_FIGURES;

/** The rail's accessible name on the debrief. */
export const DEBRIEF_RAIL = 'Deler av debriefen';

/** Resultat: the final cost and week against the targets and, since R1 follow-up F9, against the student's plan. */
export const RESULT = {
  cost: 'Sluttkostnad',
  week: 'Ferdigstillelse',
  target: (value: string) => `mål ${value}`,
  intro: 'Slik endte prosjektet, målt mot målene byggherren satte og mot planen du la frem.',
  targetsTitle: 'Mot byggherrens mål',
  planTitle: 'Mot din egen plan',
  /** The plan's figure includes its reserve (R8); round 2 (exp) says so, as Plan mot faktisk splits the two. */
  planned: (value: string, withReserve = false) => (withReserve ? `plan ${value} med reserve` : `plan ${value}`),
} as const;

/**
 * F10: a glyph beside each band colour, so colour is never the only signal (the band's name says it in words).
 * Decorative: the markup hides it from screen readers.
 */
export const BAND_ICON: Record<Band, string> = { on: '✓', slightly: '≈', clearly: '✗' };

/** F9: the week gap to the plan, e.g. "16 uker senere enn planen". */
export function planGapWeeks(weeks: number): string {
  if (weeks === 0) return 'Samme uke som planen';
  return weeks > 0 ? `${formatWeeks(weeks)} senere enn planen` : `${formatWeeks(-weeks)} tidligere enn planen`;
}

/** F9: the cost gap to the plan, e.g. "8,0 MNOK mer enn planen"; under 0,05 MNOK reads as the same cost. */
export function planGapCost(nok: number): string {
  if (costIsZero(nok)) return 'Samme kostnad som planen';
  return nok > 0 ? `${formatNokAsMnok(nok)} mer enn planen` : `${formatNokAsMnok(-nok)} mindre enn planen`;
}

/**
 * What went over the plan, naming the dimension, e.g. "bygget ble ferdig 16 uker senere og kostet 8,0 MNOK mer
 * enn planen din", or '' when nothing did.
 */
function overPlan(plan: PlanResult): string {
  const { gap } = plan;
  // Round 3 (exp): the MNOK gap is the difference of the shown figures (Resultat's cost and the plan's).
  const nok = shownNokDifference(plan.plan.cost + gap.nok, plan.plan.cost);
  const parts = [
    gap.weeks > 0 ? `ble ferdig ${formatWeeks(gap.weeks)} senere` : '',
    nok > 0 ? `kostet ${formatNokAsMnok(nok)} mer` : '',
  ].filter(Boolean);
  return parts.length ? `bygget ${parts.join(' og ')} enn planen din` : '';
}

/** Which of the client's targets the result missed, e.g. "Sluttkostnaden endte over byggherrens mål". */
function overTargets(b: Bands): string {
  if (b.cost !== 'on' && b.week !== 'on') return 'Både sluttkostnaden og ferdigstillelsen endte over byggherrens mål';
  return b.cost !== 'on' ? 'Sluttkostnaden endte over byggherrens mål' : 'Ferdigstillelsen endte over byggherrens mål';
}

const onBoth = (b: Bands) => b.cost === 'on' && b.week === 'on';

/**
 * F9: one sentence over both comparisons. Meeting the client's targets while missing the plan is never put as
 * a plain success. Round 2 (exp): the sentence names the dimension (cost or finish) on each side, so a result
 * on time against the target but late against the plan is not read as late on both. Facts, no praise.
 */
export function resultVerdict(bands: Bands, plan: PlanResult): string {
  const targets = onBoth(bands);
  const own = onBoth(plan.bands);
  // Over the plan by less than 0,05 MNOK and no weeks leaves nothing to name.
  const over = overPlan(plan) || 'prosjektet endte over planen din';
  if (targets && own) return 'Prosjektet endte innenfor både byggherrens mål og din egen plan.';
  if (targets) return `Prosjektet nådde byggherrens mål, men ${over}.`;
  if (own) return `${overTargets(bands)}, men prosjektet holdt din egen plan: planen lå allerede over målet.`;
  return `${overTargets(bands)}, og ${over}.`;
}

/** The bridge's bar and table labels: the target, the four causes (R26) and the final cost. */
export const BRIDGE_LABEL: Record<'target' | BridgeCause | 'final', string> = {
  target: 'Mål',
  plan: 'Planen',
  estimate: 'Tidsanslaget',
  events: 'Hendelser',
  decisions: 'Dine valg',
  final: 'Resultat',
};

/** Round 2 (exp): a plan with no cost reserve, in Budsjettbroen and Konklusjon alike. */
export const NO_RESERVE = 'Du satte ikke av reserve.';

/** Budsjettbroen: the waterfall, its table and the reserve line. */
export const BRIDGE = {
  intro:
    'Fra målet til sluttkostnaden i fire steg. Røde stolper økte kostnaden, grønne senket den. Stolpene for Mål og Resultat starter ikke på null.',
  showTable: 'Vis som tabell',
  tableHead: ['Steg', 'MNOK'] as const,
  sum: 'Sum endringer',
  /** The chart's accessible name: every bar in order, so the chart reads the same as the table. */
  chartName: (bars: readonly { label: string; value: string }[]) =>
    `Budsjettbroen som stolpediagram: ${bars.map(b => `${b.label} ${b.value}`).join(', ')}.`,
  /** R13: the reserve is a line under the chart, never a bar. */
  /** Round 3 (exp): the bridge's «Planen» is without the cost reserve, Resultat's plan with it; this says both. */
  planCosts: (withoutReserve: number, withReserve: number) =>
    `Planen uten reserve: ${formatNokAsMnok(withoutReserve)}; med reserve: ${formatNokAsMnok(withReserve)}.`,
  reserve: (used: number, budget: number) =>
    budget === 0 ? NO_RESERVE : `Reserven: ${formatNokAsMnokNumber(used)} av ${formatNokAsMnok(budget)} brukt.`,
} as const;

/** Det som betydde mest (R30): the top three decisions. */
export const IMPACT = {
  intro: 'De tre beslutningene som flyttet resultatet mest.',
  small: 'liten betydning',
  empty: 'Ingen enkeltbeslutning flyttet resultatet.',
} as const;

/** Stage 2 events by id, as the debrief names them (also Risikoer, story 5.6). */
export const EVENT_NAME: Record<EventId, string> = {
  E1: 'Overskridelse av anslaget',
  ...RISK_NAME,
  E8: 'Endringsønske',
  ...OPPORTUNITY_TITLE,
};

/** A response as an alternative ("Med Redusere i stedet"). */
const RESPONSE_ALTERNATIVE: Record<Response, string> = {
  accept: 'Akseptere',
  reduce: 'Redusere',
  transfer: 'Overføre',
  avoid: 'Unngå',
};

/** A stage 2 option as an alternative ("Med Overtid i stedet"): the event card's names (FR-20). */
const EVENT_ALTERNATIVE: Record<EventOption, string> = OPTION_NAME;

/** What a decision is called in the ranking, e.g. "Grunnarbeid, anslag". */
export function decisionName(d: Decision): string {
  switch (d.kind) {
    case 'estimate':
      return `${PART_NAME[d.part]}, anslag`;
    case 'floors':
      return 'Antall etasjer';
    case 'system':
      return 'Konstruksjonssystem';
    case 'response':
      return `${RISK_NAME[d.risk]}, tiltak`;
    case 'reserve':
      return 'Reserve';
    case 'event':
      return `${EVENT_NAME[d.event]}, valg`;
  }
}

/** The choice a result row was compared with, or '' for an estimate. */
function alternativeName(d: Decision): string {
  switch (d.kind) {
    case 'floors':
      return `${d.alternative} etasjer`;
    case 'system':
      return SYSTEM_LABEL[d.alternative];
    case 'response':
      return RESPONSE_ALTERNATIVE[d.alternative];
    case 'reserve':
      return 'Foreslått reserve';
    case 'event':
      return EVENT_ALTERNATIVE[d.alternative];
    case 'estimate':
      return '';
  }
}

/** True when a cost rounds to 0,0 MNOK, so printing it would say nothing. */
const costIsZero = (nok: number) => roundDiv(nok, NOK_PER_MNOK / 10) === 0;

const direction = (n: number) => (n < 0 ? 'mindre' : 'mer');

/** "Med {alternative} i stedet: …" for a result row; one direction word when cost and weeks agree. */
function resultWording(row: ImpactRow): string {
  const cost = formatNokAsMnok(Math.abs(row.nok));
  const weeks = formatWeeks(Math.abs(row.weeks));
  let change: string;
  if (row.weeks === 0) change = `${cost} ${direction(row.nok)}, samme ferdigstillelse`;
  else if (costIsZero(row.nok)) change = `${weeks} ${direction(row.weeks)}, samme kostnad`;
  else if (Math.sign(row.nok) === Math.sign(row.weeks)) change = `${cost} og ${weeks} ${direction(row.nok)}`;
  else change = `${cost} ${direction(row.nok)} og ${weeks} ${direction(row.weeks)}`;
  return `Med ${alternativeName(row.decision)} i stedet: ${change}`;
}

/** R30: an estimate row says what the plan hid, or how cautious it was when the estimate was too high. */
function estimateWording(row: ImpactRow): string {
  if (row.weeks < 0) {
    const weeks = `Planen var ${formatWeeks(-row.weeks)} for forsiktig`;
    return costIsZero(row.nok) ? weeks : `${weeks} (${formatNokAsMnok(-row.nok)})`;
  }
  // Playtest of 97cc61f: R30 counts the part's actual duration against the estimate, while Plan mot faktisk
  // counts the finish week (with event delays), so the row says what it measures.
  const basis = ' (faktisk varighet mot anslaget)';
  if (costIsZero(row.nok)) return `Planen skjulte ${formatWeeks(row.weeks)}${basis}`;
  return `Planen skjulte ${formatWeeks(row.weeks)} og ${formatNokAsMnok(row.nok)}${basis}`;
}

/** R30: what a ranked row says; a small row reads "liten betydning" instead of figures. */
export function impactWording(row: ImpactRow): string {
  if (row.small) return IMPACT.small;
  return row.basis === 'estimate' ? estimateWording(row) : resultWording(row);
}

const TENTH = NOK_PER_MNOK / 10;

/**
 * Playtest of 97cc61f (display only): the bridge causes' shown tenths of an MNOK, rounded with the largest-remainder
 * method so they add up exactly to the shown Resultat − Mål. Each cause is floored, then the tenths still
 * missing go to the largest remainders (or, if too many, come off the smallest). Engine figures are unchanged.
 */
export function shownCauseTenths(causes: readonly number[], totalTenths: number): number[] {
  const floors = causes.map(nok => Math.floor(nok / TENTH));
  const order = causes
    .map((nok, i) => ({ i, rest: nok - floors[i] * TENTH }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  let missing = totalTenths - floors.reduce((a, b) => a + b, 0);
  const shown = [...floors];
  for (let k = 0; missing > 0; k = (k + 1) % order.length, missing--) shown[order[k].i] += 1;
  for (let k = order.length - 1; missing < 0; k = (k - 1 + order.length) % order.length, missing++) {
    shown[order[k].i] -= 1;
  }
  return shown;
}

/**
 * The bridge causes as the page shows them, in NOK (whole tenths of an MNOK): they add up to the shown
 * Resultat − Mål. The bridge chart and Rådgivers facts both use this, so they quote the same figures.
 */
export function shownCauseNok(causes: readonly number[], target: number, final: number): number[] {
  return shownCauseTenths(causes, roundDiv(final, TENTH) - roundDiv(target, TENTH)).map(t => t * TENTH);
}

/** A bar or table value: totals plain, causes signed. */
export const bridgeValue = (nok: number, total: boolean) => (total ? formatNokAsMnok(nok) : formatNokDeltaAsMnok(nok));

/** The result card's target line, e.g. "mål uke 67". */
export const targetWeek = (week: number) => RESULT.target(formatWeek(week));
export const targetCost = (nok: number) => RESULT.target(formatNokAsMnok(nok));
