// Student-facing text for the stage 2 event card (AD-16, story 4.7). Norwegian, "du", numbers first, no
// exclamation marks. Risk names from R10 (as on Risiko og reserve), opportunities from R33.

import type { OpportunityId, Part, Risk } from '../engine/data/params';
import type { GameEvent } from '../engine/events';
import type { OptionId } from '../engine/options';
import { formatFactor, formatNokAsMnok, formatWeek, formatWeeks } from './format';
import { RISK_NAME } from './risk';
import { PART_NAME } from './schedule';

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
