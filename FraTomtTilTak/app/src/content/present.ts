// Student-facing text for the Legg frem step and the plan-approval dialog (AD-16, story 2.9).
// Norwegian, "du", numbers first, no exclamation marks or praise. Back in the site office.

import type { Warning } from '../engine/adviser/warn';
import type { Part, Response, Risk } from '../engine/data/params';
import type { ScheduleSourceId } from '../engine/data/references';
import { scheduleSourceShort } from './durations';
import { formatInt, formatNokAsMnokFine, formatNokPairAsMnok, formatWeek, formatWeeks } from './format';
import { RESPONSE_NAME, RISK_NAME } from './risk';
import { PART_NAME } from './schedule';

export const PRESENT = {
  setting: 'Byggherren, på brakka',
  clientLine: 'Vis meg planen mot målene, så bestemmer vi om den skal gjelde.',
  summaryCaption: 'Planen mot målene',
  concept: 'Konsept',
  conceptValue: (floors: number, system: string) => `${floors} etasjer · ${system}`,
  cost: 'Budsjett (plan / mål)',
  week: 'Ferdigstillelse (plan / mål)',
  exposure: 'Risikoeksponering',
  reserve: 'Reserve',
  reserveValue: (weeks: number, cost: number) => `${formatWeeks(weeks)} og ${formatNokAsMnokFine(cost)}`,
  milestones: 'Milepæler',
  milestoneValue: (name: string, week: number | null) => `${name}, ${week === null ? '–' : formatWeek(week)}`,
  gantt: 'Tidsplan',
  approve: 'Godkjenn planen',
  /** Only reachable if an earlier step is unfinished; the rail normally keeps the student out. */
  incomplete: 'Gjør ferdig stegene før Legg frem for å godkjenne planen.',
  approved: 'Planen er godkjent',
  approvedText: 'Den er låst som utgangspunkt for byggingen. Du kan se på stegene, men ikke endre dem.',
  /** Under the step title on stage 1 steps after approval; the locked buttons' description. */
  locked: 'Planen er godkjent og låst. Du kan se på verdiene, men ikke endre dem.',
} as const;

/** The plan-approval dialog, the only modal (EXPERIENCE.md). */
export const APPROVAL = {
  title: 'Godkjenn planen?',
  lock: 'Planen låses som utgangspunkt for byggingen.',
  warnings: 'Åpne varsler',
  noWarnings: 'Ingen åpne varsler.',
  confirm: 'Godkjenn planen',
  back: 'Gå tilbake',
} as const;

/**
 * F1: the one line Legg frem and the dialog lead with when the schedule as a whole is too far below the
 * references (engine `unrealisticSchedule`). A fact with its figures, no blame (EXPERIENCE.md Voice and Tone).
 */
export const UNREALISTIC = {
  lead: 'Tidsplanen holder neppe.',
  text: (estimate: number, reference: number) =>
    `Anslagene dine gir ${formatWeeks(estimate)} til sammen, referanseverdiene gir ${formatWeeks(reference)}.`,
} as const;

/** One open warning as the dialog lists it, from its warn() record (story 3.3 part 2). */
export function warningText(r: Warning): string {
  const v = r.values;
  const n = (key: string) => Number(v[key]);
  if (r.ruleId === 'R4' && r.subject === 'height')
    return `Over høydegrensen: ${formatInt(n('value'))} m, tomta tillater maks ${formatInt(n('max'))} m.`;
  if (r.ruleId === 'R4')
    return `Over grensen for bebygd areal: ${formatInt(n('value'))} m², tomta tillater maks ${formatInt(n('max'))} m².`;
  if (r.ruleId === 'R9')
    return `${PART_NAME[r.subject as Part]} er langt fra referansen: ${formatWeeks(n('estimate'))} mot ${formatWeeks(n('reference'))} (${scheduleSourceShort(v.source as ScheduleSourceId)}).`;
  if (r.ruleId === 'FR-36' && r.subject === 'reserve') {
    const lead =
      n('weeks') === 0 && n('cost') === 0
        ? 'Reserven er tom'
        : n('weeks') === 0
          ? 'Reserven har ingen uker'
          : 'Reserven har ingen penger';
    return `${lead}: ${formatWeeks(n('weeks'))} og ${formatNokAsMnokFine(n('cost'))}.`;
  }
  if (r.ruleId === 'FR-36')
    return `${RISK_NAME[r.subject as Risk['id']]}: ${RESPONSE_NAME[v.response as Response].toLowerCase()} koster ${formatNokAsMnokFine(n('upfront'))} nå, mer enn risikoens forventede kostnad på ${formatNokAsMnokFine(n('expectedCost'))}.`;
  // Both with the same decimals, 3 only when 1 would make a plan just over the target read as equal to it.
  if (r.subject === 'cost') {
    const [plan, target] = formatNokPairAsMnok(n('plan'), n('target'));
    return `Budsjettet er over målet: ${plan} mot ${target}.`;
  }
  return `Ferdigstillelsen er etter målet: ${formatWeek(n('plan'))} mot ${formatWeek(n('target'))}.`;
}
