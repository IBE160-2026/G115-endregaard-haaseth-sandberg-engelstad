// Student-facing text for the Risiko og reserve step (AD-16, story 2.8). Norwegian, "du", numbers
// first, no exclamation marks. Risk names from R10 (as in the UX mockup), responses from R11.

import type { Warning } from '../engine/adviser/warn';
import type { Response, Risk } from '../engine/data/params';
import { formatNokAsMnok, formatNokAsMnokFine, formatWeek, formatWeeks, formatWeeksTenths } from './format';

/** The known risks (R10). */
export const RISK_NAME: Record<Risk['id'], string> = {
  E4: 'Arkeologiske funn',
  E5: 'Forurenset grunn',
  E2: 'Vind stopper kranløft',
  E9: 'Frost og vinterstøp',
  E3: 'Streik hos utenlandsk leverandør',
  E10: 'Fukt i massivtre',
};

/** The four responses (R11). */
export const RESPONSE_NAME: Record<Response, string> = {
  accept: 'Aksepter',
  reduce: 'Reduser',
  transfer: 'Overfør',
  avoid: 'Unngå',
};

export const RISK = {
  /** The intro; a week of delay also costs site overhead, which the exposure includes. */
  intro: (overheadPerWeek: number) =>
    `Velg hvordan du møter hver kjent risiko, og sett av en reserve. Sjansen for vindstans øker med antall etasjer. Hver uke forsinkelse koster i tillegg ${formatNokAsMnokFine(overheadPerWeek)} i rigg og drift.`,
  risksLegend: 'Kjente risikoer',
  reserveLegend: 'Reserve',
  reserveWeeks: 'Reserve i uker',
  reserveCost: 'Reserve i MNOK',
  weeksUnit: 'uker',
  mnokUnit: 'MNOK',
  next: 'Neste: Legg frem',
  tableCaption: 'Risiko og plan mot målet',
} as const;

/** The facts under a risk's name: chance, the part it hits, and its impact if it occurs. */
export const riskFacts = (p: number, part: string, delay: number, cost: number) =>
  `${p} % sjanse · ${part} · ${formatWeeks(delay)}, ${formatNokAsMnokFine(cost)}`;

/** One option: its name, what it costs now, and what happens if the risk occurs. */
export function optionText(o: {
  readonly response: Response;
  readonly upfront: number;
  readonly occurs: boolean;
  readonly delay: number;
  readonly cost: number;
}): { readonly name: string; readonly now: string; readonly effect: string } {
  return {
    name: RESPONSE_NAME[o.response],
    now: o.upfront === 0 ? 'ingen kostnad nå' : `${formatNokAsMnokFine(o.upfront)} nå`,
    effect: o.occurs
      ? `hvis den inntreffer: ${formatWeeks(o.delay)}, ${formatNokAsMnokFine(o.cost)}`
      : 'risikoen fjernes',
  };
}

/** The reason under a blocked "Neste"; '' when nothing is missing. */
export function missingRiskReason(responses: number, reserveWeeks: boolean, reserveCost: boolean): string {
  const risks = `${responses} ${responses === 1 ? 'risiko' : 'risikoer'}`;
  const reserve = reserveWeeks && reserveCost ? 'reserve' : reserveWeeks ? 'reserve i uker' : 'reserve i MNOK';
  const reserveMissing = reserveWeeks || reserveCost;
  if (responses > 0 && reserveMissing) return `Velg tiltak for ${risks} og fyll inn ${reserve}.`;
  if (responses > 0) return `Velg tiltak for ${risks} til.`;
  if (reserveMissing) return `Fyll inn ${reserve}.`;
  return '';
}

/** Risk exposure as the top bar and the table show it: expected cost and expected delay. */
export const exposureText = (expectedTotal: number, delayTenths: number) =>
  `${formatNokAsMnokFine(expectedTotal)} · ${formatWeeksTenths(delayTenths)}`;

export type RiskRowId = 'exposureCost' | 'exposureDelay' | 'upfront' | 'planCost' | 'planWeek';

/** The consequence rows on Risiko og reserve; plan rows show the dash until the plan is complete. */
export function riskRows(r: {
  readonly expectedTotal: number;
  readonly delayTenths: number;
  readonly upfront: number;
  readonly planCost: number | null;
  readonly planWeek: number | null;
}): readonly { id: RiskRowId; label: string; value: string }[] {
  const dash = '–';
  return [
    { id: 'exposureCost', label: 'Forventet kostnad av risikoene', value: formatNokAsMnokFine(r.expectedTotal) },
    { id: 'exposureDelay', label: 'Forventet forsinkelse', value: formatWeeksTenths(r.delayTenths) },
    { id: 'upfront', label: 'Tiltak betalt nå', value: formatNokAsMnokFine(r.upfront) },
    { id: 'planCost', label: 'Plan inkl. reserve', value: r.planCost === null ? dash : formatNokAsMnok(r.planCost) },
    { id: 'planWeek', label: 'Ferdig inkl. reserve', value: r.planWeek === null ? dash : formatWeek(r.planWeek) },
  ];
}

/**
 * R3 follow-up F14 (Trond, 2026-12-14): the strip that stays in view on Risiko og reserve, so each choice shows
 * what the budget and the finish week become. The dash until every estimate is filled.
 */
export const PLAN_SO_FAR = {
  /** The same «plan / mål» form as the top bar's key figures. */
  label: 'Plan så langt (plan / mål)',
  withReserve: 'med reserve',
  partReserve: 'reserven er delvis fylt inn',
  withoutReserve: 'reserven er ikke fylt inn',
  unanswered: (n: number) => `${n} ${n === 1 ? 'risiko' : 'risikoer'} uten tiltak, regnet som akseptert`,
  over: 'over målet',
  empty: '–',
} as const;

/**
 * The strip's two figures against their targets, and the note on what the figures hold: the reserve, and any risk
 * still without a response. Null when there is no plan yet. A cost is «over» only when it also shows as more than
 * the target, so two equal figures are never flagged.
 */
export function planSoFarText(
  soFar: {
    readonly cost: number;
    readonly week: number;
    readonly reserveFields: 0 | 1 | 2;
    readonly unanswered: number;
  } | null,
  target: { readonly cost: number; readonly week: number },
): {
  readonly cost: string;
  readonly week: string;
  readonly note: string;
  readonly costOver: boolean;
  readonly weekOver: boolean;
} | null {
  if (!soFar) return null;
  const [cost, costTarget] = [formatNokAsMnok(soFar.cost), formatNokAsMnok(target.cost)];
  const reserve = [PLAN_SO_FAR.withoutReserve, PLAN_SO_FAR.partReserve, PLAN_SO_FAR.withReserve][soFar.reserveFields];
  return {
    cost: `${cost} / ${costTarget}`,
    week: `${formatWeek(soFar.week)} / ${formatWeek(target.week)}`,
    note: soFar.unanswered > 0 ? `${reserve} · ${PLAN_SO_FAR.unanswered(soFar.unanswered)}` : reserve,
    costOver: soFar.cost > target.cost && cost !== costTarget,
    weekOver: soFar.week > target.week,
  };
}

/**
 * The yellow InfoBar for an empty reserve or a response that costs more than its risk (story 3.3 part 2,
 * FR-36): it warns, and "Neste" stays enabled.
 */
export function riskWarningInfo(r: Warning): { lead: string; text: string } {
  const v = r.values;
  if (r.subject === 'reserve') {
    // The record fires when the weeks, the money or both are 0; say which.
    const weeks = Number(v.weeks);
    const cost = Number(v.cost);
    const reserve = `Reserven er ${formatWeeks(weeks)} og ${formatNokAsMnokFine(cost)}`;
    if (weeks === 0 && cost === 0)
      return { lead: 'Tom reserve.', text: `${reserve}; planen har ingenting å ta av hvis en risiko inntreffer.` };
    if (weeks === 0)
      return {
        lead: 'Ingen uker i reserven.',
        text: `${reserve}; planen har ingen uker å ta av hvis en risiko forsinker byggingen.`,
      };
    return {
      lead: 'Ingen penger i reserven.',
      text: `${reserve}; planen har ingenting å betale med hvis en risiko inntreffer.`,
    };
  }
  return {
    lead: 'Tiltaket koster mer enn den forventede kostnaden.',
    text: `${RISK_NAME[r.subject as Risk['id']]}: ${RESPONSE_NAME[v.response as Response].toLowerCase()} koster ${formatNokAsMnokFine(Number(v.upfront))} nå; den forventede kostnaden av risikoen er ${formatNokAsMnokFine(Number(v.expectedCost))}.`,
  };
}
