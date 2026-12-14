// The prepared answers (story 3.5, FR-16, NFR-1, AD-12, AD-16): one per chip in each stage 1 step,
// as data. Each answer is a template filled from the approved facts (ai/facts.ts builds them from the
// engine), so a template never holds a figure of its own; a term chip answers with the term's popover
// text. Every answer has its "Grunnlag: …" line. ai/prepared.ts picks from this same list for free text.

import { PARTS } from '../engine/concept';
import type { System } from '../engine/data/params';
import type { Step } from '../engine/playthrough';
import { BASIS } from './adviser';
import { SYSTEM_LABEL } from './concept';
import { IMPACT } from './debrief';
import { BAND_NAME, STEPS } from './frame';
import { PART_NAME } from './schedule';
import { type TermId, TERMS } from './terms';

/** One approved fact, the same shape as ai/contract.ts's Fact (content may not import ai). */
/**
 * What Rådgiver is answering about: a stage 1 step, "bygging" for stage 2 (stage 2 polish, 2026-12-08), or
 * "debrief" for stage 3. The engine's `Step` stays the five planning steps.
 */
export type AdviserTopic = Step | 'bygging' | 'debrief';

export interface PreparedFact {
  readonly id: string;
  readonly label: string;
  readonly value: string;
}

export interface PreparedAnswer {
  readonly id: string;
  /** The stage 1 step, stage 2's "bygging" or stage 3's "debrief", whose chips hold this answer. */
  readonly step: AdviserTopic;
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

/**
 * R1 follow-up F5: the fact ids for the event the run waits at (ai/facts.ts builds them from the event card's
 * figures). Present only while the run waits; one `optionPrefix` fact per option, in the card's order.
 */
export const EVENT_FACT = {
  title: 'event.title',
  text: 'event.text',
  detail: 'event.detail',
  optionPrefix: 'event.option.',
  recommended: 'event.recommended',
} as const;

/**
 * R3 follow-up F13: the fact ids for the response with the lowest expected cost, one per known risk of the concept
 * (ai/facts.ts builds them by the suggestion rule), in the order the Risiko step lists the risks.
 */
export const ADVICE_FACT_PREFIX = 'advice.';

/** A term chip: the answer is the term's popover text, word for word. */
function term(id: TermId, step: AdviserTopic, question: string): PreparedAnswer {
  return {
    id: `term-${id}`,
    step,
    question,
    keywords: [TERMS[id].name, ...TERMS[id].matches],
    render: () => TERMS[id].explanation,
    basis: BASIS.terms,
  };
}

// Story 3.11: every non-term answer teaches, as konsept-lonner (story 2.13) does. It names the principle and
// why it holds (a law, building practice or project theory, in words), shows the figures from the facts, and
// ends with what the student should weigh. It never hands over a verdict without its reasons.
export const PREPARED: readonly PreparedAnswer[] = [
  // Oppdrag
  {
    id: 'oppdrag-maal',
    step: 'oppdrag',
    question: 'Hva er målene?',
    // 'målet', 'kostnad' and 'tid' (2026-12-13): «Hva betyr målet for kostnad?» shared only «hva» with this
    // answer and «hva betyr» with the MNOK term chip, so it got the MNOK explanation.
    keywords: [
      'mål',
      'målet',
      'budsjett',
      'ferdig',
      'byggherren',
      'bestilling',
      'kostnad',
      'kostnadsmålet',
      'tid',
      'tidsmålet',
    ],
    render: f =>
      [
        `Byggherren vil ha et kontorbygg med plass til ${factValue(f, 'workplaces')} arbeidsplasser, ferdig innen ${factValue(f, 'targetWeek')} og innenfor ${factValue(f, 'targetCost')}.`,
        'I prosjektledelse kalles dette ofte jerntriangelet: omfang, tid og kostnad henger sammen, og endrer du ett av dem, flytter du de andre.',
        'Her ligger omfanget fast, fordi byggherren har bestemt antall arbeidsplasser. Det du styrer, er derfor tid og kostnad.',
        `Resultatet måles i tre bånd: ${BAND_NAME.on}, ${BAND_NAME.slightly} (opptil ${factValue(f, 'bandShare')} over målet) og ${BAND_NAME.clearly}. Båndene finnes fordi et anslag alltid er usikkert.`,
        'Hvilket av de to målene vil du helst ha litt margin på?',
      ].join(' '),
    basis: BASIS.order,
  },
  {
    id: 'oppdrag-steg',
    step: 'oppdrag',
    question: 'Hva skal jeg gjøre i stage 1?',
    keywords: ['steg', 'planlegging', 'gjøre', 'stadium'],
    render: () =>
      [
        'Du lager planen i fire steg etter møtet, i den rekkefølgen som er vanlig praksis når et bygg planlegges: først det som binder mest, så detaljene.',
        `I ${STEPS.konsept} velger du antall etasjer og bæresystem, fordi det avgjør det meste av kostnaden og byggetiden.`,
        `I ${STEPS.tidsplan} anslår du hvor lang tid hver del av byggingen tar.`,
        `I ${STEPS.risiko} velger du tiltak for hver kjent risiko og setter av en reserve, fordi ingen plan holder uten rom for det uventede.`,
        `I ${STEPS.leggFrem} ser du planen mot målene og godkjenner den. Jeg foreslår og advarer underveis, men du bestemmer.`,
        'Spør deg i hvert steg: hva gjør dette valget med stegene som kommer etter?',
      ].join(' '),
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
      [
        'Høydegrensen står i reguleringsplanen for tomta. Kommunen vedtar den etter plan- og bygningsloven, blant annet for å styre lys, utsikt og hvordan bygget passer inn i byen.',
        `Tomta tillater ${factValue(f, 'maxHeight')}, og hver etasje er ${factValue(f, 'floorHeight')} høy, så ${factValue(f, 'maxFloors')} etasjer holder seg innenfor. Én etasje til gjør bygget ${factValue(f, 'overHeight')} høyt, og det tillater ikke reguleringen.`,
        'I et virkelig prosjekt kan man søke dispensasjon, men det tar tid og er usikkert, og derfor planlegger man innenfor grensen.',
        `Tomta er også begrenset til ${factValue(f, 'maxPlot')}, og jo færre etasjer, jo større fotavtrykk trenger det samme arealet.`,
        'Det du bør veie, er om du vil bruke høyden og spare tomt, eller bygge lavere og bruke mer av tomta.',
      ].join(' '),
    basis: BASIS.zoning,
  },
  {
    id: 'konsept-system',
    step: 'konsept',
    question: 'Hva skiller bæresystemene?',
    keywords: ['bæresystem', 'betong', 'stål', 'massivtre', 'prefab', 'plasstøpt', 'system'],
    render: f =>
      [
        'Plasstøpt betong må forskales, armeres og herde på stedet, og derfor går råbygget saktere, men systemet er ofte rimelig.',
        'Prefab betong, stål og massivtre lages på fabrikk og monteres på plassen, så råbygget går fortere, men elementene koster mer. Stål og massivtre trenger også ekstra brannsikring: stål mister bæreevne når det blir varmt, og massivtre kan brenne.',
        `Ved ${factValue(f, 'floors')} etasjer: ${SYSTEMS.map(s => `${SYSTEM_LABEL[s]} koster ${factValue(f, `cost.${s}`)} og råbygget tar ${factValue(f, `frame.${s}`)}`).join('; ')}.`,
        'Byggekostnaden tar med heis og brannkrav, men ikke tomta eller rigg og drift.',
        'Det du bør veie, er pris mot byggetid: er ukene et raskere system sparer, verdt merprisen?',
      ].join(' '),
    basis: BASIS.systems,
  },
  // R3 follow-up F13 (Trond, 2026-12-14): «hva er billigst» got the steer. Free text only: Konsept keeps its chips.
  {
    id: 'konsept-billigst',
    step: 'konsept',
    // The question has no word another Konsept answer matches («bæresystem» pulled system questions here), and
    // the keywords are superlatives only: «pris» also matched off-topic questions (review 2026-12-14).
    question: 'Hva er billigst?',
    keywords: ['billigst', 'billigste', 'billig', 'rimeligst', 'rimeligste', 'rimelig', 'raskest', 'raskeste'],
    render: f =>
      [
        'Byggekostnaden er bare en del av regnestykket, fordi hver uke på byggeplassen også koster rigg og drift.',
        `Ved ${factValue(f, 'floors')} etasjer er ${factValue(f, 'cheapest')} billigst å bygge: ${list(SYSTEMS.map(s => `${SYSTEM_LABEL[s]} koster ${factValue(f, `cost.${s}`)}`))}.`,
        `Kortest tid på råbygget får du med ${factValue(f, 'fastest')}: ${list(SYSTEMS.map(s => `${SYSTEM_LABEL[s]} tar ${factValue(f, `frame.${s}`)}`))}.`,
        'Byggekostnaden tar med heis og brannkrav, men ikke tomta eller rigg og drift.',
        'Det du bør veie, er om ukene et raskere system sparer, er verdt merprisen.',
      ].join(' '),
    basis: BASIS.systems,
    chip: false,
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
        ? ` Høyere enn ${factValue(f, 'maxFloors')} etasjer kommer du ikke: da blir bygget ${factValue(f, 'overHeight')} høyt, og tomta tillater ${factValue(f, 'maxHeight')}. Står du der allerede, har du tatt ut gevinsten, og det du bør veie videre, er bæresystemet.`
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
      [
        'Et anslag blir best når det bygger på hva lignende prosjekter faktisk tok, fordi egne anslag ofte blir for optimistiske. I prosjektteori kalles det «planning fallacy», og motmiddelet er å starte fra sammenlignbare prosjekter.',
        `For konseptet ditt (${factValue(f, 'floors')} etasjer, ${factValue(f, 'system')}) er referansevarighetene: ${list(PARTS.map(p => `${PART_NAME[p]} ${factValue(f, `reference.${p}`)}`))}. ${factValue(f, 'reason.permit')} ${factValue(f, 'reason.frame')} ${factValue(f, 'reason.shares')} ${factValue(f, 'reason.sharesSource')} Byggetiden blir ${factValue(f, 'referenceConstruction')}, ${factValue(f, 'referenceMonths')}. Til sammenligning: ${factValue(f, 'project.statensHus')}. ${factValue(f, 'project.youngsGate')}.`,
        'Det du bør veie, er om du har en god grunn til å avvike fra referansen for en del, og hvilken grunn det er.',
      ].join(' '),
    basis: BASIS.schedule,
  },
  {
    id: 'tidsplan-varsel',
    step: 'tidsplan',
    question: 'Når advarer du om et anslag?',
    keywords: ['advarer', 'varsel', 'anslag', 'avvik', 'estimat'],
    render: f =>
      [
        `Jeg advarer når anslaget for en del er mer enn ${factValue(f, 'deviation')} over eller under referansen.`,
        'Grensen finnes fordi et anslag langt fra det lignende prosjekter tok, enten bygger på noe du vet som referansen ikke vet, eller er et bomskudd.',
        `${PART_NAME.interior} har referansen ${factValue(f, 'reference.interior')}, så alt fra ${factValue(f, 'interiorLow')} til ${factValue(f, 'interiorHigh')} går uten varsel.`,
        'Et for kort anslag gir en plan som ser bra ut, men sprekker underveis. Et for langt anslag koster rigg og drift og flytter ferdigstillelsen.',
        'Varselet stopper deg ikke; du kan likevel gå videre. Spør deg derfor: kan du forklare avviket for byggherren?',
      ].join(' '),
    basis: BASIS.deviation,
  },
  {
    id: 'tidsplan-uke',
    step: 'tidsplan',
    question: 'Hva koster en uke ekstra?',
    keywords: ['uke', 'ekstra', 'koster', 'forsinkelse', 'rigg'],
    render: f =>
      [
        'Rigg og drift er de tidsavhengige kostnadene på en byggeplass: brakker, kran, strøm, gjerder og ledelse. De løper hver uke så lenge plassen er i drift, uansett hvor mye som blir gjort den uka.',
        `Derfor koster hver ekstra uke i byggingen ${factValue(f, 'overheadPerWeek')} i rigg og drift.`,
        'Ukene til prosjektering og tillatelse koster ikke rigg og drift, fordi byggeplassen ikke er i gang ennå.',
        `En uke ekstra flytter også ferdigstillelsen en uke, og målet er ${factValue(f, 'targetWeek')}.`,
        'Det du bør veie, er om et tiltak som korter ned byggetiden, koster mindre enn ukene det sparer.',
      ].join(' '),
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
      [
        'Forventet kostnad er vanlig praksis i risikostyring: du kan ikke vite om en risiko inntreffer, men du kan regne ut hva den koster i snitt.',
        `For hver risiko ganger jeg derfor sannsynligheten med det risikoen koster hvis den inntreffer: kostnaden, pluss forsinkelsen i uker ganget med rigg og drift, ${factValue(f, 'overheadPerWeek')} per uke.`,
        'Et tiltak koster noe nå, men gjør risikoen mindre sannsynlig eller mindre alvorlig.',
        `Med tiltakene du har valgt er forventet kostnad ${factValue(f, 'expectedTotal')} og forventet forsinkelse ${factValue(f, 'expectedDelay')}.`,
        'Det du bør veie for hver risiko, er om tiltaket koster mindre enn det sparer, og hvor ille det er om det verste likevel skjer.',
      ].join(' '),
    basis: BASIS.exposure,
  },
  {
    id: 'risiko-reserve',
    step: 'risiko',
    question: 'Hvor stor reserve foreslår du?',
    keywords: ['reserve', 'foreslår', 'buffer', 'stor'],
    render: f =>
      [
        'En reserve dekker det tiltakene ikke tar bort: risikoer som likevel inntreffer, og det ingen har sett komme.',
        'I statens prosjektmodell, ordningen for kvalitetssikring av store statlige prosjekter, skiller man mellom forventet kostnad og en egen avsetning for usikkerhet, fordi et budsjett uten buffer sprekker ved første overraskelse.',
        `Jeg foreslår ${factValue(f, 'reserveWeeks')} og ${factValue(f, 'reserveCost')}. Ukene er ${factValue(f, 'reserveShare')} av byggetiden etter referansen, ${factValue(f, 'referenceConstruction')}, pluss den forventede forsinkelsen med tiltakene jeg foreslår.`,
        'Pengene er rigg og drift for de ukene pluss den forventede kostnaden av risikoene.',
        'Det du bør veie, er at en større reserve gjør planen tryggere, men også får den til å se dyrere og senere ut mot målene.',
      ].join(' '),
    basis: BASIS.reserve,
  },
  // R3 follow-up F13 (Trond, 2026-12-14): «hva bør jeg akseptere eller redusere» got the steer. Free text only.
  {
    id: 'risiko-tiltak',
    step: 'risiko',
    // Only words about the responses match: «bør» and «velge» pulled reserve questions and off-topic ones here
    // (review 2026-12-14). «billigst» on this step means the cheapest response; the question starts with «Hva» so
    // that «hva er billigst» ties with konsept-billigst and the open step decides.
    question: 'Hva foreslår reglene av tiltak?',
    keywords: [
      'tiltak',
      'tiltaket',
      'tiltakene',
      'akseptere',
      'aksepter',
      'aksepterer',
      'redusere',
      'reduser',
      'reduserer',
      'overføre',
      'overfør',
      'unngå',
      'billigst',
      'billigste',
    ],
    render: f => {
      const advice = f.filter(x => x.id.startsWith(ADVICE_FACT_PREFIX)).map(x => x.value);
      if (!advice.length) throw new Error(`Missing fact: ${ADVICE_FACT_PREFIX}*`);
      return [
        'Vanlig praksis i risikostyring er å velge tiltaket med lavest forventet kostnad, fordi du da betaler minst i snitt. Står to likt, velges det med kortest forventet forsinkelse.',
        `Etter den regelen blir det slik: ${advice.join('; ')}.`,
        'Det du bør veie, er om du tåler det verste utfallet der du aksepterer, og om reserven din dekker det.',
      ].join(' ');
    },
    basis: BASIS.risk,
    chip: false,
  },
  // «reserven» (2026-12-13): matching is word for word, so «Hva betyr reserven?» missed this chip.
  { ...term('reserve', 'risiko', 'Hva er en reserve?'), keywords: ['Reserve', 'reserve', 'reserven'] },
  term('riggOgDrift', 'risiko', 'Hva er rigg og drift?'),

  // Legg frem
  {
    id: 'leggFrem-baand',
    step: 'leggFrem',
    question: 'Hva betyr båndene?',
    keywords: ['bånd', 'båndene', 'mål', 'over', 'resultat'],
    render: f =>
      [
        `Jeg måler planen mot målene, ${factValue(f, 'targetCost')} og ${factValue(f, 'targetWeek')}, i tre bånd og ikke som bestått eller ikke bestått.`,
        'Det er fordi målene er en rettesnor: et anslag er alltid usikkert, og i byggeprosjekter er en liten overskridelse vanlig.',
        `${BAND_NAME.on} er på eller under målet. ${BAND_NAME.slightly} er opptil ${factValue(f, 'bandShare')} over: budsjett opptil ${factValue(f, 'costLimit')} og ferdigstillelse opptil ${factValue(f, 'weekLimit')}.`,
        `${BAND_NAME.clearly} er mer enn det, og da bør du kunne forklare byggherren hvorfor.`,
        'Det du bør veie, er hvor nær grensene planen ligger, fordi byggingen nesten alltid bringer noe uventet.',
      ].join(' '),
    basis: BASIS.targets,
  },
  {
    id: 'leggFrem-varsler',
    step: 'leggFrem',
    question: 'Hvilke varsler er åpne?',
    keywords: ['varsler', 'varsel', 'åpne', 'advarsler'],
    render: f => {
      const open = f.filter(x => x.id.startsWith(WARNING_FACT_PREFIX)).map(x => x.value);
      const lesson = open.length
        ? [
            'Et varsel betyr at planen avviker fra referansene eller målene, ikke at den er gal.',
            'I et virkelig prosjekt skriver man derfor ned hvorfor man godtar et avvik før planen legges frem.',
            'Det er bedre å ta stilling til et varsel nå enn å oppdage avviket midt i byggingen.',
            'For hvert varsel bør du veie om du kan begrunne det for byggherren, eller om du heller bør endre planen.',
          ]
        : [
            'Det betyr at ingen av reglene jeg varsler etter, slår ut for planen slik den står nå.',
            'Det er likevel ikke det samme som en trygg plan, fordi en plan uten varsler kan ha liten margin mot målene.',
            'Det du bør veie, er om reserven og anslagene gir nok rom for det uventede, og om du kan begrunne hvert valg for byggherren.',
          ];
      return [`Du har ${factValue(f, 'openWarnings')}.`, ...open, ...lesson].join(' ');
    },
    basis: BASIS.warnings,
  },
  {
    id: 'leggFrem-godkjenn',
    step: 'leggFrem',
    question: 'Hva skjer når jeg godkjenner?',
    keywords: ['godkjenner', 'godkjenne', 'godkjenning', 'låses'],
    render: f =>
      [
        `${factValue(f, 'planStatus')}. Når planen godkjennes, blir den styringsgrunnlaget for byggingen.`,
        'Det er vanlig praksis, fordi du bare kan måle avvik mot en plan som ligger fast. Derfor låses den, og du kan se på stegene, men ikke endre dem.',
        'Åpne varsler stopper ikke godkjenningen, men de står i dialogen før du godkjenner.',
        `I byggingen måles resultatet mot målene, ${factValue(f, 'targetCost')} og ${factValue(f, 'targetWeek')}.`,
        'Før du godkjenner, bør du spørre deg: kan du forklare hvert valg i planen hvis byggherren spør?',
      ].join(' '),
    basis: BASIS.approval,
  },
  // Stage 2 polish (2026-12-08): stage 2's own chips, filled from the run at the week shown.
  {
    id: 'bygging-prognose',
    step: 'bygging',
    question: 'Hva betyr prognosen?',
    keywords: ['prognose', 'prognosen', 'sluttkostnad', 'ferdig'],
    render: f =>
      [
        `I ${factValue(f, 'runWeek')} viser prognosen ${factValue(f, 'forecastCost')} og ferdig ${factValue(f, 'forecastWeek')}, mot målene ${factValue(f, 'targetCost')} og ${factValue(f, 'targetWeek')}.`,
        'Prognosen regnes på nytt hver uke og etter hvert valg. En del som ikke har startet, teller med ditt anslag til den starter, så prognosen kan flytte seg når en del begynner.',
        'Det er vanlig styring i byggeprosjekter, fordi du bare kan rette kursen i tide når du ser forventet sluttresultat mot planen, ikke bare det som er brukt.',
        'Det du bør spørre deg: hvilke deler gjenstår, og hvor sikre var anslagene dine for dem?',
      ].join(' '),
    basis: BASIS.forecast,
  },
  {
    id: 'bygging-reserve',
    step: 'bygging',
    question: 'Hva er reserven til?',
    keywords: ['reserve', 'reserven', 'buffer', 'igjen'],
    render: f =>
      [
        `Reserven er tid og penger du satte av i planen til det som går galt. Nå er det igjen ${factValue(f, 'reserveLeftCost')} og ${factValue(f, 'reserveLeftWeeks')}.`,
        'Forsinkelser og ekstra kostnader tas av reserven først. Når den er brukt opp, slår hver ny forsinkelse rett ut mot målene.',
        'En reserve er vanlig praksis fordi ingen plan treffer helt; poenget er å bruke den bevisst.',
        'Det du bør veie: er det verdt å bruke reserven nå, eller trenger du den til det som kan komme senere?',
      ].join(' '),
    basis: BASIS.forecast,
  },
  {
    id: 'bygging-hendelse',
    step: 'bygging',
    question: 'Hva gjør jeg når en hendelse kommer?',
    keywords: ['hendelse', 'hendelser', 'valg', 'velge', 'velger', 'stopper'],
    render: f =>
      [
        'Når en hendelse kommer, stopper byggingen til du har valgt. Hvert valg viser hva det gjør med prognosen nå og senere, i uker og MNOK, og jeg merker valget jeg anbefaler og sier hvorfor.',
        `Sammenlign valgene med det som er igjen av reserven, ${factValue(f, 'reserveLeftCost')} og ${factValue(f, 'reserveLeftWeeks')}, og med målene, ${factValue(f, 'targetCost')} og ${factValue(f, 'targetWeek')}.`,
        'Det er ditt valg; jeg anbefaler bare. En uke spart kan være verdt mer enn den koster, fordi rigg og drift løper hver uke.',
        'Det du bør veie: hva koster valget nå, og hva sparer det senere?',
      ].join(' '),
    basis: BASIS.options,
  },
  // R1 follow-up F5 and F8: the event the run waits at, and what each option leads to, from the card's figures.
  {
    id: 'bygging-valgene',
    step: 'bygging',
    question: 'Hva har skjedd, og hva fører valgene til?',
    keywords: [
      'skjedd',
      'skjer',
      'hendelsen',
      'valgene',
      'alternativene',
      'fører',
      'konsekvens',
      'konsekvensene',
      'funn',
      'funnet',
      'arkeologisk',
      'arkeologiske',
      'arkeologer',
      'kulturminne',
      'middelalder',
      'forurenset',
      'vind',
      'kran',
      'frost',
      'kulde',
      'streik',
      'fukt',
      'massivtre',
      'endringsønske',
      'endringen',
      'steinmasser',
      'rabatt',
      'fasade',
      'overskridelse',
    ],
    render: f => {
      const title = f.find(x => x.id === EVENT_FACT.title);
      if (!title) {
        return [
          'Ingen hendelse venter på valget ditt akkurat nå.',
          'Når byggingen stopper ved en hendelse, forteller jeg hva som har skjedd, hva det betyr på byggeplassen, og hva hvert valg fører til for ferdig uke, kostnad, reserve og milepæler, fordi et valg bare kan vurderes mot det det koster nå og sparer senere. Det samme står under hvert valg på kortet.',
          `Nå viser prognosen ${factValue(f, 'forecastCost')} og ferdig ${factValue(f, 'forecastWeek')}, og reserven har ${factValue(f, 'reserveLeftCost')} og ${factValue(f, 'reserveLeftWeeks')} igjen.`,
          'Det du bør veie før neste hendelse, er hvor mye av reserven du har råd til å bruke.',
        ].join(' ');
      }
      const options = f.filter(x => x.id.startsWith(EVENT_FACT.optionPrefix)).map(x => x.value);
      return [
        `${title.value}. ${factValue(f, EVENT_FACT.text)} ${factValue(f, EVENT_FACT.detail)}`,
        'Slik slår valgene ut i prognosen, regnet etter simuleringsreglene:',
        ...options,
        `Nå er det igjen ${factValue(f, 'reserveLeftCost')} og ${factValue(f, 'reserveLeftWeeks')} av reserven. Jeg anbefaler «${factValue(f, EVENT_FACT.recommended)}», men valget er ditt.`,
        'Prinsippet er det samme ved hver hendelse: reserven tar støyten før målene gjør det, og en forsinkelse koster mer enn den ser ut til, fordi hver uke på byggeplassen koster rigg og drift.',
        'Det du bør veie: hva koster valget nå, hva sparer det senere, og trenger du reserven til det som kan komme?',
      ].join(' ');
    },
    basis: BASIS.options,
  },
  { ...term('kritiskLinje', 'bygging', 'Hva er kritisk linje?'), id: 'term-kritiskLinje-bygging' },
  // Stage 3: the debrief's own chips, filled from the finished run as the debrief page shows it.
  {
    id: 'debrief-resultat',
    step: 'debrief',
    question: 'Hvorfor endte jeg der jeg endte?',
    keywords: ['endte', 'resultatet', 'sluttkostnad', 'sluttkostnaden', 'budsjettbroen', 'broen', 'årsak', 'årsaker'],
    render: f =>
      [
        `Prosjektet endte på ${factValue(f, 'finalCost')} og ferdig ${factValue(f, 'finalWeek')}, mot målene ${factValue(f, 'targetCost')} og ${factValue(f, 'targetWeek')}. Du endte ${factValue(f, 'costBand')} på kostnad og ${factValue(f, 'weekBand')} på tid.`,
        `Budsjettbroen deler avviket fra målet i fire årsaker: planen, tidsanslaget, hendelsene og valgene dine underveis. Størst utslag hadde «${factValue(f, 'cause.first.name')}» med ${factValue(f, 'cause.first.value')} og «${factValue(f, 'cause.second.name')}» med ${factValue(f, 'cause.second.value')}.`,
        `Reserven står som en egen linje under broen og er ingen årsak; av ${factValue(f, 'reserveBudget')} brukte du ${factValue(f, 'reserveUsed')}.`,
        'En slik etterkalkyle er vanlig praksis i byggeprosjekter, fordi du lærer mest av å se hvor avviket faktisk oppsto.',
        'Det du bør veie, er hvilke av årsakene du kunne styre, og hvilke du bare kunne planlegge for.',
      ].join(' '),
    basis: BASIS.debriefResult,
  },
  {
    id: 'debrief-viktigst',
    step: 'debrief',
    question: 'Hva betydde mest?',
    keywords: ['betydde', 'mest', 'viktigst', 'viktigste', 'beslutning', 'beslutningen', 'beslutninger', 'betydning'],
    render: f =>
      [
        'Jeg har regnet ut hva hver beslutning gjorde med resultatet ved å spille runden på nytt med ett valg byttet ut.',
        'Anslagene måler jeg mot det planen skjulte. Etasjer, bæresystem, tiltak og reserve sammenligner jeg med referanseplanens valg, og valgene ved hendelsene med det jeg anbefalte.',
        factValue(f, 'impact.any') === 'ja'
          ? `Den beslutningen som flyttet resultatet mest, var «${factValue(f, 'impact.name')}» (${factValue(f, 'impact.wording')}).`
          : IMPACT.empty,
        'Beslutningene rangeres etter hvor mye de flyttet kostnaden, fordi det er der forskjellen mellom valgene blir tydeligst.',
        'Det du bør veie, er om denne beslutningen var et bevisst valg, eller noe du kunne ha sett komme da du la planen.',
      ].join(' '),
    basis: BASIS.debriefImpact,
  },
  {
    id: 'debrief-tillit',
    step: 'debrief',
    question: 'Hvor godt fulgte jeg rådene dine?',
    keywords: ['fulgte', 'fulgt', 'rådene', 'rådet', 'råd', 'tillit', 'anbefalinger', 'anbefalingene', 'riktige'],
    render: f => {
      const v = (id: string) => factValue(f, `trust.${id}`);
      const count =
        v('any') === 'nei'
          ? 'Jeg ga ingen forslag eller anbefalinger i denne runden, så det er ingenting å telle.'
          : v('anyFollowed') === 'nei'
            ? `Av ${v('recommendations')} anbefalinger fulgte du ingen, og jeg hadde rett i ${v('right')} av dem.`
            : `Av ${v('recommendations')} anbefalinger fulgte du ${v('followed')}. Jeg hadde rett i ${v('right')} av dem, og ${v('rightNotFollowed')} av de riktige rådene fulgte du ikke.`;
      return [
        count,
        'Jeg teller både forslagene til varighet i tidsplanen og anbefalingene ved hendelsene.',
        `Et forslag til varighet var riktig når den faktiske varigheten avvek høyst ${v('deviation')} fra forslaget. En anbefaling ved en hendelse var riktig når den ville gitt samme eller lavere sluttkostnad enn valget ditt.`,
        'Poenget er ikke å følge rådene blindt, fordi en rådgiver også kan ta feil.',
        'Det du bør veie: hva fikk deg til å velge annerledes enn rådet, og holdt den grunnen?',
      ].join(' ');
    },
    basis: BASIS.debriefTrust,
  },
];

/** The chips of a stage 1 step, of stage 2 or of stage 3, in order. */
export const chipsFor = (step: AdviserTopic): readonly PreparedAnswer[] =>
  PREPARED.filter(a => a.step === step && a.chip !== false);

/** The prepared answer with this id, or undefined. */
export const preparedById = (id: string): PreparedAnswer | undefined => PREPARED.find(a => a.id === id);
