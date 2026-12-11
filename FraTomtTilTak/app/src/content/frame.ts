// Student-facing text for the app frame (AD-16). Norwegian, "du", no exclamation marks.
// Wording from EXPERIENCE.md (Persistent frame, Accessibility, Platform).

import type { Step } from '../engine/playthrough';
import type { Band } from '../engine/targets';

export const PROJECT_NAME = 'Kontorbygg, Oslo sentrum';

export const STAGE_LABEL = 'Stadium 1 av 3: Planlegging';

/** Key-figure cards in the top bar, stage 1. */
export const KEY_FIGURES = {
  budget: 'Budsjett (plan / mål)',
  finish: 'Ferdigstillelse (plan / mål)',
  risk: 'Risikoeksponering',
} as const;

export type KeyFigureId = keyof typeof KEY_FIGURES;

/** The stage 1 steps in the step rail, in order. */
export const STEPS = {
  oppdrag: 'Oppdrag',
  konsept: 'Konsept',
  tidsplan: 'Tidsplan',
  risiko: 'Risiko og reserve',
  leggFrem: 'Legg frem',
} as const satisfies Record<Step, string>;

export type StepId = Step;

/** The decision-log button in the top bar. */
export const DECISION_LOG = 'Beslutningslogg';

export const SKIP_TO_ADVISER = 'Gå til Rådgiver';

/** Accessible names for the frame's regions. */
export const ZONES = {
  topBar: 'Nøkkeltall',
  stepRail: 'Steg i planleggingen',
  form: 'Skjema',
  view3d: '3D-visning',
  gantt: 'Tidsplan som Gantt-diagram',
  consequence: 'Konsekvenser',
  adviser: 'Rådgiver',
} as const;

export const DESKTOP_NOTICE = 'Fra tomt til tak er laget for PC. Gjør vinduet bredere eller bruk en datamaskin.';
/** The desktop notice's region name, so the notice sits in a landmark of its own (axe `region`). */
export const DESKTOP_NOTICE_LABEL = 'Skjermbredde';

/** Shown in place of a figure that does not exist yet. */
export const EMPTY_VALUE = '–';

/** A key figure with its target, e.g. "– / uke 67" (plan / mål). */
export const withTarget = (value: string, target: string) => `${value} / ${target}`;

/** Read out after a done step's label in the step rail; the check mark alone is not enough. */
export const DONE_STEP = 'ferdig';

/** R29 result bands as the student reads them; never pass or fail wording. */
export const BAND_NAME: Record<Band, string> = { on: 'På mål', slightly: 'Litt over', clearly: 'Klart over' };

/** The top bar's warning count, e.g. "1 varsel", "2 varsler"; empty when there are none. */
export const warningCount = (n: number) => (n === 0 ? '' : n === 1 ? '1 varsel' : `${n} varsler`);
