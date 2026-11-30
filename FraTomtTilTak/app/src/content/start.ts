// Student-facing text for the start screen (AD-16). Norwegian, "du", no exclamation marks.

import type { Difficulty } from '../engine/playthrough';

export const START = {
  title: 'Fra tomt til tak',
  premise: 'Du er prosjektleder for et nytt kontorbygg i Oslo. Planlegg det, bygg det og se hva valgene dine kostet.',
  difficultyLegend: 'Vanskelighetsgrad',
  start: 'Start ny gjennomspilling',
} as const;

/** The difficulty choices, in the order they are shown. */
export const DIFFICULTIES = {
  easy: 'Lett',
  medium: 'Middels',
  hard: 'Vanskelig',
} as const satisfies Record<Difficulty, string>;

/** The difficulty that is checked when the start screen opens. */
export const DEFAULT_DIFFICULTY: Difficulty = 'medium';
