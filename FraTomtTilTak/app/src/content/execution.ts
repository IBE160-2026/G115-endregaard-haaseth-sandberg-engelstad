// Student-facing text for stage 2, the execution (AD-16, story 4.6), and the stage 3 placeholder.
// Norwegian, "du", numbers first, no exclamation marks. Wording from EXPERIENCE.md (Persistent frame,
// State Patterns, Keyboard).

import { formatNokAsMnok, formatWeek, formatWeeks } from './format';

export const STAGE_LABELS = {
  run: 'Stadium 2 av 3: Gjennomføring',
  debrief: 'Stadium 3 av 3: Evaluering',
} as const;

/** The top-bar cards in stage 2 (FR-34). */
export const RUN_FIGURES = {
  cost: 'Prognose sluttkostnad',
  finish: 'Prognose ferdig',
  reserve: 'Reserve igjen',
} as const;

export type RunFigureId = keyof typeof RUN_FIGURES;

/** "Reserve igjen", e.g. "3,0 MNOK · 4 uker". */
export const reserveLeftText = (cost: number, weeks: number) => `${formatNokAsMnok(cost)} · ${formatWeeks(weeks)}`;

/** Read out after a card in warning state; the colour alone is not enough. */
export const RESERVE_USED_UP = 'brukt opp';

export const RUN = {
  start: 'Start byggingen',
  startText: 'Byggingen går uke for uke. Den stopper når noe skjer, og venter på beslutningen din.',
  title: 'Byggingen pågår',
  railLabel: 'Fremdrift i byggingen',
  week: (week: number) => `Uke ${week}`,
  partProgress: (done: number, of: number) => `${done} av ${formatWeeks(of)}`,
  partState: { done: 'ferdig', active: 'pågår', waiting: 'ikke startet' },
  pause: 'Pause',
  resume: 'Fortsett',
  skip: 'Hopp til neste hendelse',
  playing: 'Byggingen går. Trykk mellomrom for å ta pause.',
  paused: 'Byggingen står på pause. Trykk mellomrom for å fortsette.',
  waiting: (week: number) =>
    `Uke ${week}: noe har skjedd på byggeplassen. Byggingen står stille til du har bestemt deg.`,
} as const;

export const FINISHED = {
  title: 'Byggingen er ferdig',
  text: 'Evalueringen av prosjektet kommer her.',
  cost: 'Sluttkostnad',
  week: 'Ferdig',
  value: (cost: number, week: number) => [formatNokAsMnok(cost), formatWeek(week)] as const,
} as const;
