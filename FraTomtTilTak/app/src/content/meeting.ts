// Student-facing text for the site-office meeting in the Oppdrag step (AD-16). Norwegian, "du",
// no exclamation marks. The client gives the order in four lines built from engine values.

import { formatInt, formatNokAsMnok, formatWeek } from './format';

export const MEETING = {
  heading: 'Møte på brakka',
  speaker: 'Byggherren',
  skip: 'Hopp over',
  next: 'Neste',
  /** The primary button on the last line. */
  end: 'Gå til Konsept',
} as const;

/** What the order is built from: workplaces (fixed), target week and target cost in whole NOK (derive). */
export interface Order {
  readonly workplaces: number;
  readonly week: number;
  readonly cost: number;
}

/** The client's lines, in order. */
export function meetingLines(order: Order): readonly string[] {
  return [
    'Vi trenger nye kontorer i Oslo sentrum.',
    `Bygget skal ha plass til ${formatInt(order.workplaces)} arbeidsplasser.`,
    `Det må stå ferdig innen ${formatWeek(order.week)}.`,
    `Og hele prosjektet må holde seg innenfor ${formatNokAsMnok(order.cost)}.`,
  ];
}

/** The line (0-based) that names each target; the target settles into the top bar from that line on. */
export const TARGET_LINE = { week: 2, cost: 3 } as const;
