// Student-facing text for the adviser (AD-16): the window's messages (story 3.3) and the free-text
// answers' fallback lines. Norwegian.

import type { Recommendation } from '../engine/adviser/recommend';
import type { Suggestion } from '../engine/adviser/suggest';
import type { CapacityRecord, CapWarning, OptionId } from '../engine/options';
import type { Warning } from '../engine/adviser/warn';
import type { Part, Response, Risk, System } from '../engine/data/params';
import type { Step } from '../engine/playthrough';
import type { Band } from '../engine/targets';
import { SYSTEM_LABEL } from './concept';
import { formatInt, formatNokAsMnok, formatNokAsMnokFine, formatWeek, formatWeeks } from './format';
import { CARD, OPTION_NAME } from './events';
import { BAND_NAME, STEPS } from './frame';
import { RESPONSE_NAME, RISK_NAME } from './risk';
import type { Concept } from '../engine/concept';
import type { ScheduleSourceId } from '../engine/data/references';
import { durationReasons, scheduleSourceText } from './durations';
import { PART_NAME } from './schedule';
import type { AdviserTopic } from './prepared';

/** Why a prepared answer was shown. Lives here, not in ai/, because content may not import ai (spine arrows). */
export type FallbackReason = 'offline' | 'unavailable' | 'timeout' | 'limit' | 'guard';

export const PREPARED_CAPTION = 'Forberedt svar';

/** One line saying why a prepared answer is shown (FR-17). Never an error message. */
export const fallbackLine: Record<FallbackReason, string> = {
  offline: 'Rådgiveren svarer med forberedte svar i denne versjonen.',
  unavailable: 'Språkmodellen er opptatt akkurat nå, så du får et forberedt svar.',
  timeout: 'Språkmodellen brukte for lang tid, så du får et forberedt svar.',
  limit: 'Du har brukt opp spørsmålene til språkmodellen i denne spillrunden, så du får forberedte svar.',
  guard: 'Svaret inneholdt et tall som ikke stemmer med prosjektet, så du får et forberedt svar.',
};

/** Shown when no prepared answer exists for the step at all. */
export const NO_PREPARED_ANSWER =
  'Det har jeg ikke et forberedt svar på. Se på tallene for dette steget, og prøv et av forslagene til spørsmål.';

// Story 3.3: the adviser window. Rådgiver speaks in the first person, calm, with no exclamation marks
// and no rule ids; results only as the R29 bands. Every message ends with a "Grunnlag: …" line that
// names its source in words. The texts are built from the engine's records (AD-10), never typed numbers.

/** The window's fixed texts. */
export const ADVISER = {
  header: 'Rådgiver',
  /** The face's fallback: an "R" on accent (DESIGN.md adviser-avatar). */
  avatar: 'R',
  greeting: 'Hei, jeg er Rådgiver. Jeg foreslår, advarer og svarer – men du bestemmer.',
  /** The list's accessible name. */
  messages: 'Meldinger fra Rådgiver',
  /** The header's status caption (EXPERIENCE.md): with no key, Rådgiver answers from prepared answers. */
  status: 'Forberedte svar',
  /** Story 3.9: shown while the language model is answering (EXPERIENCE.md, adviser thinking). */
  typing: 'Rådgiver skriver …',
} as const;

/** The caption above each kind of message; the greeting has none. */
export const MESSAGE_LABEL = {
  forslag: 'Forslag',
  varsel: 'Varsel',
  vurdering: 'Vurdering',
  svar: 'Svar',
} as const;

/** The chips region's accessible name (story 3.5). */
export const CHIPS_LABEL = 'Forslag til spørsmål';

/** The free-text field and its button under the chips (story 3.6). */
export const ASK = {
  label: 'Spør Rådgiver',
  placeholder: 'Skriv et spørsmål om steget',
  send: 'Send',
} as const;

/** The caption line of an answer to free text without a server: "Svar · Forberedt svar". */
export const PREPARED_LABEL = `${MESSAGE_LABEL.svar} · ${PREPARED_CAPTION}`;

/** Read before the student's own question in the log, hidden on screen, so it is not heard as Rådgiver's. */
export const QUESTION_PREFIX = 'Du spurte:';

/** One message as the window shows it: the text and its "Grunnlag: …" line. */
export interface AdviserText {
  readonly text: string;
  readonly basis: string;
}

/** A "Grunnlag: …" line: the source in plain words, never a rule id. */
const basis = (source: string) => `Grunnlag: ${source}.`;

export const BASIS = {
  greeting: basis('slik Rådgiver arbeider i denne simuleringen'),
  concept: basis('kostnad og ferdig uke for de fire bæresystemene, regnet etter simuleringsreglene'),
  schedule: basis('referansevarighetene for kontorbygg i simuleringsreglene'),
  risk: basis('tiltaket med lavest forventet kostnad for hver risiko, og reserveregelen i simuleringsreglene'),
  zoning: basis('reguleringen av tomta'),
  reserve: basis('reserveregelen i simuleringsreglene'),
  response: basis('sannsynligheten og konsekvensen for risikoen i simuleringsreglene'),
  targets: basis('målene og båndene i simuleringsreglene'),
  // Story 3.5: the sources of the prepared answers.
  order: basis('byggherrens bestilling og båndene i simuleringsreglene'),
  steps: basis('stegene i planleggingen'),
  terms: basis('ordforklaringene i spillet'),
  systems: basis('byggekostnaden og tiden for råbygget for hvert bæresystem i simuleringsreglene'),
  // Story 2.13: the floor calculation in Konsept.
  floors: basis('tomteprisen, byggekostnaden med høydepremie, heis, brannkrav og rigg og drift i simuleringsreglene'),
  deviation: basis('regelen for avvik fra referansen i simuleringsreglene'),
  overhead: basis('rigg og drift per byggeuke i simuleringsreglene'),
  exposure: basis('sannsynligheten og konsekvensen for hver risiko i simuleringsreglene'),
  warnings: basis('varslene for planen, regnet etter simuleringsreglene'),
  approval: basis('slik godkjenningen virker i spillet'),
  // Story 4.6: the reserve note in stage 2.
  forecast: basis('prognosen for byggingen og reserven i planen'),
  // Story 4.7: the event card's messages.
  options: basis('prognosen for hvert valg, regnet etter simuleringsreglene'),
  capacity: basis('plassen på byggeplassen i simuleringsreglene'),
  overtime: basis('grensen for overtid i simuleringsreglene'),
  // Stage 3: the debrief's chips.
  debriefResult: basis('sluttresultatet og budsjettbroen i debriefen, regnet etter simuleringsreglene'),
  debriefImpact: basis('rangeringen av beslutningene i debriefen, regnet etter simuleringsreglene'),
  debriefTrust: basis('opptellingen av forslagene og anbefalingene mine i debriefen'),
  // Story 3.6: the fixed line when no prepared answer fits.
  prepared: basis('de forberedte svarene for dette steget'),
} as const;

/**
 * Story 3.9: the "Grunnlag: …" line of a language-model answer, from the basis the model gave (the labels of
 * the facts it used). Its own closing punctuation is dropped, so the line ends with one full stop. An empty basis
 * names the step's approved facts instead, so the line is never just "Grunnlag: .".
 */
export const modelBasis = (source: string) =>
  basis(source.trim().replace(/[.!?:;,\s]+$/u, '') || 'de godkjente tallene for dette steget');

/**
 * Story 3.6: what each step is about and the chip the off-topic steer points to (EXPERIENCE.md, off-topic
 * question). The question is worded after one of the step's own chips, which are shown under the list.
 */
const STEER: Record<AdviserTopic, { topic: string; ask: string }> = {
  oppdrag: { topic: 'byggherrens bestilling og målene for prosjektet', ask: 'hva målene er' },
  konsept: { topic: 'antall etasjer og bæresystem', ask: 'hva som skiller bæresystemene' },
  tidsplan: { topic: 'tidsplanen', ask: 'hvor referansevarighetene kommer fra' },
  risiko: { topic: 'risikoene og reserven', ask: 'hvordan forventet kostnad regnes' },
  leggFrem: { topic: 'planen mot målene', ask: 'hvilke varsler som er åpne' },
  bygging: { topic: 'prognosen, reserven og hendelsene', ask: 'hva prognosen betyr' },
  debrief: { topic: 'resultatet av runden og hva som påvirket det', ask: 'hva som betydde mest' },
};

/** The name the steer uses for a topic: the step's label, "Bygging" in stage 2 or "Evaluering" in stage 3. */
const TOPIC_NAME: Record<AdviserTopic, string> = { ...STEPS, bygging: 'Bygging', debrief: 'Evaluering' };

/** The answer to an off-topic question: back to the current step and its suggested questions. */
export const steerText = (step: AdviserTopic): AdviserText => ({
  text: `Det kan jeg ikke svare på her. I dette steget, ${TOPIC_NAME[step]}, handler det om ${STEER[step].topic} – vil du vite ${STEER[step].ask}? Du kan også velge et av forslagene til spørsmål under.`,
  basis: BASIS.steps,
});

/** Whether the plan is approved, as a prepared answer says it. */
export const PLAN_STATUS = { approved: 'Planen er godkjent', open: 'Planen er ikke godkjent ennå' } as const;

/** The open warnings as a phrase for a prepared answer: "ingen åpne varsler", "1 åpent varsel", "3 åpne varsler". */
export const openWarningsPhrase = (n: number) =>
  n === 0 ? 'ingen åpne varsler' : n === 1 ? `${formatInt(n)} åpent varsel` : `${formatInt(n)} åpne varsler`;

/** The greeting at the site office. */
/** Story 4.6: the reserve card reached 0 (EXPERIENCE.md State Patterns, "Reserve used up"). */
export const reserveUsedUpText = (): AdviserText => ({
  text: 'Reserven er brukt opp. Nye forsinkelser og kostnader går nå rett ut over målene for kostnad og ferdig uke.',
  basis: BASIS.forecast,
});

/** Story 4.7 (R25): the AI's pick for the event on the card, with its forecast as the card shows it. */
export const recommendationText = (r: Recommendation): AdviserText => ({
  text: `Jeg anbefaler «${OPTION_NAME[r.values.option as OptionId]}». Med det viser prognosen ferdig ${formatWeek(Number(r.values.visibleWeek))} og ${formatNokAsMnok(Number(r.values.visibleCost))}.`,
  basis: BASIS.options,
});

/** Story 4.7 (R32, FR-33): why the hire stepper stops. */
export const capacityText = (r: CapacityRecord): AdviserText => {
  const crew = Number(r.values.crew);
  const capacity = Number(r.values.capacity);
  return {
    text: `Det er plass til ${capacity} arbeidere på byggeplassen samtidig. Dere er ${crew} fra før, så du kan leie inn høyst ${capacity - crew}.`,
    basis: BASIS.capacity,
  };
};

/** Story 4.7 (R20): heavy overtime breaks the overtime cap. */
export const overtimeCapText = (r: CapWarning): AdviserText => ({
  text: CARD.heavyWarning(Number(r.values.hours), Number(r.values.cap)),
  basis: BASIS.overtime,
});

export const greetingText = (): AdviserText => ({ text: ADVISER.greeting, basis: BASIS.greeting });

const num = (v: unknown) => Number(v);

/** Konsept: the R30 record. Close options are both fine; otherwise one is suggested. */
function conceptText(r: Suggestion): AdviserText {
  const v = r.values;
  const floors = num(v.floors);
  const system = SYSTEM_LABEL[v.system as System];
  const runnerUp = SYSTEM_LABEL[v.runnerUp as System];
  const difference = formatNokAsMnok(num(v.difference));
  const capped =
    num(v.requestedFloors) > floors
      ? `Du har valgt ${v.requestedFloors} etasjer, som tomta ikke tillater, så jeg regner med ${floors}. `
      : '';
  const advice = v.close
    ? `Ved ${floors} etasjer er to bæresystemer nesten like: ${system} og ${runnerUp}. Forskjellen er rundt ${difference}, så begge fungerer.`
    : `Ved ${floors} etasjer foreslår jeg ${system}. Det nest beste er ${runnerUp}, med rundt ${difference} i forskjell.`;
  return { text: capped + advice, basis: BASIS.concept };
}

/** Joins items as Norwegian prose: "a, b og c". */
function list(items: readonly string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} og ${items.at(-1)}`;
}

/** Tidsplan: the six reference durations, then why (story 3.10): the permit, the frame and the four shares. */
function scheduleText(records: readonly Suggestion[]): AdviserText {
  const parts = records.map(r => `${PART_NAME[r.subject as Part]} ${formatWeeks(num(r.values.weeks))}`);
  const weeks = Object.fromEntries(records.map(r => [r.subject, num(r.values.weeks)])) as Record<Part, number>;
  const frame = records.find(r => r.subject === 'frame');
  const why = frame
    ? ` ${Object.values(durationReasons(num(frame.values.floors), frame.values.system as System, weeks)).join(' ')}`
    : '';
  return { text: `Jeg foreslår disse varighetene: ${list(parts)}.${why}`, basis: BASIS.schedule };
}

/** Risiko og reserve: one response per known risk, then the reserve. */
function riskText(records: readonly Suggestion[]): AdviserText {
  const responses = records
    .filter(r => r.subject !== 'reserve')
    .map(r => `${RISK_NAME[r.subject as Risk['id']]}: ${RESPONSE_NAME[r.values.response as Response].toLowerCase()}`);
  const reserve = records.find(r => r.subject === 'reserve');
  const reserveLine = reserve
    ? ` Sett av en reserve på ${formatWeeks(num(reserve.values.weeks))} og ${formatNokAsMnokFine(num(reserve.values.cost))}.`
    : '';
  return { text: `Jeg foreslår disse tiltakene: ${responses.join('; ')}.${reserveLine}`, basis: BASIS.risk };
}

/** A Forslag on entering a step, from `suggest(state, step)`; null for a step without one. */
export function forslagText(step: Step, records: readonly Suggestion[]): AdviserText | null {
  if (records.length === 0) return null;
  if (step === 'konsept') return conceptText(records[0]);
  if (step === 'tidsplan') return scheduleText(records);
  if (step === 'risiko') return riskText(records);
  return null;
}

/**
 * A Varsel for every warn() record (story 3.3 part 2): a zoning breach (R4), an estimate far from its
 * reference (R9), an empty reserve or a response that costs more than its risk (FR-36), and a missed
 * target (FR-13). Each says its figures in words and ends with the source. The concept is the one the
 * warning was raised on: an estimate's Varsel cites its reference's source beside the student's floor size (B1).
 */
export function varselText(r: Warning, concept: Concept): AdviserText {
  const v = r.values;
  if (r.ruleId === 'R4' && r.subject === 'height') {
    return {
      text: `Over høydegrensen. Bygget blir ${formatInt(num(v.value))} m høyt; tomta tillater maks ${formatInt(num(v.max))} m. Velg færre etasjer for å gå videre.`,
      basis: BASIS.zoning,
    };
  }
  if (r.ruleId === 'R4') {
    return {
      text: `For stort tomteareal. Konseptet trenger ${formatInt(num(v.value))} m² tomt; tomta har maks ${formatInt(num(v.max))} m². Velg flere etasjer for å gå videre.`,
      basis: BASIS.zoning,
    };
  }
  if (r.ruleId === 'R9') {
    const part = r.subject as Part;
    const source = scheduleSourceText(v.source as ScheduleSourceId, part, concept);
    return {
      text: `${PART_NAME[part]} er langt fra referansen: du har ${formatWeeks(num(v.estimate))}, referansen er ${formatWeeks(num(v.reference))}. ${source} Sjekk estimatet; du kan likevel gå videre.`,
      basis: BASIS.schedule,
    };
  }
  if (r.ruleId === 'FR-36' && r.subject === 'reserve') {
    // The record fires when the weeks, the money or both are 0; say which.
    const weeks = num(v.weeks);
    const cost = num(v.cost);
    const gap =
      weeks === 0 && cost === 0
        ? 'Uten reserve i tid og penger har planen ingenting å ta av hvis en risiko inntreffer.'
        : weeks === 0
          ? 'Uten reserve i tid har planen ingen uker å ta av hvis en risiko forsinker byggingen.'
          : 'Uten reserve i penger har planen ingenting å betale med hvis en risiko inntreffer.';
    return {
      text: `Reserven er ${formatWeeks(weeks)} og ${formatNokAsMnokFine(cost)}. ${gap} Du kan likevel gå videre.`,
      basis: BASIS.reserve,
    };
  }
  if (r.ruleId === 'FR-36') {
    return {
      text: `${RISK_NAME[r.subject as Risk['id']]}: ${RESPONSE_NAME[v.response as Response].toLowerCase()} koster ${formatNokAsMnokFine(num(v.upfront))} nå, mer enn den forventede kostnaden av risikoen, ${formatNokAsMnokFine(num(v.expectedCost))}. Du kan likevel gå videre.`,
      basis: BASIS.response,
    };
  }
  if (r.subject === 'cost') {
    return {
      text: `Budsjettet er over målet: ${formatNokAsMnokFine(num(v.plan))} mot ${formatNokAsMnokFine(num(v.target))}, ${BAND_NAME[v.band as Band]}. Du kan likevel legge frem planen.`,
      basis: BASIS.targets,
    };
  }
  return {
    text: `Ferdigstillelsen er etter målet: ${formatWeek(num(v.plan))} mot ${formatWeek(num(v.target))}, ${BAND_NAME[v.band as Band]}. Du kan likevel legge frem planen.`,
    basis: BASIS.targets,
  };
}

/** The Vurdering at Legg frem: both bands and the open warnings, which the approval dialog lists. */
export function vurderingText(cost: Band, week: Band, openWarnings: number): AdviserText {
  const warnings =
    openWarnings === 0
      ? 'Du har ingen åpne varsler.'
      : openWarnings === 1
        ? 'Du har 1 åpent varsel; det står i godkjenningen.'
        : `Du har ${openWarnings} åpne varsler; de står i godkjenningen.`;
  return {
    text: `Planen er ${BAND_NAME[cost]} på budsjett og ${BAND_NAME[week]} på ferdigstillelse. ${warnings}`,
    basis: BASIS.targets,
  };
}
