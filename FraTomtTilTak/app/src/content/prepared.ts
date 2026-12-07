// The prepared answers (story 3.5, FR-16, NFR-1, AD-12, AD-16): one per chip in each stage 1 step,
// as data. Each answer is a template filled from the approved facts (ai/facts.ts builds them from the
// engine), so a template never holds a figure of its own; a term chip answers with the term's popover
// text. Every answer has its "Grunnlag: …" line. ai/prepared.ts picks from this same list for free text.

import { PARTS } from '../engine/concept';
import type { System } from '../engine/data/params';
import type { Step } from '../engine/playthrough';
import { BASIS } from './adviser';
import { SYSTEM_LABEL } from './concept';
import { BAND_NAME, STEPS } from './frame';
import { PART_NAME } from './schedule';
import { type TermId, TERMS } from './terms';

/** One approved fact, the same shape as ai/contract.ts's Fact (content may not import ai). */
export interface PreparedFact {
  readonly id: string;
  readonly label: string;
  readonly value: string;
}

export interface PreparedAnswer {
  readonly id: string;
  /** The stage 1 step whose chips hold this answer. */
  readonly step: Step;
  /** The suggested question: the chip's label, also used for matching free text. */
  readonly question: string;
  /** Extra words that should match this answer. */
  readonly keywords?: readonly string[];
  /** The answer, filled from the approved facts; never a literal figure. Throws on a missing fact. */
  render(facts: readonly PreparedFact[]): string;
  /** The "Grunnlag: …" line. */
  readonly basis: string;
  /** False for an answer free text can reach but that has no chip (story 2.13 keeps Konsept at 5 chips). */
  readonly chip?: false;
}

/** The systems in the order the Konsept step offers them. */
const SYSTEMS: readonly System[] = ['cast', 'precast', 'steel', 'clt'];

/** The value of the fact `id`. A missing fact is a programmer error and throws. */
export function factValue(facts: readonly PreparedFact[], id: string): string {
  const found = facts.find(f => f.id === id);
  if (!found) throw new Error(`Missing fact: ${id}`);
  return found.value;
}

/** Joins items as Norwegian prose: "a, b og c". */
const list = (items: readonly string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} og ${items.at(-1)}`;

/** The fact id for an open warning's text; Legg frem has one per open warning, in warn() order. */
export const WARNING_FACT_PREFIX = 'warning.';

/** A term chip: the answer is the term's popover text, word for word. */
function term(id: TermId, step: Step, question: string): PreparedAnswer {
  return {
    id: `term-${id}`,
    step,
    question,
    keywords: [TERMS[id].name, ...TERMS[id].matches],
    render: () => TERMS[id].explanation,
    basis: BASIS.terms,
  };
}

export const PREPARED: readonly PreparedAnswer[] = [
  // Oppdrag
  {
    id: 'oppdrag-maal',
    step: 'oppdrag',
    question: 'Hva er målene?',
    keywords: ['mål', 'budsjett', 'ferdig', 'byggherren', 'bestilling'],
    render: f =>
      `Byggherren vil ha et kontorbygg med plass til ${factValue(f, 'workplaces')} arbeidsplasser. Det skal stå ferdig innen ${factValue(f, 'targetWeek')}, og hele prosjektet skal holde seg innenfor ${factValue(f, 'targetCost')}. Resultatet måles i tre bånd: ${BAND_NAME.on}, ${BAND_NAME.slightly} (opptil ${factValue(f, 'bandShare')} over målet) og ${BAND_NAME.clearly}.`,
    basis: BASIS.order,
  },
  {
    id: 'oppdrag-steg',
    step: 'oppdrag',
    question: 'Hva skal jeg gjøre i stage 1?',
    keywords: ['steg', 'planlegging', 'gjøre', 'stadium'],
    render: () =>
      `Du lager planen i fire steg etter møtet. I ${STEPS.konsept} velger du antall etasjer og bæresystem. I ${STEPS.tidsplan} anslår du hvor lang tid hver del av byggingen tar. I ${STEPS.risiko} velger du tiltak for hver kjent risiko og setter av en reserve. I ${STEPS.leggFrem} ser du planen mot målene og godkjenner den. Jeg foreslår og advarer underveis, men du bestemmer.`,
    basis: BASIS.steps,
  },
  term('mnok', 'oppdrag', 'Hva betyr MNOK?'),

  // Konsept
  {
    id: 'konsept-etasjer',
    step: 'konsept',
    question: 'Hvorfor maks 7 etasjer?',
    keywords: ['etasjer', 'høyde', 'høydegrense', 'regulering', 'maks'],
    render: f =>
      `Tomta har en høydegrense på ${factValue(f, 'maxHeight')}, og hver etasje er ${factValue(f, 'floorHeight')} høy. ${factValue(f, 'maxFloors')} etasjer holder seg innenfor, men én etasje til gjør bygget ${factValue(f, 'overHeight')} høyt, og det tillater ikke reguleringen. Tomta er også begrenset til ${factValue(f, 'maxPlot')}, og jo færre etasjer, jo mer tomt trenger bygget.`,
    basis: BASIS.zoning,
  },
  {
    id: 'konsept-system',
    step: 'konsept',
    question: 'Hva skiller bæresystemene?',
    keywords: ['bæresystem', 'betong', 'stål', 'massivtre', 'prefab', 'plasstøpt', 'system'],
    render: f =>
      `Bæresystemene skiller seg i byggekostnad og i hvor fort råbygget går. Ved ${factValue(f, 'floors')} etasjer: ${SYSTEMS.map(s => `${SYSTEM_LABEL[s]} koster ${factValue(f, `cost.${s}`)} og råbygget tar ${factValue(f, `frame.${s}`)}`).join('; ')}. Byggekostnaden tar med heis og brannkrav, men ikke tomta eller rigg og drift.`,
    basis: BASIS.systems,
  },
  {
    id: 'konsept-lonner',
    step: 'konsept',
    question: 'Lønner det seg med én etasje til?',
    keywords: ['lønner', 'lønnsomt', 'gunstig', 'selge', 'salg', 'leie', 'verdi', 'million', 'tomt', 'høyere', 'velge'],
    render: f => {
      const v = (id: string) => factValue(f, `floorCalc.${id}`);
      const time =
        v('longer') === 'nei'
          ? 'og råbygget tar like lang tid'
          : `og råbygget tar ${v('extraWeeks')} lenger, som koster ${v('timeCost')} i rigg og drift`;
      const verdict =
        v('pays') === 'ja'
          ? `Netto blir bygget ${v('net')} billigere, så én etasje til lønner seg her.`
          : `Netto blir bygget ${v('net')} dyrere, så her lønner det seg ikke.`;
      const atLimit = v('to') === factValue(f, 'maxFloors');
      const close = atLimit
        ? ` Høyere enn ${factValue(f, 'maxFloors')} etasjer kommer du ikke: da blir bygget ${factValue(f, 'overHeight')} høyt, og tomta tillater ${factValue(f, 'maxHeight')}. Står du der allerede, har du tatt ut gevinsten.`
        : ' Det du bør veie, er om den lengre byggetiden passer med målet for ferdig uke.';
      return [
        `La oss regne på det sammen. Byggherren har bestilt ${factValue(f, 'workplaces')} arbeidsplasser, så arealet er det samme uansett hvor mange etasjer du velger. En etasje til gir ikke flere kontorer å selge eller leie ut, men samme areal på et mindre fotavtrykk. Da trenger bygget mindre tomt, og i sentrum er tomta dyr. Det er der gevinsten ligger.`,
        `Fra ${v('from')} til ${v('to')} etasjer blir tomta ${v('plotSaved')} billigere. Mot det står det som blir dyrere når du bygger høyere: prisen per m² øker med ${v('premium')} for hver etasje oppover fra tredje etasje, fordi etasjene under må bære mer og det trengs større kran og lengre transport opp. Det gir ${v('workExtra')} mer i byggekostnad. Heis og brannkrav koster ${v('liftsFireExtra')} mer, ${time}.`,
        `${verdict}${close}`,
      ].join(' ');
    },
    basis: BASIS.floors,
  },
  term('bya', 'konsept', 'Hva betyr %BYA?'),
  term('clt', 'konsept', 'Hva er CLT?'),
  { ...term('bra', 'konsept', 'Hva betyr BRA?'), chip: false },

  // Tidsplan
  {
    id: 'tidsplan-referanse',
    step: 'tidsplan',
    question: 'Hvor kommer referansevarighetene fra?',
    // Story 3.6: 'tid', 'råbygg' and 'råbygget' so "Hvor lang tid tar råbygget?" stays on topic once question words no longer count.
    keywords: ['referanse', 'referansevarighet', 'varighet', 'forslag', 'uker', 'tid', 'råbygg', 'råbygget'],
    render: f =>
      `For konseptet ditt (${factValue(f, 'floors')} etasjer, ${factValue(f, 'system')}) er referansevarighetene: ${list(PARTS.map(p => `${PART_NAME[p]} ${factValue(f, `reference.${p}`)}`))}. ${factValue(f, 'reason.permit')} ${factValue(f, 'reason.frame')} ${factValue(f, 'reason.shares')} ${factValue(f, 'reason.sharesSource')} Byggetiden blir ${factValue(f, 'referenceConstruction')}, ${factValue(f, 'referenceMonths')}. Til sammenligning: ${factValue(f, 'project.statensHus')}. ${factValue(f, 'project.youngsGate')}.`,
    basis: BASIS.schedule,
  },
  {
    id: 'tidsplan-varsel',
    step: 'tidsplan',
    question: 'Når advarer du om et anslag?',
    keywords: ['advarer', 'varsel', 'anslag', 'avvik', 'estimat'],
    render: f =>
      `Jeg advarer når anslaget for en del er mer enn ${factValue(f, 'deviation')} over eller under referansen. ${PART_NAME.interior} har referansen ${factValue(f, 'reference.interior')}, så alt fra ${factValue(f, 'interiorLow')} til ${factValue(f, 'interiorHigh')} går uten varsel. Varselet stopper deg ikke; du kan likevel gå videre.`,
    basis: BASIS.deviation,
  },
  {
    id: 'tidsplan-uke',
    step: 'tidsplan',
    question: 'Hva koster en uke ekstra?',
    keywords: ['uke', 'ekstra', 'koster', 'forsinkelse', 'rigg'],
    render: f =>
      `Hver ekstra uke i byggingen koster ${factValue(f, 'overheadPerWeek')} i rigg og drift. Ukene til prosjektering og tillatelse koster ikke rigg og drift, fordi byggeplassen ikke er i gang ennå. En uke ekstra flytter også ferdigstillelsen en uke, og målet er ${factValue(f, 'targetWeek')}.`,
    basis: BASIS.overhead,
  },
  term('kritiskLinje', 'tidsplan', 'Hva er kritisk linje?'),

  // Risiko og reserve
  {
    id: 'risiko-forventet',
    step: 'risiko',
    question: 'Hvordan regnes forventet kostnad?',
    keywords: ['forventet', 'kostnad', 'sannsynlighet', 'risiko', 'eksponering'],
    render: f =>
      `For hver risiko ganger jeg sannsynligheten med det risikoen koster hvis den inntreffer: kostnaden, pluss forsinkelsen i uker ganget med rigg og drift, ${factValue(f, 'overheadPerWeek')} per uke. Tiltaket du velger endrer hva du betaler nå og hva som skjer hvis risikoen inntreffer. Med tiltakene du har valgt er forventet kostnad ${factValue(f, 'expectedTotal')} og forventet forsinkelse ${factValue(f, 'expectedDelay')}.`,
    basis: BASIS.exposure,
  },
  {
    id: 'risiko-reserve',
    step: 'risiko',
    question: 'Hvor stor reserve foreslår du?',
    keywords: ['reserve', 'foreslår', 'buffer', 'stor'],
    render: f =>
      `Jeg foreslår ${factValue(f, 'reserveWeeks')} og ${factValue(f, 'reserveCost')}. Ukene er ${factValue(f, 'reserveShare')} av byggetiden etter referansen, ${factValue(f, 'referenceConstruction')}, pluss den forventede forsinkelsen med tiltakene jeg foreslår. Pengene er rigg og drift for de ukene pluss den forventede kostnaden av risikoene.`,
    basis: BASIS.reserve,
  },
  term('reserve', 'risiko', 'Hva er en reserve?'),
  term('riggOgDrift', 'risiko', 'Hva er rigg og drift?'),

  // Legg frem
  {
    id: 'leggFrem-baand',
    step: 'leggFrem',
    question: 'Hva betyr båndene?',
    keywords: ['bånd', 'båndene', 'mål', 'over', 'resultat'],
    render: f =>
      `Jeg måler planen mot målene, ${factValue(f, 'targetCost')} og ${factValue(f, 'targetWeek')}, i tre bånd. ${BAND_NAME.on} er på eller under målet. ${BAND_NAME.slightly} er opptil ${factValue(f, 'bandShare')} over: budsjett opptil ${factValue(f, 'costLimit')} og ferdigstillelse opptil ${factValue(f, 'weekLimit')}. ${BAND_NAME.clearly} er mer enn det.`,
    basis: BASIS.targets,
  },
  {
    id: 'leggFrem-varsler',
    step: 'leggFrem',
    question: 'Hvilke varsler er åpne?',
    keywords: ['varsler', 'varsel', 'åpne', 'advarsler'],
    render: f => {
      const open = f.filter(x => x.id.startsWith(WARNING_FACT_PREFIX)).map(x => x.value);
      return `Du har ${factValue(f, 'openWarnings')}.${open.length ? ` ${open.join(' ')}` : ''}`;
    },
    basis: BASIS.warnings,
  },
  {
    id: 'leggFrem-godkjenn',
    step: 'leggFrem',
    question: 'Hva skjer når jeg godkjenner?',
    keywords: ['godkjenner', 'godkjenne', 'godkjenning', 'låses'],
    render: f =>
      `${factValue(f, 'planStatus')}. Når planen godkjennes, låses den som utgangspunkt for byggingen, og du kan se på stegene, men ikke endre dem. Åpne varsler stopper ikke godkjenningen, men de står i dialogen før du godkjenner. I byggingen måles resultatet mot målene, ${factValue(f, 'targetCost')} og ${factValue(f, 'targetWeek')}.`,
    basis: BASIS.approval,
  },
];

/** The chips of a stage 1 step, in order. */
export const chipsFor = (step: Step): readonly PreparedAnswer[] =>
  PREPARED.filter(a => a.step === step && a.chip !== false);

/** The prepared answer with this id, or undefined. */
export const preparedById = (id: string): PreparedAnswer | undefined => PREPARED.find(a => a.id === id);
