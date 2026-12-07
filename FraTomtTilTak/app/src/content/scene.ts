// Student-facing text for the 3D card (AD-16, story 2.4). Norwegian, "du", no exclamation marks.
// The text alternative says everything the picture shows, so status is never colour alone.
// It takes plain values, so content does not import ui (spine arrows).

import type { System } from '../engine/data/params';
import { formatInt } from './format';

/** What the text needs to know about the card's state (a subset of ui/scene's SceneState). */
export type SceneText =
  | {
      readonly kind: 'building';
      readonly floors: number;
      readonly system: System;
      readonly footprintM2: number;
      readonly plotM2: number;
      readonly heightM: number;
      readonly heightLimitM: number;
      readonly floorsOverLimit: number;
    }
  | { readonly kind: 'empty'; readonly plotM2: number; readonly heightLimitM: number };

/** The structural system as a short word (header) and in a sentence ("i …"). */
export const SYSTEM_WORD: Record<System, { short: string; inSentence: string }> = {
  cast: { short: 'plasstøpt betong', inSentence: 'i plasstøpt betong' },
  precast: { short: 'prefab betong', inSentence: 'i prefab betong' },
  steel: { short: 'stål', inSentence: 'i stål' },
  clt: { short: 'massivtre', inSentence: 'i massivtre' },
};

export const EMPTY_HEADER = 'Tom tomt';
export const OVER_LIMIT_BADGE = 'Over grensen';
export const LOADING = 'Laster 3D-visningen …';
export const FALLBACK_NOTE = 'Tegning: 3D-visning er ikke tilgjengelig på denne maskinen.';

const floorsWord = (n: number) => (n === 1 ? '1 etasje' : `${n} etasjer`);

/** Where the site lies (story 2.12): one short clause, so the text stays about the building. */
export const SETTING = 'i et bykvartal ved en gate';

/** The card header, e.g. "7 etasjer · stål · fotavtrykk 329 m²". */
export function sceneHeader(s: SceneText): string {
  if (s.kind === 'empty') return EMPTY_HEADER;
  return `${floorsWord(s.floors)} · ${SYSTEM_WORD[s.system].short} · fotavtrykk ${formatInt(s.footprintM2)} m²`;
}

/** The card footer with the measures, e.g. "Høyde 28 m · grense 28 m · tomt 548 m²". */
export function sceneFooter(s: SceneText): string {
  if (s.kind === 'empty') return `Tomt ${formatInt(s.plotM2)} m² · grense ${s.heightLimitM} m`;
  return `Høyde ${s.heightM} m · grense ${s.heightLimitM} m · tomt ${formatInt(s.plotM2)} m²`;
}

/** The text alternative: the whole picture in one or two sentences. */
export function describeScene(s: SceneText): string {
  if (s.kind === 'empty') return `Tom tomt på ${formatInt(s.plotM2)} m² ${SETTING}. Høydegrense ${s.heightLimitM} m.`;
  const base =
    `${floorsWord(s.floors)} ${SYSTEM_WORD[s.system].inSentence}, ${s.heightM} m høyt, ` +
    `fotavtrykk ${formatInt(s.footprintM2)} m² på en tomt på ${formatInt(s.plotM2)} m² ${SETTING}. ` +
    `Høydegrense ${s.heightLimitM} m.`;
  return s.floorsOverLimit > 0 ? `${base} ${floorsWord(s.floorsOverLimit)} over grensen.` : base;
}
