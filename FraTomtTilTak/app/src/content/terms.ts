// The technical terms the student meets, each explained in plain Norwegian (NFR-9, UX-DR17, AD-16).
// The first occurrence on each card is marked and opens this text; the adviser's term chips (Epic 3)
// answer with the same text. `matches` are the written forms the term is found by.

export type TermId = 'bta' | 'bra' | 'bya' | 'kritiskLinje' | 'clt' | 'reserve' | 'riggOgDrift' | 'mnok';

export interface Term {
  /** The term as the explanation names it. */
  readonly name: string;
  /** The written forms that count as the term, matched as whole words. */
  readonly matches: readonly string[];
  /** Abbreviations match only in capitals ("BRA", never "bra"); words in any case. */
  readonly caseSensitive: boolean;
  /** One or two short sentences, "du", no new jargon. */
  readonly explanation: string;
}

export const TERMS: Record<TermId, Term> = {
  bta: {
    name: 'BTA',
    matches: ['BTA'],
    caseSensitive: true,
    explanation: 'Bruttoareal: hele gulvflaten i bygget, målt til utsiden av ytterveggene.',
  },
  bra: {
    name: 'BRA',
    matches: ['BRA'],
    caseSensitive: true,
    explanation: 'Bruksareal: gulvflaten innenfor ytterveggene, altså det arealet som kan brukes.',
  },
  bya: {
    name: '%BYA',
    matches: ['%BYA', '% BYA', 'BYA'],
    caseSensitive: true,
    explanation: 'Bebygd areal i prosent av tomta: hvor stor del av tomta bygget får dekke.',
  },
  kritiskLinje: {
    name: 'Kritisk linje',
    matches: ['kritisk linje'],
    caseSensitive: false,
    explanation:
      'Arbeidene som må gjøres etter hverandre, uten ledig tid imellom. Blir ett av dem en uke forsinket, blir bygget ferdig en uke senere.',
  },
  clt: {
    name: 'CLT',
    matches: ['CLT'],
    caseSensitive: true,
    explanation: 'Massivtre: store, tykke plater av tre limt sammen i lag, brukt som vegger og gulv mellom etasjene.',
  },
  reserve: {
    name: 'Reserve',
    matches: ['reserve'],
    caseSensitive: false,
    explanation: 'Tid og penger du setter av i planen til det som kan gå galt.',
  },
  riggOgDrift: {
    name: 'Rigg og drift',
    matches: ['rigg og drift'],
    caseSensitive: false,
    explanation: 'Det det koster å holde byggeplassen i gang hver uke: brakker, kran, strøm og ledelse.',
  },
  mnok: {
    name: 'MNOK',
    matches: ['MNOK'],
    caseSensitive: true,
    explanation: 'Millioner kroner. 1\u00a0MNOK er 1\u00a0000\u00a0000 kr.',
  },
};

export const TERM_IDS = Object.keys(TERMS) as TermId[];
