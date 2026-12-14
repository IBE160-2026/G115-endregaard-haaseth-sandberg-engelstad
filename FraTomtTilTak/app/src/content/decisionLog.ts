// The decision log as the student reads and downloads it (story 5.7, FR-29, AD-8). Pure: the rows and the
// CSV come only from the log, so the dialog and the file always agree. Norwegian, no exclamation marks.

import type { WarningKey } from '../engine/adviser/warn';
import { PARTS } from '../engine/concept';
import { type Part, params, type Response, type Risk } from '../engine/data/params';
import type { OptionId } from '../engine/options';
import type { EventDecided, LogEntry } from '../engine/playthrough';
import { CARD, eventText, OPTION_NAME } from './events';
import { formatNokAsMnokFine, formatWeeks } from './format';
import { STEPS } from './frame';
import { RESPONSE_NAME, RISK_NAME } from './risk';
import { SYSTEM_WORD } from './scene';
import { PART_NAME } from './schedule';

export const LOG_TEXT = {
  title: 'Beslutningslogg',
  columns: ['Tid', 'Hva', 'Valg', 'Rådgiver anbefalte', 'Varsel'] as const,
  empty: 'Ingen beslutninger ennå. Valgene dine lagres her mens du spiller.',
  close: 'Lukk',
  download: 'Last ned',
  downloadPanel: 'Last ned beslutningsloggen',
  filename: 'beslutningslogg.csv',
  none: '–',
  left: (step: string) => `Forlot ${step}`,
  suggestion: 'Brukte Rådgivers forslag',
  approved: 'Godkjente planen',
  capacityReached: 'Nådde plassen på byggeplassen',
  capacity: (capacity: number) => `Høyst ${capacity} arbeidere samtidig`,
  hired: (h: number) => `(${h} arbeidere)`,
  reserve: (weeks: string, cost: string) => `reserve ${weeks} og ${cost}`,
} as const;

/** One row: Tid, Hva, Valg, Rådgiver anbefalte, Varsel. */
export type LogRow = readonly [string, string, string, string, string];

const clock = new Intl.DateTimeFormat('nb-NO', {
  timeZone: 'Europe/Oslo',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** The clock time of a log entry, e.g. "kl. 14:32:05" (Oslo time, so it reads the same everywhere). */
export const formatClock = (at: number) => `kl. ${clock.format(at).replace(/\./g, ':')}`;

/** A warning by its key alone, without figures (the log keeps only the key). */
export function warningLabel(key: WarningKey): string {
  const [rule, subject] = key.split(':') as [string, string];
  if (rule === 'R4') return subject === 'height' ? 'Over høydegrensen' : 'Over grensen for bebygd areal';
  if (rule === 'R9') return `${PART_NAME[subject as Part] ?? subject} er langt fra referansen`;
  if (rule === 'FR-36' && subject === 'reserve') return 'Reserven mangler uker eller penger';
  if (rule === 'FR-36') return `${RISK_NAME[subject as Risk['id']] ?? subject}: tiltaket koster mer enn risikoen`;
  if (subject === 'cost') return 'Budsjettet er over målet';
  if (subject === 'week') return 'Ferdigstillelsen er etter målet';
  return key;
}

const warnings = (keys: readonly WarningKey[]) => keys.map(warningLabel).join('; ');

const weeksOrNone = (w: number | null | undefined) => (w === null || w === undefined ? LOG_TEXT.none : formatWeeks(w));

/** What a step left holds: the concept, the estimates, the responses and reserve, or nothing. */
function stepChoice(entry: Extract<LogEntry, { kind: 'stepLeft' }>): string {
  const plan = entry.choice;
  if (entry.step === 'konsept') return `${plan.concept.floors} etasjer, ${SYSTEM_WORD[plan.concept.system].short}`;
  if (entry.step === 'tidsplan') return PARTS.map(p => `${PART_NAME[p]} ${weeksOrNone(plan.estimates[p])}`).join(', ');
  if (entry.step === 'risiko') {
    const responses = Object.entries(plan.choices).map(
      ([risk, response]) => `${RISK_NAME[risk as Risk['id']]}: ${RESPONSE_NAME[response as Response].toLowerCase()}`,
    );
    const { weeks, cost } = plan.reserve;
    const reserve = LOG_TEXT.reserve(weeksOrNone(weeks), cost === null ? LOG_TEXT.none : formatNokAsMnokFine(cost));
    return [...responses, reserve].join(', ');
  }
  return LOG_TEXT.none;
}

function eventRow(entry: EventDecided): [string, string, string] {
  const { option, h } = entry.choice;
  const chosen =
    option === 'hire' && h !== undefined ? `${OPTION_NAME.hire} ${LOG_TEXT.hired(h)}` : OPTION_NAME[option];
  const recommended = OPTION_NAME[entry.recommendation.values.option as OptionId] ?? LOG_TEXT.none;
  return [eventText(entry.event, 0, 0).title, chosen, recommended];
}

/** One row per log entry, in log order (FR-29). */
export function logRows(log: readonly (LogEntry | EventDecided)[]): LogRow[] {
  return log.map((entry): LogRow => {
    const time = formatClock(entry.at);
    switch (entry.kind) {
      case 'stepLeft':
        return [time, LOG_TEXT.left(STEPS[entry.step]), stepChoice(entry), '', warnings(entry.warnings)];
      case 'suggestionFollowed': {
        const weeks = entry.parts.map(p => `${PART_NAME[p]} ${weeksOrNone(entry.recommendation.weeks[p])}`).join(', ');
        return [time, LOG_TEXT.suggestion, weeks, weeks, warnings(entry.warnings)];
      }
      case 'planApproved':
        return [time, LOG_TEXT.approved, '', '', warnings(entry.openWarnings)];
      case 'capacityReached': {
        const cap = LOG_TEXT.capacity(params.S36.value);
        return [
          time,
          LOG_TEXT.capacityReached,
          PART_NAME[entry.part],
          LOG_TEXT.none,
          [cap, warnings(entry.warnings)].filter(Boolean).join('; '),
        ];
      }
      default: {
        // eventDecided, the only kind left.
        const cap = entry.warning ? CARD.heavyLead : '';
        return [time, ...eventRow(entry), [cap, warnings(entry.warnings)].filter(Boolean).join('; ')];
      }
    }
  });
}

/** A CSV field: quoted when it holds the separator, a quote or a line break; quotes doubled. */
const field = (text: string) => (/[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);

/** The log file (spine convention): UTF-8 with BOM, `;` separators, CRLF, a header and one line per row. */
export function logCsv(rows: readonly LogRow[]): string {
  return `﻿${[LOG_TEXT.columns, ...rows].map(row => row.map(field).join(';')).join('\r\n')}\r\n`;
}
