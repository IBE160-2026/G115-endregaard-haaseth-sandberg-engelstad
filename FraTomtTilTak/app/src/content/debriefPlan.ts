// Student-facing text for the debrief's Plan mot faktisk (story 5.5, FR-15, FR-23, FR-32). Norwegian, "du",
// no exclamation marks. Status is always in words beside any colour.

import type { PastWarning } from '../engine/debrief/planActual';
import { warningLabel } from './decisionLog';
import { scheduleSourceShort } from './durations';
import { formatNokAsMnok, formatWeek, formatWeeks } from './format';

export const PLAN_ACTUAL = {
  title: 'Plan mot faktisk',
  intro: 'Planen din som omriss, det som skjedde som fylt stolpe.',
  chartName: (week: number, target: number) =>
    `Plan mot faktisk, ferdig ${formatWeek(week)} mot målet ${formatWeek(target)}`,
  legendPlan: 'Plan',
  legendActual: 'Faktisk',
  legendLate: 'For sent',
  showTable: 'Vis som tabell',
  tableHead: ['Hoveddel', 'Plan', 'Faktisk', 'Status'] as const,
  span: (from: number, to: number) => `uke ${from}–${to}`,
  onTime: 'I rute',
  late: (weeks: number) => `${formatWeeks(weeks)} for sent`,
  milestonesTitle: 'Milepæler',
  milestoneLine: (name: string, week: number, finish: number) =>
    `${name}: ${formatWeek(week)}, ferdig ${formatWeek(finish)}`,
  milestonesHead: ['Milepæl', 'Uke', 'Faktisk ferdig', 'Status'] as const,
  warningsTitle: 'Varsler du godkjente planen med',
  noWarnings: 'Ingen varsler stod åpne da du godkjente planen.',
  wrong: 'Her tok Rådgiver feil.',
  wrongEstimate: 'Her tok Rådgiver feil: det gikk som du planla.',
} as const;

/**
 * One past warning beside what happened, e.g. "Rådgiver advarte: rundt 13 uker (Elvebredden, Byggeindustrien
 * 2025). Du planla 10. Faktisk: 16." An estimate warning names its reference's source (B1).
 */
export function pastWarningText(w: PastWarning): string {
  if (w.kind === 'estimate') {
    const line = `Rådgiver advarte: rundt ${w.reference} uker (${scheduleSourceShort(w.source)}). Du planla ${w.estimate}. Faktisk: ${w.actual}.`;
    return w.right ? line : `${line} ${PLAN_ACTUAL.wrongEstimate}`;
  }
  const label = `Rådgiver advarte: ${warningLabel(w.key).toLowerCase()}.`;
  if (w.kind === 'other') return label;
  const [final, target] =
    w.subject === 'cost'
      ? [formatNokAsMnok(w.final), formatNokAsMnok(w.target)]
      : [formatWeek(w.final), formatWeek(w.target)];
  const line = `${label} Faktisk: ${final} mot målet ${target}.`;
  return w.right ? line : `${line} ${PLAN_ACTUAL.wrong}`;
}
