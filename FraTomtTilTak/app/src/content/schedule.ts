// Student-facing text for the Tidsplan step and its Gantt chart (AD-16, story 2.6). Norwegian, "du",
// numbers first, no exclamation marks. Part names from parts.ts, shared with the landing page; wording
// from EXPERIENCE.md.

import type { Warning } from '../engine/adviser/warn';
import type { Part } from '../engine/data/params';
import type { ScheduleSourceId } from '../engine/data/references';
import { scheduleSourceShort } from './durations';
import { formatNokAsMnok, formatWeek, formatWeeks } from './format';
import { PART_NAME } from './parts';

/** The six main part names live in parts.ts; re-exported so existing imports keep working. */
export { PART_NAME };

/** The milestone for each part, the fixed list in R31. */
export const MILESTONE_NAME: Record<Part, string> = {
  permit: 'Tillatelse klar',
  ground: 'Grunnarbeid ferdig',
  frame: 'Råbygg ferdig',
  envelope: 'Tett bygg',
  interior: 'Teknikk og innredning ferdig',
  handover: 'Overlevert',
};

/** The milestone section on Tidsplan (story 2.7). */
export const MILESTONES = {
  legend: 'Milepæler',
  intro: 'Velg 2 eller 3 milepæler. Uka følger planen til du skriver en egen.',
  nameLabel: (n: number) => `Milepæl ${n}`,
  weekLabel: (name: string) => `Uke for ${name}`,
  weekPrefix: 'uke',
  follows: 'følger planen',
  edited: 'endret',
  remove: 'Fjern',
  removeLabel: (name: string) => `Fjern ${name}`,
  add: 'Legg til milepæl',
  minReason: 'Du må ha minst 2 milepæler.',
  maxReason: 'Du kan ha høyst 3 milepæler.',
  /** The neutral note when an edited week is earlier than the part's planned finish. */
  beforeFinish: (week: number) => `Før planlagt ferdig (${formatWeek(week)})`,
} as const;

export const SCHEDULE = {
  intro:
    'Anslå hvor mange hele uker hver hoveddel tar. Diagrammet oppdateres når du trykker Enter eller går ut av feltet.',
  fieldsLegend: 'Varighet per hoveddel',
  weeksUnit: 'hele uker',
  /** The unit of a field with a floor above one week (the permit phase, §1.1), so the minimum shows before a refusal. */
  weeksUnitMin: (weeks: number) => `hele uker, minst ${weeks}`,
  next: 'Neste: Risiko og reserve',
  tableCaption: 'Tidsplanen mot målet',
} as const;

/** "Bruk forslaget" on Tidsplan (story 3.4, FR-9): Rådgiver's reference durations, taken by the student. */
export const USE_SUGGESTION = {
  one: 'Bruk forslaget',
  /** The accessible name of a part's button: the part and the suggested weeks. */
  oneLabel: (part: Part, weeks: number) => `Bruk forslaget for ${PART_NAME[part]}: ${formatWeeks(weeks)}`,
  all: 'Bruk alle forslag',
  allLabel: 'Bruk alle forslag: referansevarigheten for alle seks hoveddelene',
  /** The note on a row whose value is the suggestion it took: the weeks and why (story 3.10), no rule id. */
  basis: (weeks: number, reason: string) => `Fra Rådgivers forslag (referanse ${formatWeeks(weeks)}): ${reason}`,
} as const;

/** The reason under a blocked "Neste" while parts lack an estimate; '' when none are missing. */
export function missingReason(missing: number): string {
  if (missing === 0) return '';
  return `Fyll inn varighet for ${missing} ${missing === 1 ? 'hoveddel' : 'hoveddeler'} til.`;
}

/** The consequence rows on Tidsplan; null values show the empty dash. */
export function scheduleRows(r: {
  readonly estimatedWeek: number | null;
  readonly targetWeek: number;
  readonly siteOverhead: number | null;
}): readonly { id: 'week' | 'target' | 'siteOverhead'; label: string; value: string }[] {
  const dash = '–';
  return [
    {
      id: 'week',
      label: 'Ferdig (uten reserve)',
      value: r.estimatedWeek === null ? dash : formatWeek(r.estimatedWeek),
    },
    { id: 'target', label: 'Mål', value: formatWeek(r.targetWeek) },
    {
      id: 'siteOverhead',
      label: 'Rigg og drift i byggetiden',
      value: r.siteOverhead === null ? dash : formatNokAsMnok(r.siteOverhead),
    },
  ];
}

export const GANTT = {
  title: 'Gantt-diagram',
  /** The SVG's accessible name. */
  name: (week: number | null) =>
    week === null ? 'Gantt-diagram, ikke ferdig utfylt' : `Gantt-diagram, ferdig ${formatWeek(week)}`,
  empty: 'Fyll inn varighet for å se planen.',
  critical: 'kritisk linje',
  /** The label on the dashed target line. */
  target: (week: number) => `mål ${formatWeek(week)}`,
  axis: (week: number) => `uke ${week}`,
  showTable: 'Vis som tabell',
  tableHead: ['Hoveddel', 'Fra uke', 'Til uke', 'Uker'] as const,
  /** Part not placed yet (empty, or an earlier part is empty). */
  notPlaced: '–',
  /** The table's note that every part is on the critical path. */
  allCritical: 'Alle hoveddelene ligger på kritisk linje: de går etter hverandre.',
  targetNote: (week: number) => `Målet er ${formatWeek(week)}.`,
  /** A milestone diamond's text, and the table's milestone part. */
  milestone: (week: number) => formatWeek(week),
  milestonesHead: ['Milepæl', 'Uke'] as const,
  milestonesCaption: 'Milepæler',
} as const;

/**
 * The yellow InfoBar for an estimate far from its reference, saying whether it is shorter or longer (story 3.3 part 2, EXPERIENCE.md
 * "non-blocking warning"): it warns, and "Neste" stays enabled. The reference names its source in short (B1).
 */
export function scheduleWarningInfo(r: Warning): { lead: string; text: string } {
  const estimate = Number(r.values.estimate);
  const reference = Number(r.values.reference);
  return {
    lead: estimate < reference ? 'Mye kortere enn referansen.' : 'Mye lengre enn referansen.',
    text: `${PART_NAME[r.subject as Part]}: du har ${formatWeeks(estimate)}, referansen er ${formatWeeks(reference)} (${scheduleSourceShort(r.values.source as ScheduleSourceId)}).`,
  };
}
