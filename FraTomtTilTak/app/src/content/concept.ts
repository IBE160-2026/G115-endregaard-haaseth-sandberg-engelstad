// Student-facing text for the Konsept step (AD-16, story 2.5). Norwegian, "du", numbers first,
// no exclamation marks. Wording from EXPERIENCE.md (Voice and Tone, State Patterns) and the
// direction mock's Konsept step. It takes plain values, so content does not import ui.

import type { Breach } from '../engine/concept';
import type { System } from '../engine/data/params';
import { formatInt, formatNokAsMnok, formatWeek } from './format';

export const CONCEPT = {
  intro: 'Velg høyde og bæresystem. Tallene oppdateres med en gang.',
  plotHeading: 'Tomta',
  floorsLabel: 'Antall etasjer',
  /** The number field's own name, so it is not read as a second slider. */
  floorsNumberLabel: 'Antall etasjer, skriv et tall fra 3 til 8',
  systemLegend: 'Bæresystem',
  tableCaption: 'Konsekvens mot målene',
  next: 'Neste: Tidsplan',
} as const;

/** The radio labels, in the order they are offered. */
export const SYSTEM_LABEL: Record<System, string> = {
  cast: 'Plasstøpt betong',
  precast: 'Prefab betong',
  steel: 'Stål',
  clt: 'Massivtre (CLT)',
};

/** The plot card's facts: price per m² of plot, maximum %BYA and maximum height. */
export function plotFacts(pricePerM2: number, maxBya: number, maxHeightM: number): readonly string[] {
  return [`${formatInt(pricePerM2)} kr/m² tomt`, `maks ${maxBya} % BYA`, `maks ${maxHeightM} m høyde`];
}

/** What the consequence table shows; money in whole NOK, areas in m², height in m. */
export interface ConceptRows {
  readonly plotArea: number;
  readonly plotCost: number;
  readonly buildingCost: number;
  readonly height: number;
  /** The height limit when the height breaks it, else null. */
  readonly heightLimit: number | null;
  readonly week: number;
  readonly siteOverheadPerWeek: number;
}

export type RowId = 'plotArea' | 'plotCost' | 'buildingCost' | 'height' | 'week' | 'siteOverhead';

/** The table's rows in order: label and value. The week row gets its band badge from the caller. */
export function conceptRows(r: ConceptRows): readonly { id: RowId; label: string; value: string }[] {
  return [
    { id: 'plotArea', label: 'Tomteareal', value: `${formatInt(r.plotArea)} m²` },
    { id: 'plotCost', label: 'Tomtekostnad', value: formatNokAsMnok(r.plotCost) },
    { id: 'buildingCost', label: 'Byggekostnad', value: formatNokAsMnok(r.buildingCost) },
    {
      id: 'height',
      label: 'Høyde',
      value: r.heightLimit === null ? `${r.height} m` : `${r.height} m (maks ${r.heightLimit} m)`,
    },
    { id: 'week', label: 'Ferdig', value: formatWeek(r.week) },
    { id: 'siteOverhead', label: 'Rigg og drift', value: `${formatNokAsMnok(r.siteOverheadPerWeek)} per uke` },
  ];
}

/** The red InfoBar for a zoning breach: a bold lead and one sentence. */
export function breachInfo(b: Breach, floors: number): { lead: string; text: string } {
  if (b.limit === 'height') {
    return {
      lead: 'Over høydegrensen.',
      text: `${floors} etasjer gir ${b.value} m; tomta tillater maks ${b.max} m.`,
    };
  }
  return {
    lead: 'For stort tomteareal.',
    text: `Konseptet trenger ${formatInt(b.value)} m² tomt; tomta har maks ${formatInt(b.max)} m².`,
  };
}

/** The reason under a blocked "Neste" for a breach. */
export function blockedReason(b: Breach, maxFloorsWithin: number): string {
  return b.limit === 'height'
    ? `Velg ${maxFloorsWithin} etasjer eller færre for å gå videre.`
    : 'Velg flere etasjer for å gå videre.';
}
