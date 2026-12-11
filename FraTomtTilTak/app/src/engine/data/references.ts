// The real projects the adviser may cite (AD-5, addendum §2), and only those.
// Figures are the addendum's; publisher and year come from research [R2] §A1 and its source
// appendix. A figure the sources do not give is left out, never guessed: HasleTre has no
// published duration, so the adviser cites its size and system only (research §D).

import type { Part, System } from './params';

/** `reported` is an actual from a finished project; `planned` is a schedule that has not been proven. */
export type FigureKind = 'reported' | 'planned';

/** A frame time per floor from one project, with the floor size it was measured on and its own source. */
export interface FrameFigure {
  /** Tenths of a week per floor. */
  readonly weeksPerFloor: number;
  /** The project's floor size in m², so the adviser can set it beside the student's (research §D.3). */
  readonly floorAreaM2: number;
  readonly kind: FigureKind;
  readonly source: string;
  readonly year: number;
}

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
  /** Frame time per floor, where a source gives it: what the R9 warning cites for a frame (B1). */
  readonly frame?: FrameFigure;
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
    // Frame Jan–Jun 2024: about 3 weeks per ~1,400 m² floor (research [R2] §A1, source [10]).
    frame: { weeksPerFloor: 30, floorAreaM2: 1_400, kind: 'reported', source: 'Byggeindustrien', year: 2025 },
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
    // Planned 2.5 weeks per ~960 m² floor; it took somewhat longer (research [R2] §A1, source [1]).
    frame: { weeksPerFloor: 25, floorAreaM2: 960, kind: 'planned', source: 'TU', year: 2018 },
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

/**
 * Sources the R9 warning cites that are not listed projects (addendum §2, B1). No finished cast-in-place
 * office of this size has a published time, so cast-in-place gets a generic figure; the permit is a law.
 */
export interface GenericSource {
  /** Publisher. */
  readonly source: string;
  /** Publication year; absent for a law, which is cited by its section. */
  readonly year?: number;
  /** What it backs, for the record. */
  readonly use: string;
  /** How many times as long a cast-in-place frame takes as a timber one (TU 2015 only). */
  readonly castToTimber?: number;
}

export const genericSources = {
  // Teknisk Ukeblad (tu.no), 2015-11-02, on Moholt 50|50 (research [R2] §A1, coverage by structural system).
  'tu-2015': {
    source: 'TU',
    year: 2015,
    use: 'Cast-in-place concrete frames take about twice as long as timber',
    castToTimber: 2,
  },
  // Oslo kommune: statutory processing time for a framework permit (research [R2] §A3, source [14]).
  'pbl-21-7': { source: 'Oslo kommune', use: 'Statutory 12-week processing time for a framework permit' },
} as const satisfies Record<string, GenericSource>;

export type GenericSourceId = keyof typeof genericSources;

/** What an R9 warning cites: a listed project with a figure for the part, or a generic source. */
export type ScheduleSourceId = 'elvebredden' | 'valle-wood' | GenericSourceId;

/**
 * The source behind a part's reference duration (B1; Oskar's option A of 2026-12-11, the same sources as
 * story 3.10): the permit is the law, the shares are Elvebredden's, and the frame is Elvebredden for steel
 * and precast, Valle Wood for CLT and the generic TU figure for cast-in-place.
 */
export function scheduleSource(part: Part, system: System): ScheduleSourceId {
  if (part === 'permit') return 'pbl-21-7';
  if (part !== 'frame') return 'elvebredden';
  switch (system) {
    case 'steel':
    case 'precast':
      return 'elvebredden';
    case 'clt':
      return 'valle-wood';
    case 'cast':
      return 'tu-2015';
  }
}
