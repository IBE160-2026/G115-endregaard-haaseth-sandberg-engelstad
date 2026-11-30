// The real projects the adviser may cite (AD-5, addendum §2), and only those.
// Figures are the addendum's; publisher and year come from research [R2] §A1 and its source
// appendix. A figure the sources do not give is left out, never guessed: HasleTre has no
// published duration, so the adviser cites its size and system only (research §D).

import type { System } from './params';

/** `reported` is an actual from a finished project; `planned` is a schedule that has not been proven. */
export type FigureKind = 'reported' | 'planned';

export interface Reference {
  readonly id: string;
  readonly name: string;
  readonly place: string;
  /** Floor area in m², as the addendum gives it (BRA for Statens hus, gross for the rest). */
  readonly areaM2: number;
  readonly floors?: number;
  /** The structural system in the game's terms; absent when the source does not say. */
  readonly system?: System;
  /** Construction time in whole months, with whether it is reported or planned. */
  readonly durationMonths?: number;
  readonly durationKind?: FigureKind;
  /** Frame time in tenths of a week per floor, where a source gives it. */
  readonly frameWeeksPerFloor?: number;
  /** What the addendum says the project is used for. */
  readonly use: string;
  /** Publisher of the main source, and the year it was published. */
  readonly source: string;
  readonly year: number;
}

export const references: readonly Reference[] = [
  {
    id: 'statens-hus-nordfjordeid',
    name: 'Statens hus Nordfjordeid',
    place: 'Nordfjordeid',
    areaM2: 1_880,
    floors: 3,
    system: 'steel',
    durationMonths: 11,
    durationKind: 'reported',
    use: 'Best comparable for the whole project',
    source: 'Byggeindustrien',
    year: 2025,
  },
  {
    id: 'elvebredden',
    name: 'Elvebredden',
    place: 'Kongsvinger',
    areaM2: 11_000,
    floors: 7,
    system: 'steel',
    durationMonths: 24,
    durationKind: 'reported',
    frameWeeksPerFloor: 30,
    use: 'Frame time; phase shares',
    source: 'Byggeindustrien',
    year: 2025,
  },
  {
    id: 'valle-wood',
    name: 'Valle Wood',
    place: 'Oslo',
    areaM2: 6_700,
    floors: 7,
    system: 'clt',
    durationMonths: 24,
    durationKind: 'reported',
    use: 'Timber frame; estimate overrun',
    // Completion from NCC's 2019 release; size, floors and the overrun from Teknisk Ukeblad (2018).
    source: 'NCC',
    year: 2019,
  },
  {
    id: 'hasletre',
    name: 'HasleTre',
    place: 'Oslo',
    areaM2: 2_655,
    floors: 5,
    system: 'clt',
    use: 'Size and system only',
    source: 'v2com (Oslotre press kit)',
    year: 2023,
  },
  {
    id: 'lumber-5',
    name: 'Lumber 5',
    place: 'Kristiansand',
    areaM2: 6_600,
    floors: 7,
    system: 'clt',
    durationMonths: 16,
    durationKind: 'planned',
    use: 'Timber, total time (planned)',
    source: 'Veidekke',
    year: 2025,
  },
  {
    id: 'youngs-gate-2-4',
    name: 'Youngs gate 2–4',
    place: 'Oslo',
    areaM2: 2_700,
    durationMonths: 21,
    durationKind: 'planned',
    use: 'Upper anchor for the central site (planned, not actual)',
    source: 'Norsk Byggedata',
    year: 2025,
  },
];
