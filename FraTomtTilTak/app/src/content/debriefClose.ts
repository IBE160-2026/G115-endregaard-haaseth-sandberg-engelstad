// Student-facing text for the debrief's sections 5–8 (story 5.6, FR-25–FR-28): Risikoer, Din vei mot
// AI-veien, AI-tillit and Konklusjon. Norwegian, "du", facts not blame, bands only, no exclamation marks
// (UX-DR29). The empty sentences are EXPERIENCE.md's; goal names and advice are the UX mockup's (§4.10 order).

import { params } from '../engine/data/params';
import type { Goal, GoalId } from '../engine/debrief/goals';
import type { EventRow } from '../engine/debrief/types';
import type { Band } from '../engine/targets';
import { NO_RESERVE } from './debrief';
import { LOG_TEXT } from './decisionLog';
import { AI_OWN_PLAN } from './execution';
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

/** Din vei mot AI-veien (FR-26): the two final results side by side; AI-veien is the opponent's own plan (F7). */
export const AI_PATH = {
  intro: `Din vei er planen din med valgene dine. ${AI_OWN_PLAN}`,
  /** Round 2 (exp): what the AI planned and chose, so the debrief shows its decisions, not only its totals. */
  plan: (week: number, cost: number) => `AI-ens plan: ferdig ${formatWeek(week)} til ${formatNokAsMnok(cost)}.`,
  choicesTitle: 'AI-ens valg ved hendelsene',
  noEvents: 'AI-en møtte ingen hendelser som krevde et valg.',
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
  /** Round 3 (exp): the lead-in of the estimating advice when no learning goal was missed on time. */
  estimates: 'Anslag.',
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
export const planAgainstActual = (plan: number, final: number, reserveWeeks = 0) =>
  plan === final
    ? `Bygget ble ferdig ${formatWeek(final)}, som planen din sa.`
    : reserveWeeks > 0
      ? `Planen din sa ferdig ${formatWeek(plan)} med tidsreserven, bygget ble ferdig ${formatWeek(final)}.`
      : `Planen din sa ferdig ${formatWeek(plan)}, bygget ble ferdig ${formatWeek(final)}.`;

/**
 * Round 2 (exp): a plan gap counts as large when the building finished at least S43's week limit (3 weeks, the
 * limit under which R30 calls an impact small) after the plan's week.
 */
export const PLAN_GAP_LARGE_WEEKS = params.S43.value.delay / 10;
export const planGapLarge = (plan: number, final: number) => final - plan >= PLAN_GAP_LARGE_WEEKS;

/**
 * Round 2 (exp): the "Neste gang" advice for a large plan gap. There is no learning goal for estimating (R28 has
 * four), so it hangs on the closest one, "Tid koster penger" (time), when that goal is missed, and otherwise
 * stands alone under CONCLUSION.estimates (round 3). Round 3 also gives it only when an approved estimate was well
 * below its reference (DebriefView.estimateBelowReference), and words it so it does not repeat "Sammenlign".
 */
export const PLAN_NEXT =
  'Hold anslagene opp mot Rådgivers referanser før du godkjenner planen. Et anslag langt under referansen holder sjelden.';

/** The conclusion's figures beside the bands and goals: the plan's and the final week, and the plan's reserve. */
export interface ConclusionWeeks {
  readonly plan: number;
  readonly final: number;
  /** The time reserve inside `plan`, in weeks. */
  readonly reserveWeeks?: number;
  /** The cost reserve (R13), NOK; 0 means the student set none aside. */
  readonly reserveCost?: number;
}

/**
 * The conclusion's main text, 3–4 sentences: the bands, the plan's week against the finish week (R1 F9),
 * exactly the missed goals (or that none was missed), and, when the reserve ran out on the final result, that it did
 * (or, with no reserve at all, that none was set aside). When the plan gap is large the plan sentence comes first.
 */
export function conclusionSentences(
  bands: { readonly cost: Band; readonly week: Band },
  goals: readonly Goal[],
  weeks: ConclusionWeeks,
): string[] {
  const missed = goals.filter(g => g.missed);
  // Inside a sentence the band names are lowercase; the badges keep their capital.
  // Round 3 (exp): "på mål på tid" read clumsily, so the on-target band reads "innenfor målet" here.
  const band = (b: Band) => (b === 'on' ? 'innenfor målet' : BAND_NAME[b].toLowerCase());
  // Playtest of 97cc61f: the same band on both is said once.
  const result =
    bands.cost === bands.week
      ? `Du endte ${band(bands.cost)} både på kostnad og tid.`
      : `Du endte ${band(bands.cost)} på kostnad og ${band(bands.week)} på tid.`;
  const plan = planAgainstActual(weeks.plan, weeks.final, weeks.reserveWeeks ?? 0);
  const goalLine = missed.length
    ? `Du bommet på ${COUNT_WORD[missed.length]} læringsmål: ${list(missed.map(g => GOAL_TEXT[g.id].inline))}.`
    : CONCLUSION.none;
  const first = planGapLarge(weeks.plan, weeks.final) ? [plan, result] : [result, plan];
  const ranOut = goals.some(g => g.id === 'risk' && g.ranOut);
  if (!ranOut) return [...first, goalLine];
  return [...first, goalLine, weeks.reserveCost === 0 ? NO_RESERVE : CONCLUSION.ranOut];
}
