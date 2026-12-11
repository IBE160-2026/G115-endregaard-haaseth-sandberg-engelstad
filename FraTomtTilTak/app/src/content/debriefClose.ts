// Student-facing text for the debrief's sections 5–8 (story 5.6, FR-25–FR-28): Risikoer, Din vei mot
// AI-veien, AI-tillit and Konklusjon. Norwegian, "du", facts not blame, bands only, no exclamation marks
// (UX-DR29). The empty sentences are EXPERIENCE.md's; goal names and advice are the UX mockup's (§4.10 order).

import { params } from '../engine/data/params';
import type { Goal, GoalId } from '../engine/debrief/goals';
import type { EventRow } from '../engine/debrief/types';
import type { Band } from '../engine/targets';
import { LOG_TEXT } from './decisionLog';
import { OPTION_NAME } from './events';
import { formatNokAsMnok, formatWeek } from './format';
import { LEARNING_GOALS } from './goals';
import { BAND_NAME } from './frame';

/** Risikoer (FR-25): the known risks against what happened, then the events with the choice made. */
export const RISKS = {
  intro: 'Risikoene du kjente til i planen, med tiltaket du valgte og om de inntraff.',
  none: 'Ingen av risikoene inntraff.',
  risksHead: ['Risiko', 'Tiltak', 'Utfall'] as const,
  occurred: 'Inntraff',
  notOccurred: 'Inntraff ikke',
  eventsTitle: 'Hendelser i byggingen',
  eventsHead: ['Hendelse', 'Valget ditt'] as const,
} as const;

/** The option chosen at an event, with the workers for hiring, as in the decision log. */
export const eventChoice = (row: Pick<EventRow, 'option' | 'h'>) =>
  row.option === 'hire' && row.h !== undefined
    ? `${OPTION_NAME.hire} ${LOG_TEXT.hired(row.h)}`
    : OPTION_NAME[row.option];

/** Din vei mot AI-veien (FR-26): the two final results side by side. */
export const AI_PATH = {
  intro:
    'Begge veiene bygger på den samme planen og de samme hendelsene. AI-veien tar Rådgivers anbefaling ved hver hendelse.',
  /** F7: Rådgivers egen plan, one line under the two cards; week and cost each "value (band, target)". */
  adviser: (week: string, cost: string) =>
    `<strong>Rådgivers egen plan</strong> endte ${week} og ${cost}. Det er Rådgivers forslag til tidsplan, tiltak og reserve for det samme konseptet, med de samme faktiske varighetene og Rådgivers valg. Hendelsene følger av planen, så de kan være andre enn dine.`,
} as const;

/** AI-tillit (FR-28, R27): the four counts. */
export const TRUST = {
  intro: 'Rådgivers forslag til varighet i tidsplanen og anbefalingene ved hendelsene, talt opp.',
  recommendations: 'Anbefalinger',
  followed: 'Fulgt',
  right: 'Riktige',
  rightNotFollowed: 'Riktige, men ikke fulgt',
  /** What "riktig" means; the share is S25. */
  note: `Et forslag til varighet var riktig når den faktiske varigheten avvek høyst ${params.S25.value} % fra forslaget. En anbefaling ved en hendelse var riktig når den ville gitt samme eller lavere sluttkostnad enn valget ditt.`,
} as const;

/**
 * The four learning goals (PRD §4.10): the name as a heading and inside a sentence (both from the shared
 * content/goals.ts, so the start and the debrief match), and the advice.
 */
export const GOAL_TEXT: Record<GoalId, { readonly name: string; readonly inline: string; readonly next: string }> = {
  time: {
    name: LEARNING_GOALS.time.name,
    inline: LEARNING_GOALS.time.inline,
    next: `En uke forsinkelse koster ${formatNokAsMnok(params.S14.value)} i rigg og drift. Sammenlign det med prisen for å hente den inn.`,
  },
  resources: {
    name: LEARNING_GOALS.resources.name,
    inline: LEARNING_GOALS.resources.inline,
    next: 'Innleie gir mindre per person. Prøv overtid først, innenfor lovens grenser.',
  },
  risk: {
    name: LEARNING_GOALS.risk.name,
    inline: LEARNING_GOALS.risk.inline,
    next: 'Se på forventet kostnad når du velger tiltak, og sett av nok reserve.',
  },
  ai: {
    name: LEARNING_GOALS.ai.name,
    inline: LEARNING_GOALS.ai.inline,
    next: 'Bruk Rådgiver mer bevisst: følg rådet når begrunnelsen holder, og overstyr når den ikke gjør det.',
  },
};

/** Konklusjon (FR-27). */
export const CONCLUSION = {
  none: 'Du bommet ikke på noen læringsmål.',
  next: 'Neste gang:',
  ranOut: 'Reserven tok slutt før bygget var ferdig.',
} as const;

const COUNT_WORD = ['', 'ett', 'to', 'tre', 'fire'] as const;

/** "a", "a og b", "a, b og c". */
const list = (items: readonly string[]) =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} og ${items[items.length - 1]}`;

/**
 * R1 F9 (Oskar 2026-12-11): the approved plan's finish week (incl. the reserve, as Resultat shows it) against the
 * week the building was finished, so a run that met the target but not the plan does not read as good.
 */
export const planAgainstActual = (plan: number, final: number) =>
  plan === final
    ? `Bygget ble ferdig ${formatWeek(final)}, som planen din sa.`
    : `Planen din sa ferdig ${formatWeek(plan)}, bygget ble ferdig ${formatWeek(final)}.`;

/**
 * The conclusion's main text, 3–4 sentences: the bands, the plan's week against the finish week (R1 F9),
 * exactly the missed goals (or that none was missed), and, when the reserve ran out on the final result, that it did.
 */
export function conclusionSentences(
  bands: { readonly cost: Band; readonly week: Band },
  goals: readonly Goal[],
  weeks: { readonly plan: number; readonly final: number },
): string[] {
  const missed = goals.filter(g => g.missed);
  const result = `Du endte ${BAND_NAME[bands.cost]} på kostnad og ${BAND_NAME[bands.week]} på tid.`;
  const plan = planAgainstActual(weeks.plan, weeks.final);
  const goalLine = missed.length
    ? `Du bommet på ${COUNT_WORD[missed.length]} læringsmål: ${list(missed.map(g => GOAL_TEXT[g.id].inline))}.`
    : CONCLUSION.none;
  const ranOut = goals.some(g => g.id === 'risk' && g.ranOut);
  return ranOut ? [result, plan, goalLine, CONCLUSION.ranOut] : [result, plan, goalLine];
}
