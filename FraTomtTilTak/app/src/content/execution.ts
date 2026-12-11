// Student-facing text for stage 2, the execution (AD-16, story 4.6), and the stage 3 placeholder.
// Norwegian, "du", numbers first, no exclamation marks. Wording from EXPERIENCE.md (Persistent frame,
// State Patterns, Keyboard).

import { fixed } from '../engine/data/params';
import { formatNokAsMnok, formatWeek, formatWeeks } from './format';
import { SYSTEM_WORD } from './scene';

const reference = fixed.referenceConcept.value;
/**
 * F7: what AI-veien plays, the R14 reference plan the targets come from; shared by stage 2 and the debrief.
 * Shortened after the 2026-12-11 playtest, where the long note pushed "Fortsett byggingen" below the fold.
 */
export const AI_OWN_PLAN = `AI-en bygger referanseplanen (${reference.floors} etasjer ${SYSTEM_WORD[reference.system].inSentence}) på samme tomt og samme trekning som deg, og velger det beste ved hver hendelse. Den kan møte andre hendelser enn deg.`;

/** The AI-veien note after the first comparison in a run, when the full `AI_OWN_PLAN` has been shown once. */
export const AI_OWN_PLAN_SHORT = 'AI-en bygger referanseplanen på samme tomt og samme trekning som deg.';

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

/**
 * Story 4.8: the path comparison after each decision (UX-DR16, FR-22). F7 (revision 16): AI-veien is the AI
 * opponent's own plan, not the student's; what Rådgiver recommended is told on Din vei.
 */
export const PATHS = {
  title: 'Din vei mot AI-veien',
  intro: 'Prognosen for planen din med valget ditt, og prognosen for AI-ens egen plan, sett fra samme uke i byggingen.',
  mine: 'Din vei',
  ai: 'AI-veien',
  adviserChose: (option: string) => `Rådgiver anbefalte «${option}».`,
  youChose: (option: string) => `Du valgte «${option}».`,
  same: (option: string) => `Du valgte «${option}», det samme som Rådgiver anbefalte.`,
  aiNote: AI_OWN_PLAN,
  aiNoteShort: AI_OWN_PLAN_SHORT,
  /** Playtest 2026-12-11: why Din vei can look far ahead of AI-veien mid-run (engine `remaining`). */
  remaining: (estimate: number, reference: number) =>
    `Din vei regner delene som ikke er startet, med anslagene dine: ${formatWeeks(estimate)}. Referansen for de samme delene er ${formatWeeks(reference)}, og AI-veien regner med referansen.`,
  /** The week badge on Din vei instead of a green "På mål" when the forecast rests on an unrealistic schedule. */
  belowReference: 'Under referansen',
  week: 'Ferdig',
  cost: 'Sluttkostnad',
  continue: 'Fortsett byggingen',
} as const;
