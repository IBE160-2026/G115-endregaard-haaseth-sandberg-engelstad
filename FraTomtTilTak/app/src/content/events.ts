// Student-facing text for the stage 2 event card (AD-16, story 4.7). Norwegian, "du", numbers first, no
// exclamation marks. Risk names from R10 (as on Risiko og reserve), opportunities from R33.

import type { OpportunityId, Part, Risk } from '../engine/data/params';
import type { GameEvent } from '../engine/events';
import type { Band } from '../engine/targets';
import type { OptionId } from '../engine/options';
import { formatFactor, formatNokAsMnok, formatWeek, formatWeeks } from './format';
import { BAND_NAME } from './frame';
import { RISK_NAME } from './risk';
import { MILESTONE_NAME, PART_NAME } from './schedule';

/** What happened, per known risk (R10): one sentence after the risk's name. */
const RISK_TEXT: Record<Risk['id'], string> = {
  E4: 'Gravemaskinen har truffet murrester fra middelalderen. Arkeologene må undersøke funnet før arbeidet kan gå videre.',
  E5: 'Prøvene viser forurenset masse i tomta. Den må graves ut og kjøres til godkjent mottak.',
  E2: 'Sterk vind stopper kranløftene. Råbygget står stille til vinden løyer.',
  E9: 'Kulden gjør at betongen ikke herder som den skal. Støpen må varmes og dekkes til.',
  E3: 'Streik hos stålleverandøren i utlandet stopper leveransene til byggeplassen.',
  E10: 'Massivtreet er blitt fuktig under transporten og må tørkes før det kan monteres.',
};

/** The opportunities' headings (O1, O2), also their names in the debrief. */
export const OPPORTUNITY_TITLE: Record<OpportunityId, string> = {
  O1: 'Gjenbruk av steinmasser',
  O2: 'Rabatt mot senere fasadeleveranse',
};

/** The card's heading and what happened, from the event and its part's figures. */
export function eventText(event: GameEvent, estimate: number, actual: number): { title: string; text: string } {
  switch (event.id) {
    case 'E1':
      return {
        title: `${PART_NAME[event.part]} tar lengre tid enn du anslo`,
        text: `Du anslo ${formatWeeks(estimate)}, men arbeidet tar ${formatWeeks(actual)}. Du kan ta forsinkelsen, eller kjøpe tid med overtid eller innleie.`,
      };
    case 'E8':
      return {
        title: 'Endringsønske fra byggherren',
        text: 'Byggherren vil endre planløsningen i en etasje. Du kan ta endringen nå, eller vente til slutt, da koster den mer.',
      };
    case 'O1':
      return {
        title: OPPORTUNITY_TITLE.O1,
        text: 'Steinen som graves ut, kan knuses og brukes som fyllmasse på tomta i stedet for å kjøres bort.',
      };
    case 'O2':
      return {
        title: OPPORTUNITY_TITLE.O2,
        text: 'Fasadeleverandøren gir rabatt hvis du godtar å få fasaden levert litt senere.',
      };
    default:
      return { title: RISK_NAME[event.id], text: RISK_TEXT[event.id] };
  }
}

/**
 * R1 follow-up F5 (2026-12-11): what the event means in practice, after the card's short text: what was found
 * or what happened, who must be told, and what "Sett inn tiltak" is (R22's alternative in R10's table). Shown on
 * the card and given to Rådgiver as a fact. No digits: every figure comes from the engine, never from here.
 */
export const EVENT_DETAIL: Record<GameEvent['id'], string> = {
  E1: 'Mengdene ble større enn i anslaget, og noe av arbeidet må gjøres om. Det er det vanligste avviket i byggeprosjekter, fordi anslag ofte blir for optimistiske. Overtid og innleie kjøper tid, men koster mer per time, og flere folk på samme plass går i beina på hverandre.',
  E4: 'Murrestene er grunnmurer med kulturlag rundt, trolig fra en bygård i middelalderbyen. Alt fra middelalderen er automatisk fredet etter kulturminneloven. Gravingen i området må stanses, og funnet meldes til kulturminnemyndighetene, i Oslo Byantikvaren. Riksantikvaren avgjør om arkeologer skal grave ut og dokumentere funnet før dere kan fortsette, og byggherren betaler for utgravingen. Tiltaket er flere arkeologer på feltet, så utgravingen går fortere.',
  E5: 'Prøvene viser rester av olje og tungmetaller fra tidligere industri på tomta. Forurenset grunn krever en tiltaksplan som kommunen godkjenner før gravingen kan fortsette, og massen må kjøres til et godkjent mottak. Tiltaket er sortering av massen på stedet og en gravemaskin til, så jobben går fortere.',
  E2: 'Vindkastene er over grensen kranen er godkjent for, og kranføreren har stanset alle løft. Det er et krav for helse, miljø og sikkerhet: en last som svinger i sterk vind, kan treffe folk eller bygget. Tiltaket er en mobilkran og en ny løfteplan, så løftene kan gå i roligere perioder.',
  E9: 'Kulda gjør at betongen herder for sakte, og fersk betong som fryser, mister styrke. Forskalingen kan ikke tas ned før betongen er sterk nok. Tiltaket er å varme opp og dekke til støpen, slik at herdingen går som planlagt.',
  E3: 'Arbeiderne hos leverandøren i utlandet er i streik, og elementene til råbygget blir ikke sendt. Ingen vet hvor lenge streiken varer. Tiltaket er en dyrere leverandør her i landet, som kan levere tidligere.',
  E10: 'Elementene av massivtre ble våte under transport og lagring uten tildekking. Monteres treet for fuktig, kan det krympe, sprekke og gi mugg inne i bygget, så elementene må tørke og fuktmåles før montering. Tiltaket er et værtelt over bygget, så resten av elementene holdes tørre.',
  E8: 'Byggherren har fått en leietaker som vil ha åpent kontorlandskap i stedet for cellekontorer i en etasje. Det flytter vegger, ventilasjon og elektro. Tar du endringen nå, må arbeidet vente mens den prosjekteres. Tar du den senere, går byggingen videre, men det som alt er bygget, må rives og gjøres om, og det koster mer.',
  O1: 'Steinen som graves og sprenges ut, er ren. Knust på stedet kan den brukes som fyllmasse under gulv og rundt grunnmuren. Det sparer kjøring til deponi og kjøp av ny fyllmasse, men knusingen tar litt tid.',
  O2: 'Fasadeleverandøren har ledig kapasitet litt senere og gir rabatt hvis leveransen flyttes. Fasaden blir da ferdig litt senere.',
};

/** What one option leads to, from the engine's card row (R1 follow-up F8). */
export interface Consequence {
  readonly bands: { readonly cost: Band; readonly week: Band };
  readonly reserveLeft: { readonly cost: number; readonly weeks: number };
  readonly milestonesInDanger: readonly { readonly part: Part; readonly state: string }[];
}

const names = (parts: readonly Part[]) => {
  const quoted = parts.map(p => `«${MILESTONE_NAME[p]}»`);
  return quoted.length < 2 ? quoted.join('') : `${quoted.slice(0, -1).join(', ')} og ${quoted.at(-1)}`;
};

/** The reserve clause: what is left, or which part of the reserve the option uses up (R13). */
function reserveClause({ cost, weeks }: Consequence['reserveLeft']): string {
  if (cost === 0 && weeks === 0) return 'Reserven blir brukt opp, både penger og tid.';
  if (cost === 0) return `Pengene i reserven blir brukt opp; igjen av tiden: ${formatWeeks(weeks)}.`;
  if (weeks === 0) return `Tiden i reserven blir brukt opp; igjen av pengene: ${formatNokAsMnok(cost)}.`;
  return `Reserve igjen: ${formatNokAsMnok(cost)} · ${formatWeeks(weeks)}.`;
}

/**
 * R1 follow-up F8: one rule-based line per option under its figures, saying what the figures mean: the later
 * forecast's bands against the targets (R29), the reserve left (R13) and the milestones in danger (R31). Every
 * figure is the engine's; the same row gives the same line.
 */
export function consequenceText(c: Consequence): string {
  const bands = `Fører til: ferdig uke «${BAND_NAME[c.bands.week]}» og sluttkostnad «${BAND_NAME[c.bands.cost]}» mot målene.`;
  const reserve = reserveClause(c.reserveLeft);
  const atRisk = c.milestonesInDanger.filter(m => m.state === 'atRisk').map(m => m.part);
  const missed = c.milestonesInDanger.filter(m => m.state === 'missed').map(m => m.part);
  const milestones = [
    atRisk.length ? ` ${atRisk.length === 1 ? 'Milepælen' : 'Milepælene'} ${names(atRisk)} kommer i fare.` : '',
    missed.length ? ` ${missed.length === 1 ? 'Milepælen' : 'Milepælene'} ${names(missed)} blir ikke nådd.` : '',
  ].join('');
  return `${bands} ${reserve}${milestones}`;
}

/** The options' names on the card (FR-20). */
export const OPTION_NAME: Record<OptionId, string> = {
  delay: 'Ta forsinkelsen',
  overtime: 'Overtid',
  heavyOvertime: 'Mer overtid',
  hire: 'Leie inn arbeidere',
  impact: 'Ta konsekvensen',
  alternative: 'Sett inn tiltak',
  now: 'Ta endringen nå',
  later: 'Ta endringen senere',
  take: 'Ta imot tilbudet',
  decline: 'Si nei takk',
};

/** Whole NOK with a sign, e.g. "+0,9 MNOK", "−1,2 MNOK", "0,0 MNOK". */
const signedMnok = (nok: number) => (nok > 0 ? `+${formatNokAsMnok(nok)}` : formatNokAsMnok(nok));
/** Whole weeks with a sign, e.g. "+2 uker", "−1 uke", "0 uker". */
const signedWeeks = (weeks: number) =>
  weeks > 0 ? `+${formatWeeks(weeks)}` : weeks < 0 ? `−${formatWeeks(-weeks)}` : formatWeeks(0);

export const CARD = {
  legend: 'Hva gjør du?',
  now: 'Nå',
  later: 'Senere',
  nowValue: (part: Part, weeks: number, cost: number) =>
    `${PART_NAME[part]} tar ${formatWeeks(weeks)} · ${signedMnok(cost)}`,
  laterValue: (week: number, cost: number) => `Ferdig ${formatWeek(week)} · ${formatNokAsMnok(cost)}`,
  delta: (weeks: number, cost: number) =>
    weeks === 0 && cost === 0 ? 'Ingen endring i prognosen' : `${signedWeeks(weeks)} · ${signedMnok(cost)}`,
  deltaLabel: 'Endring i prognosen',
  recommended: 'Rådgiver anbefaler',
  confirm: 'Bekreft valg',
  chooseFirst: 'Velg et alternativ først.',
  workers: 'Innleide arbeidere',
  fewer: 'Færre arbeidere',
  more: 'Flere arbeidere',
  capacity: (capacity: number) => `Maks ${capacity} på byggeplassen samtidig`,
  heavyWarning: (hours: number, cap: number) =>
    `Mer overtid gir ${formatFactor(hours / 100)} timer ekstra i uka, over grensen på ${formatFactor(cap / 100)} timer.`,
  heavyLead: 'Over grensen for overtid.',
} as const;
