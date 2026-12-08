// What the person an event concerns calls out on the site before the event card opens (story 4.11 part B).
// Norwegian, "du" where the student is addressed, no exclamation marks and no figures, so nothing can differ
// from the card. Shared with the walk-around prototype (content/walk.ts re-exports it).

import type { GameEvent } from '../engine/events';

export interface CallOutLine {
  /** Who calls it out, e.g. "Graveren". */
  readonly who: string;
  readonly line: string;
}

export const CALL_OUT: Record<GameEvent['id'], CallOutLine> = {
  E1: { who: 'Anleggslederen', line: 'Vi ligger etter. Arbeidet tar lengre tid enn du anslo.' },
  E2: { who: 'Kranføreren på radio', line: 'Vinden er for sterk. Vi stopper kranen til den løyer.' },
  E3: { who: 'Anleggslederen', line: 'Stålleverandøren har streik. Leveransene står.' },
  E4: { who: 'Graveren', line: 'Stopp. Her ligger det gamle murrester i grunnen.' },
  E5: { who: 'Arbeider i byggegropen', line: 'Her er det forurenset masse. Vi må stoppe.' },
  E8: { who: 'Byggherren', line: 'Vi vil gjerne endre planløsningen i en etasje.' },
  E9: { who: 'Betongarbeideren', line: 'Det er for kaldt. Betongen herder ikke som den skal.' },
  E10: { who: 'Montøren', line: 'Massivtreet er blitt fuktig. Det må tørke før vi monterer.' },
  O1: { who: 'Graveren', line: 'Denne steinen kan vi knuse og bruke som fyll på tomta.' },
  O2: { who: 'Innkjøperen', line: 'Fasadeleverandøren gir rabatt hvis du tar leveransen litt senere.' },
};

/** The line as the live region reads it, e.g. "Graveren: Stopp. …". */
export const callOutText = (c: CallOutLine) => `${c.who}: ${c.line}`;
