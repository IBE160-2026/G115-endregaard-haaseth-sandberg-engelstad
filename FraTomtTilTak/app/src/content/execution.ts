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

/** Stage 2 polish (2026-12-08): the card under the progress panel, newest event first. */
export const EVENTS_SO_FAR = {
  title: 'Hendelser så langt',
  none: 'Ingen hendelser ennå.',
  chosen: (option: string) => `Du valgte ${option}.`,
} as const;

/** Story 4.9: the milestones in the rail (R31, FR-32). The state is always in words, never colour alone. */
export const MILESTONES_RUN = {
  title: 'Milepæler',
  week: formatWeek,
  state: { planned: 'Planlagt', atRisk: 'I fare', reached: 'Nådd', missed: 'Ikke nådd' },
} as const;

/** Story 4.8: the path comparison after each decision (UX-DR16, FR-22). */
export const PATHS = {
  title: 'Valget ditt mot Rådgivers',
  intro: 'Prognosen med valget ditt, og med det Rådgiver anbefalte, regnet fra samme tidspunkt.',
  mine: 'Din vei',
  ai: 'AI-veien',
  aiChose: (option: string) => `Rådgiver anbefalte «${option}».`,
  youChose: (option: string) => `Du valgte «${option}».`,
  same: 'Du valgte det samme som Rådgiver.',
  /** F7: Rådgivers egen plan, one line under the two cards; week and cost each "value / target (band)". */
  adviser: (week: string, cost: string) =>
    `<strong>Rådgivers egen plan</strong>: ferdig ${week}, sluttkostnad ${cost}. Det er Rådgivers forslag til tidsplan, tiltak og reserve for det samme konseptet, regnet fra samme tidspunkt, med de samme faktiske varighetene og Rådgivers valg. Hendelsene følger av planen, så de kan være andre enn dine.`,
  week: 'Ferdig',
  cost: 'Sluttkostnad',
  continue: 'Fortsett byggingen',
} as const;
