// Why each reference duration is what it is (story 3.10, Oskar 2026-12-07). The reasons come from the
// source column of simulation-rules.md (S20–S23) and the listed projects in engine/data/references.ts,
// with the research behind them (research-referanseprosjekter, V1 and V8–V10). Every figure is read
// from params or references; where the rules mark a figure [ESTIMATE], the text says "anslag".
// B1: the same sources, said for the R9 schedule warning (Varsel, Tidsplan InfoBar, Plan mot faktisk).

import { type Concept, footprint } from '../engine/concept';
import { type Part, params, type System } from '../engine/data/params';
import {
  type FigureKind,
  genericSources,
  type Reference,
  references,
  type ScheduleSourceId,
} from '../engine/data/references';
import { formatInt, formatWeeks, formatWeeksTenths } from './format';
import { PART_NAME } from './schedule';

/** The law behind the permit phase (S20: Oslo kommune, statutory processing time). */
export const PERMIT_LAW = 'plan- og bygningsloven § 21-7';

/** The parts that are shares of the reference period (S22), in R6 order. */
export const SHARE_PARTS = ['ground', 'envelope', 'interior', 'handover'] as const satisfies readonly Part[];

const project = (id: string): Reference => {
  const r = references.find(p => p.id === id);
  if (!r) throw new Error(`No listed project ${id}`);
  return r;
};

/** Weeks per floor for a system (S23), e.g. "1,2 uker". */
export const perFloor = (system: System) => formatWeeksTenths(params.S23.value[system]);

/** Where each system's rate per floor comes from, said as the rules rate it (all are estimates). */
function frameSource(system: System): string {
  const valle = project('valle-wood');
  switch (system) {
    case 'cast':
      return 'plasstøpt betong må forskales og støpes etasje for etasje; tallet er et anslag fra referanseprosjekter';
    case 'precast':
      return 'prefab betong ligger mellom plasstøpt og stål; tallet er et anslag';
    case 'steel':
      return 'stål med hulldekker monteres raskt; tallet er et anslag fra bransjetall';
    case 'clt':
      return `massivtre kan gå raskt, men ${valle.name} i ${valle.place}, et kontorbygg i massivtre, brukte lenger tid enn planlagt; tallet er et anslag`;
  }
}

/** The share of the reference period for a part, e.g. "25 %". */
const share = (part: (typeof SHARE_PARTS)[number]) => `${formatInt(params.S22.value[part])} %`;

/** The reference period the shares are taken of (S21), e.g. "52 uker". */
export const referencePeriod = () => formatWeeksTenths(params.S21.value).replace(',0', '');

/** The three reasons in full sentences, for the Forslag and the prepared answer. */
export function durationReasons(
  floors: number,
  system: System,
  weeks: Readonly<Record<Part, number>>,
): {
  permit: string;
  frame: string;
  shares: string;
  sharesSource: string;
} {
  const elvebredden = project('elvebredden');
  const shareList = SHARE_PARTS.map(p => `${PART_NAME[p].toLowerCase()} ${formatWeeks(weeks[p])} (${share(p)})`);
  return {
    permit: `${PART_NAME.permit} tar ${formatWeeks(weeks.permit)}: det er kommunens lovfestede frist for å behandle en søknad om rammetillatelse (${PERMIT_LAW}).`,
    frame: `${PART_NAME.frame} tar ${formatInt(floors)} etasjer × ${perFloor(system)} = ${formatWeeks(weeks.frame)}: ${frameSource(system)}.`,
    shares: `${capitalise(joinList(shareList))} er andeler av en referansebyggetid på ${referencePeriod()}.`,
    sharesSource: `Fordelingen er fra ett prosjekt, ${elvebredden.name} i ${elvebredden.place}, så den er et anslag.`,
  };
}

/** A short reason for one part, for the note under a row whose value is the taken suggestion. */
export function shortReason(part: Part, system: System): string {
  if (part === 'permit') return `kommunens frist for rammetillatelse, ${PERMIT_LAW}`;
  if (part === 'frame') return `${perFloor(system)} per etasje, anslag`;
  return `${share(part)} av ${referencePeriod()}, anslag fra ${project('elvebredden').name}`;
}

const KIND_WORD: Record<FigureKind, string> = { reported: 'rapportert', planned: 'planlagt' };

/** Tenths of a week, whole weeks without a decimal: 30 → "3 uker", 25 → "2,5 uker". */
const tenthsAsWeeks = (tenths: number) => (tenths % 10 === 0 ? formatWeeks(tenths / 10) : formatWeeksTenths(tenths));

/** How many times as long, in words where it reads better: 2 → "dobbelt så lang tid". */
const timesAsLong = (n: number) => (n === 2 ? 'dobbelt så lang tid' : `${formatInt(n)} ganger så lang tid`);

/**
 * What an R9 warning's reference rests on, as one sentence for the Varsel (B1, research §D): name, figure,
 * kind, source and year. A frame figure per floor stands beside the student's floor size (§D.3);
 * cast-in-place is generic, since no named project exists (§D.4).
 */
export function scheduleSourceText(source: ScheduleSourceId, part: Part, concept: Concept): string {
  if (source === 'pbl-21-7') {
    const law = genericSources[source];
    return `Referansen er kommunens lovfestede frist for å behandle en søknad om rammetillatelse (${PERMIT_LAW}, ${law.source}).`;
  }
  if (source === 'tu-2015') {
    const tu = genericSources[source];
    return `Referansen er generell, siden ingen navngitte kontorbygg i plasstøpt betong har oppgitt byggetid: plasstøpte betongrammer tar typisk om lag ${timesAsLong(tu.castToTimber)} som massivtre (${tu.source}, ${tu.year}).`;
  }
  const r = project(source);
  if (part !== 'frame')
    return `Andelen av byggetiden er et anslag fra ett prosjekt, ${r.name} i ${r.place} (${r.source} ${r.year}).`;
  const f = r.frame;
  if (!f) throw new Error(`${r.name} has no frame figure`);
  const per = `${tenthsAsWeeks(f.weeksPerFloor)} per etasje på om lag ${formatInt(f.floorAreaM2)} m²`;
  // Valle Wood's frame took longer than planned (TU, 2018); that is the point of citing it.
  const did = source === 'valle-wood' ? `planla ${per} og brukte lenger tid` : `brukte om lag ${per}`;
  return `${r.name} i ${r.place} ${did} (${KIND_WORD[f.kind]}, ${f.source} ${f.year}); dine etasjer er på ${formatInt(footprint(concept))} m².`;
}

/** The same source in a few words, for the Tidsplan InfoBar and the debrief, e.g. "Elvebredden, Byggeindustrien 2025". */
export function scheduleSourceShort(source: ScheduleSourceId): string {
  if (source === 'pbl-21-7') return PERMIT_LAW;
  if (source === 'tu-2015') return `${genericSources[source].source} ${genericSources[source].year}`;
  const r = project(source);
  // The frame figure's own source where there is one (Valle Wood: TU 2018, not NCC 2019).
  const { source: by, year } = r.frame ?? r;
  return `${r.name}, ${by} ${year}`;
}

/** About how many months `weeks` of construction is (a week is 7 of a month's 30.44 days), e.g. 46 → 11. */
export const monthsOf = (weeks: number) => Math.round((weeks * 7) / 30.44);

/** A listed project as one comparable line, e.g. "Statens hus Nordfjordeid: 1 880 m², 3 etasjer i stål, bygget på 11 måneder". */
export function projectLine(id: string): string {
  const r = project(id);
  const size = [
    `${formatInt(r.areaM2)} m²`,
    r.floors ? `${formatInt(r.floors)} etasjer${r.system ? ` ${SYSTEM_IN[r.system]}` : ''}` : '',
  ]
    .filter(Boolean)
    .join(', ');
  const time =
    r.durationMonths === undefined
      ? ''
      : `, ${r.durationKind === 'planned' ? 'planlagt til' : 'bygget på'} ${formatInt(r.durationMonths)} måneder`;
  const where = r.name.includes(r.place) ? r.name : `${r.name}, ${r.place}`;
  return `${where}: ${size}${time}`;
}

const SYSTEM_IN: Record<System, string> = {
  cast: 'i plasstøpt betong',
  precast: 'i prefab betong',
  steel: 'i stål',
  clt: 'i massivtre',
};

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Joins items as Norwegian prose: "a, b og c". */
function joinList(items: readonly string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} og ${items.at(-1)}`;
}
