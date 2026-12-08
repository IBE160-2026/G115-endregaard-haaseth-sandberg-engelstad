// Student-facing text for the walk-around prototype (story 4.12, prototype on its own page). Norwegian,
// "du", numbers first, no exclamation marks, also in what the workers call out (the house rules of AD-16).

import type { Part } from '../engine/data/params';
import { formatInt, formatNokAsMnok, formatWeek, formatWeeks } from './format';
import { PART_NAME } from './schedule';

export const WALK = {
  title: 'Byggeplassen',
  badge: 'Prototype · story 4.12',
  loading: 'Laster byggeplassen …',
  failed: 'Byggeplassen kan ikke vises i 3D på denne maskinen.',
  /** The keys, shown in the help strip and read by screen readers. */
  keys: 'Gå: WASD eller piltaster · Snu: mus, Q og E · Løp: Shift · Pause: mellomrom · Fart: 1, 2, 3',
  lookHint: 'Klikk i bildet for å se deg rundt med musa. Esc slipper musa.',
  pause: 'Pause',
  resume: 'Fortsett',
  speed: 'Fart',
  /** Where the student stands, for the status line. */
  inHut: 'Du står i brakka.',
  onGround: 'Du står på byggeplassen.',
  inPit: 'Du står ved byggegropen.',
  onFloor: (floor: number) => `Du står i ${floor}. etasje.`,
  onStairs: 'Du går i trappa.',
  workers: (n: number) => `${formatInt(n)} arbeidere på plassen`,
  week: (week: number) => formatWeek(week).replace('uke', 'Uke'),
  board: 'Fremdriftsplan',
  /** The wind meter in the bar, and a warning from 15 m/s (cranes stop at about 20). */
  wind: (ms: number) => `Vind ${formatInt(ms)} m/s`,
  windHigh: 'Sterk vind',
  waiting: 'Arbeidet står stille',
  part: (part: Part | 'done') => (part === 'done' ? 'Ferdig' : PART_NAME[part]),
} as const;

/** The start meeting in the site hut, before the clock runs. */
export const START_MEETING = {
  heading: 'Oppstartsmøte i brakka',
  lines: (floors: number, weeks: number) => [
    `Anleggslederen: Velkommen. Vi skal bygge ${floors} etasjer i plasstøpt betong, og planen er ${formatWeeks(weeks)} fra byggestart til overlevering.`,
    'Gå ut døra når du er klar. Klokka starter når du er ute på plassen.',
    'Når noe går galt, roper den som ser det. Da stopper klokka, og du må velge hvordan arbeidet skal gå videre.',
  ],
  go: 'Gå ut på plassen',
} as const;

/** After handover: back to the hut for the closing meeting. */
export const END_MEETING = {
  call: 'Bygget er overlevert. Gå tilbake til brakka for sluttmøtet.',
  heading: 'Sluttmøte i brakka',
  line: (planWeek: number, endWeek: number) =>
    endWeek <= planWeek
      ? `Bygget ble overlevert i ${formatWeek(endWeek)}, innenfor planen på ${formatWeek(planWeek)}.`
      : `Bygget ble overlevert i ${formatWeek(endWeek)}, ${formatWeeks(endWeek - planWeek)} etter planen på ${formatWeek(planWeek)}.`,
  decisions: (n: number) => (n === 1 ? 'Du tok 1 beslutning underveis.' : `Du tok ${n} beslutninger underveis.`),
  cost: (nok: number) =>
    nok === 0 ? 'Valgene dine kostet ingenting ekstra.' : `Valgene dine kostet ${formatNokAsMnok(nok)} ekstra.`,
  again: 'Start på nytt',
} as const;

/** Who calls out an event, and what they say (story 4.11's call-outs). */
export const CALL_OUT = {
  E4: { who: 'Graveren', line: 'Stopp. Her ligger det gamle murrester i grunnen.' },
  E2: { who: 'Kranføreren på radio', line: 'Vinden er for sterk. Vi stopper kranen til den løyer.' },
  E5: { who: 'Arbeider i byggegropen', line: 'Her er det forurenset masse. Vi må stoppe.' },
  E1: { who: 'Bas på råbygget', line: 'Vi ligger etter. Råbygget tar lengre tid enn planlagt.' },
  E8: { who: 'Byggherren', line: 'Vi vil gjerne endre planløsningen i en etasje.' },
} as const;

export const HIRE = {
  label: 'Antall innleide',
  fewer: 'Færre',
  more: 'Flere',
  arriving: (h: number) => `${formatInt(h)} nye arbeidere kommer inn porten.`,
} as const;
