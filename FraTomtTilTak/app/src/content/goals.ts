// Student-facing text for the four learning goals (R28, PRD §4.10), shared by the start and the end: the
// site-office meeting and the top bar's "Læringsmål" show them (R1 follow-up F11), and the debrief's
// conclusion names them (story 5.6, content/debriefClose.ts). Norwegian, "du", no exclamation marks.

import { params } from '../engine/data/params';
import type { GoalId } from '../engine/debrief/goals';
import { formatNokAsMnok } from './format';

/** R28's order, as the debrief lists them. */
export const GOAL_ORDER: readonly GoalId[] = ['time', 'resources', 'risk', 'ai'];

/** Each goal: its name as a heading, its name inside a sentence, and what the student practises. */
export const LEARNING_GOALS: Record<
  GoalId,
  { readonly name: string; readonly inline: string; readonly practise: string }
> = {
  time: {
    name: 'Tid koster penger',
    inline: 'tid koster penger',
    // The same S14 figure as the debrief's advice for this goal.
    practise: `Hver uke på byggeplassen koster ${formatNokAsMnok(params.S14.value)} i rigg og drift. Du veier en forsinkelse mot prisen for å hente den inn.`,
  },
  resources: {
    name: 'Ressurser har grenser',
    inline: 'ressurser har grenser',
    practise: 'Overtid og innleie har en pris og en grense. Du velger hvordan du henter inn tid når hendelsene kommer.',
  },
  risk: {
    name: 'Risiko kan styres',
    inline: 'risiko kan styres',
    practise: 'Du velger tiltak for de kjente risikoene ut fra forventet kostnad, og setter av nok reserve.',
  },
  ai: {
    name: 'AI-råd bør veies',
    inline: 'AI-råd bør veies',
    practise:
      'Rådgiver har ikke alltid rett. Du følger rådet når begrunnelsen holder, og overstyrer når den ikke gjør det.',
  },
};

/** The goals block in the meeting and the top bar's dialog. */
export const GOALS = {
  /** The top-bar button. */
  button: 'Læringsmål',
  title: 'Dette øver du på',
  intro: 'Spillet ser på fire læringsmål. Til slutt viser konklusjonen hvilke av dem du bommet på.',
  /** Under the goals in the meeting: where to find them again. */
  later: 'Du finner dem igjen under «Læringsmål» øverst.',
  close: 'Lukk',
} as const;
