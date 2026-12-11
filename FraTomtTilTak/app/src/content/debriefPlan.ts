// Student-facing text for the debrief's Plan mot faktisk (story 5.5, FR-15, FR-23, FR-32). Norwegian, "du",
// no exclamation marks. Status is always in words beside any colour.

import type { PastWarning } from '../engine/debrief/planActual';
import { warningLabel } from './decisionLog';
import { scheduleSourceShort } from './durations';
import { formatNokAsMnok, formatWeek, formatWeeks } from './format';
import { PART_NAME } from './parts';

export const PLAN_ACTUAL = {
  title: 'Plan mot faktisk',
  intro: 'Planen din uten tidsreserve som omriss, det som skjedde som fylt stolpe.',
  /**
   * Round 2 (exp): the parts are measured against the plan without the time reserve, Resultat and Konklusjon
   * against the plan with it. This line gives both weeks once, so the three never seem to disagree.
   */
  weeks: (withoutReserve: number, reserveWeeks: number, withReserve: number, final: number) =>
    reserveWeeks > 0
      ? `Planen uten tidsreserve: ferdig ${formatWeek(withoutReserve)}. Med tidsreserven på ${formatWeeks(reserveWeeks)}: ${formatWeek(withReserve)}. Bygget ble ferdig ${formatWeek(final)}.`
      : `Planen din: ferdig ${formatWeek(withoutReserve)}, uten tidsreserve. Bygget ble ferdig ${formatWeek(final)}.`,
  legendReserve: 'Tidsreserve',
  /** The last part late against the plan, but done within the time reserve. */
  withinReserve: (weeks: number) => `${formatWeeks(weeks)} for sent, innenfor tidsreserven`,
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
    `${name}: planlagt ${formatWeek(week)}, faktisk ${formatWeek(finish)}`,
  milestonesHead: ['Milepæl', 'Uke', 'Faktisk ferdig', 'Status'] as const,
  warningsTitle: 'Varsler du godkjente planen med',
  noWarnings: 'Ingen varsler stod åpne da du godkjente planen.',
  wrong: 'Her tok Rådgiver feil.',
  wrongEstimate: 'Her tok Rådgiver feil: det gikk som du planla.',
} as const;

/**
 * One past warning beside what happened, e.g. "Grunnarbeid: Rådgiver advarte: rundt 13 uker (Elvebredden,
 * Byggeindustrien 2025). Du planla 10 uker. Faktisk: 16 uker." An estimate warning names its reference's source (B1).
 */
export function pastWarningText(w: PastWarning): string {
  if (w.kind === 'estimate') {
    // Round 3 (exp): the line names the part and says "uke"/"uker" on both figures.
    const line = `${PART_NAME[w.part]}: Rådgiver advarte: rundt ${w.reference} uker (${scheduleSourceShort(w.source)}). Du planla ${formatWeeks(w.estimate)}. Faktisk: ${formatWeeks(w.actual)}.`;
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
