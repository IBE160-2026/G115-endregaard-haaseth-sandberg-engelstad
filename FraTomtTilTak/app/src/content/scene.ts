// Student-facing text for the 3D card (AD-16, story 2.4). Norwegian, "du", no exclamation marks.
// The text alternative says everything the picture shows, so status is never colour alone.
// It takes plain values, so content does not import ui (spine arrows).

import type { Part, System } from '../engine/data/params';
import { formatInt } from './format';
import { PART_NAME } from './schedule';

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
  return `Uke ${p.week}: ${PROGRESS_SUBJECT[p.step]} er ${p.percent} % ferdig, ${progressWhat(p, floors)}.${crew}${event}`;
}

/** What happens on the plot in a week of a part, e.g. "5 av 7 etasjer reist" (story 4.10). */
export function progressWhat(p: SceneProgress, floors: number): string {
  const what: Record<Part, string> = {
    permit: 'tomta venter på byggestart',
    ground: p.ground === 'foundation' ? 'fundamentet og grunnplata støpes' : 'byggegropen graves',
    frame: `${p.skeleton} av ${floors} etasjer reist`,
    envelope: `fasaden lukker ${p.closed} av ${floors} etasjer`,
    interior: 'rommene får lys og innredning',
    handover: 'bygget gjøres klart til overlevering',
  };
  return p.step === 'finished' ? 'bygget er ferdig og overlevert' : what[p.step];
}

// ── R1 follow-ups F3 and F4 (Trond, 2026-12-11): the activity caption, the labels and the view's help ──────────

/** The machines at work on the plot this week, as the caption names them. */
export interface SceneMachines {
  readonly excavator: boolean;
  readonly crane: boolean;
  /** The concrete pump stands by the frame (story 4.11). */
  readonly pump: boolean;
}

const MACHINE_WORD = { excavator: 'gravemaskin', crane: 'tårnkran', pump: 'betongpumpe' } as const;

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "a", "a og b", "a, b og c". */
const listed = (words: readonly string[]) =>
  words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} og ${words[words.length - 1]}`;

/**
 * F3: the caption on the 3D card in stage 2. `title` names the week and the part being built; `detail` says what
 * happens, the machines at work and the workers, or that the building waits at an event. Shown on the card and hidden
 * from screen readers, which read the same in the text alternative.
 */
export function activityCaption(
  p: SceneProgress,
  floors: number,
  machines: SceneMachines,
  workers: number,
): { title: string; detail: string } {
  if (p.step === 'finished') return { title: `Uke ${p.week} · Ferdig`, detail: 'Bygget er overlevert.' };
  const title = `Uke ${p.week} · ${PART_NAME[p.step]} ${p.percent} %`;
  if (p.event) return { title, detail: `Står stille: ${p.event}` };
  const at = (Object.keys(MACHINE_WORD) as (keyof SceneMachines)[]).filter(k => machines[k]).map(k => MACHINE_WORD[k]);
  const parts = [capital(progressWhat(p, floors))];
  if (at.length) parts.push(capital(listed(at)));
  if (workers > 0) parts.push(`${workers} ${workers === 1 ? 'arbeider' : 'arbeidere'}`);
  return { title, detail: parts.join(' · ') };
}

/** What the student can click on the site to have it named. */
export type PickKind =
  | 'building'
  | 'crane'
  | 'excavator'
  | 'pump'
  | 'tipper'
  | 'mixer'
  | 'flatbed'
  | 'workers'
  | 'speaker'
  | 'scaffold'
  | 'hut'
  | 'fence'
  | 'yard';

/** F4: each part's name and what it does on the site; `building`, `workers` and `speaker` get theirs from the week. */
export const PICK_LABEL: Record<
  Exclude<PickKind, 'building' | 'workers' | 'speaker'>,
  { readonly name: string; readonly does: string }
> = {
  crane: { name: 'Tårnkran', does: 'Løfter armering, forskaling og elementer opp til etasjen som bygges.' },
  excavator: { name: 'Gravemaskin', does: 'Graver ut byggegropen og laster massene på lastebilene.' },
  pump: { name: 'Betongpumpe', does: 'Pumper betongen opp til dekket som støpes.' },
  tipper: { name: 'Tippbil', does: 'Kjører bort massene fra byggegropen.' },
  mixer: { name: 'Betongbil', does: 'Kommer med fersk betong til pumpa.' },
  flatbed: { name: 'Lastebil', does: 'Leverer fasadeelementer og materialer til riggområdet.' },
  scaffold: { name: 'Stillas', does: 'Gir arbeiderne trygg tilgang til fasaden mens den bygges.' },
  hut: { name: 'Brakkerigg', does: 'Kontor og spisebrakke for anleggsledelsen og arbeiderne.' },
  fence: { name: 'Byggegjerde', does: 'Stenger plassen av, så ingen uvedkommende kommer inn.' },
  yard: { name: 'Riggområde', does: 'Her ligger materialene før de løftes på plass.' },
};

/** What a label needs to know about the week. */
export interface PickContext {
  readonly progress: SceneProgress;
  readonly floors: number;
  readonly workers: number;
  /** Who calls out the event the run waits at, if anyone. */
  readonly speaker?: string;
}

/** F4: the label for a part the student clicked: its name and what it does now. */
export function pickText(kind: PickKind, c: PickContext): { name: string; does: string } {
  if (kind === 'building') return { name: 'Bygget', does: `${capital(progressWhat(c.progress, c.floors))}.` };
  if (kind === 'workers') {
    const step = c.progress.step;
    const on = step === 'finished' || step === 'permit' ? '' : ` De jobber med ${PROGRESS_SUBJECT[step]}.`;
    return { name: 'Arbeidslaget', does: `${workersSentence(c.workers)}${on}` };
  }
  if (kind === 'speaker') {
    return { name: c.speaker ?? 'Den som melder fra', does: 'Melder fra om hendelsen byggingen venter på.' };
  }
  return { ...PICK_LABEL[kind] };
}

/** F4: the overview's controls in stage 2, beside story 4.12's walking button. */
export const VIEW = {
  reset: 'Tilbakestill visning',
  help: 'Dra eller bruk pilene for å snu, rull eller + og − for å zoome. Klikk på noe, eller trykk Enter, for å se hva det er.',
  stage: 'Byggeplassen i 3D',
  /** Read when the view goes back to the swaying overview. */
  wasReset: 'Visningen er tilbake i oversikten.',
} as const;

/** F3: the tag on the frame around the part being built, e.g. "Nå: Råbygg". */
export const nowTag = (step: Part) => `Nå: ${PART_NAME[step]}`;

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
  /** The large button on the 3D view itself, so the student sees that walking is possible. */
  cta: 'Gå rundt på byggeplassen',
  stop: 'Tilbake til oversikt',
  help: 'W og S eller pil opp og ned for å gå, A og D til siden, Q og E eller pil venstre og høyre for å snu, Shift for å løpe. Dra for å se deg rundt. Mellomrom setter byggingen på pause. Esc går tilbake.',
  walking: 'Du står i døra til brakka og kan gå rundt på plassen.',
  overview: 'Tilbake til oversikten over byggeplassen.',
  /**
   * R3 follow-up F15: the 3D view runs on its lowest quality step, where walking is off. The buttons then show
   * disabled, with this line as the reason.
   */
  blocked:
    'Gåturen er slått av fordi 3D-bildet går på laveste kvalitet, som brukes når maskinen tegner det for sakte. Oversikten virker som før.',
  /** Walking ended by itself: the quality dropped, or the building was handed over. */
  ended: 'Gåturen er avsluttet, og kortet viser oversikten igjen.',
  stage: 'Byggeplassen sett fra der du står',
} as const;
