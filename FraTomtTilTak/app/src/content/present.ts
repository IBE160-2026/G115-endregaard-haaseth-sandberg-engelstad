// Student-facing text for the Legg frem step and the plan-approval dialog (AD-16, story 2.9).
// Norwegian, "du", numbers first, no exclamation marks or praise. Back in the site office.

import type { WarningCode } from '../engine/derive';
import { formatInt, formatNokAsMnokFine, formatWeek, formatWeeks } from './format';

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

/** The figures a warning text needs. */
export interface WarningFigures {
  readonly height: number;
  readonly maxHeight: number;
  readonly footprint: number;
  readonly maxFootprint: number;
  readonly planCost: number | null;
  readonly targetCost: number;
  readonly planWeek: number | null;
  readonly targetWeek: number;
}

/** One open warning as the dialog lists it. */
export function warningText(code: WarningCode, f: WarningFigures): string {
  switch (code) {
    case 'heightLimit':
      return `Over høydegrensen: ${f.height} m, tomta tillater maks ${f.maxHeight} m.`;
    case 'footprintLimit':
      return `Over grensen for bebygd areal: ${formatInt(f.footprint)} m², tomta tillater maks ${formatInt(f.maxFootprint)} m².`;
    case 'costTarget':
      // Fine format, so a plan just over the target never reads as equal to it.
      return `Budsjettet er over målet: ${formatNokAsMnokFine(f.planCost ?? 0)} mot ${formatNokAsMnokFine(f.targetCost)}.`;
    case 'weekTarget':
      return `Ferdigstillelsen er etter målet: ${formatWeek(f.planWeek ?? 0)} mot ${formatWeek(f.targetWeek)}.`;
  }
}
