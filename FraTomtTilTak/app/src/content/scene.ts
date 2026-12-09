// Student-facing text for the 3D card (AD-16, story 2.4). Norwegian, "du", no exclamation marks.
// The text alternative says everything the picture shows, so status is never colour alone.
// It takes plain values, so content does not import ui (spine arrows).

import type { Part, System } from '../engine/data/params';
import { formatInt } from './format';

/** What the text needs to know about the card's state (a subset of ui/scene's SceneState). */
export type SceneText =
  | {
      readonly kind: 'building';
      /** Story 2.14: an outline of the floors until a system is chosen, then the material. */
      readonly look: 'outline' | 'material';
      readonly floors: number;
      readonly system: System;
      readonly footprintM2: number;
      readonly plotM2: number;
      readonly heightM: number;
      readonly heightLimitM: number;
      readonly floorsOverLimit: number;
      /** Story 4.10: how far the building has come in stage 2; absent in stage 1. */
      readonly progress?: SceneProgress;
      /** Story 4.11: workers on the plot in stage 2. */
      readonly workers?: number;
    }
  | { readonly kind: 'empty'; readonly plotM2: number; readonly heightLimitM: number };

/** What the progress sentence needs (a subset of ui/scene's BuildProgress). */
export interface SceneProgress {
  readonly week: number;
  readonly step: Part | 'finished';
  readonly percent: number;
  readonly ground: 'none' | 'pit' | 'foundation';
  readonly skeleton: number;
  readonly closed: number;
  readonly event: string | null;
}

/** Each part as the subject of the progress sentence ("råbygget er 60 % ferdig"). */
export const PROGRESS_SUBJECT: Record<Part, string> = {
  permit: 'prosjektering og tillatelse',
  ground: 'grunnarbeidet',
  frame: 'råbygget',
  envelope: 'tett bygg',
  interior: 'teknikk og innredning',
  handover: 'overleveringen',
};

/** Story 4.11: the workers on the plot, e.g. "36 arbeidere på plassen." */
export const workersSentence = (n: number) => `${n} ${n === 1 ? 'arbeider' : 'arbeidere'} på plassen.`;

/**
 * Story 4.10: the first sentence of the text in stage 2, e.g. "Uke 34: råbygget er 60 % ferdig, 5 av 7 etasjer reist."
 * Story 4.11 adds the workers on the plot when there are any.
 */
export function progressSentence(p: SceneProgress, floors: number, workers = 0): string {
  const crew = workers > 0 ? ` ${workersSentence(workers)}` : '';
  const event = p.event ? ` Byggingen står stille: ${p.event}.` : '';
  if (p.step === 'finished') return `Uke ${p.week}: bygget er ferdig og overlevert.${crew}${event}`;
  const what: Record<Part, string> = {
    permit: 'tomta venter på byggestart',
    ground: p.ground === 'foundation' ? 'fundamentet og grunnplata støpes' : 'byggegropen graves',
    frame: `${p.skeleton} av ${floors} etasjer reist`,
    envelope: `fasaden lukker ${p.closed} av ${floors} etasjer`,
    interior: 'rommene får lys og innredning',
    handover: 'bygget gjøres klart til overlevering',
  };
  return `Uke ${p.week}: ${PROGRESS_SUBJECT[p.step]} er ${p.percent} % ferdig, ${what[p.step]}.${crew}${event}`;
}

/** The structural system as a short word (header) and in a sentence ("i …"). */
export const SYSTEM_WORD: Record<System, { short: string; inSentence: string }> = {
  cast: { short: 'plasstøpt betong', inSentence: 'i plasstøpt betong' },
  precast: { short: 'prefab betong', inSentence: 'i prefab betong' },
  steel: { short: 'stål', inSentence: 'i stål' },
  clt: { short: 'massivtre', inSentence: 'i massivtre' },
};

export const EMPTY_HEADER = 'Tom tomt';
/** The outline look (story 2.14) in the header, where the system would stand. */
export const OUTLINE_WORD = 'omriss';
export const OVER_LIMIT_BADGE = 'Over grensen';
export const LOADING = 'Laster 3D-visningen …';
export const FALLBACK_NOTE = 'Tegning: 3D-visning er ikke tilgjengelig på denne maskinen.';

const floorsWord = (n: number) => (n === 1 ? '1 etasje' : `${n} etasjer`);

/** Where the site lies (story 2.12): one short clause, so the text stays about the building. */
export const SETTING = 'i et bykvartal ved en gate';

/** The card header, e.g. "7 etasjer · stål · fotavtrykk 329 m²". */
export function sceneHeader(s: SceneText): string {
  if (s.kind === 'empty') return EMPTY_HEADER;
  const look = s.look === 'outline' ? OUTLINE_WORD : SYSTEM_WORD[s.system].short;
  return `${floorsWord(s.floors)} · ${look} · fotavtrykk ${formatInt(s.footprintM2)} m²`;
}

/** The card footer with the measures, e.g. "Høyde 28 m · grense 28 m · tomt 548 m²". */
export function sceneFooter(s: SceneText): string {
  if (s.kind === 'empty') return `Tomt ${formatInt(s.plotM2)} m² · grense ${s.heightLimitM} m`;
  return `Høyde ${s.heightM} m · grense ${s.heightLimitM} m · tomt ${formatInt(s.plotM2)} m²`;
}

/** The text alternative: the whole picture in one or two sentences. */
export function describeScene(s: SceneText): string {
  if (s.kind === 'empty') return `Tom tomt på ${formatInt(s.plotM2)} m² ${SETTING}. Høydegrense ${s.heightLimitM} m.`;
  const plot = `på en tomt på ${formatInt(s.plotM2)} m² ${SETTING}. Høydegrense ${s.heightLimitM} m.`;
  const base =
    s.look === 'outline'
      ? `Omriss av ${floorsWord(s.floors)}, ${s.heightM} m høyt, ${plot}`
      : `${floorsWord(s.floors)} ${SYSTEM_WORD[s.system].inSentence}, ${s.heightM} m høyt, ` +
        `fotavtrykk ${formatInt(s.footprintM2)} m² ${plot}`;
  const full = s.floorsOverLimit > 0 ? `${base} ${floorsWord(s.floorsOverLimit)} over grensen.` : base;
  return s.progress ? `${progressSentence(s.progress, s.floors, s.workers)} ${full}` : full;
}

/**
 * Story 4.12: the meetings in the site hut, and walking on the site in stage 2. The hut line is added to the
 * text alternative in the meetings; the walking status is read when walking starts and ends.
 */
export const WALK = {
  hut: 'Møtet holdes i brakka: byggherren og Rådgiver sitter ved bordet.',
  start: 'Gå rundt på plassen',
  stop: 'Tilbake til oversikt',
  help: 'W og S eller pil opp og ned for å gå, A og D til siden, Q og E eller pil venstre og høyre for å snu, Shift for å løpe. Dra for å se deg rundt. Esc går tilbake.',
  walking: 'Du står i døra til brakka og kan gå rundt på plassen.',
  overview: 'Tilbake til oversikten over byggeplassen.',
  /** Walking ended by itself: the quality dropped, or the building was handed over. */
  ended: 'Gåturen er avsluttet, og kortet viser oversikten igjen.',
  stage: 'Byggeplassen sett fra der du står',
} as const;
