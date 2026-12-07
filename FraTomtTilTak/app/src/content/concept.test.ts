import { describe, expect, it } from 'vitest';
import { blockedReason, breachInfo, conceptRows, plotFacts } from './concept';

// Fixed inputs and exact strings, so a swapped field, label or order fails here (story 2.5).
const NBSP = ' ';

describe('conceptRows', () => {
  it('5 floors, cast: labels, values and order', () => {
    const rows = conceptRows({
      plotArea: 767,
      plotCost: 107_380_000,
      buildingCost: 68_532_000,
      height: 20,
      heightLimit: null,
      week: 60,
      siteOverheadPerWeek: 300_000,
    });
    expect(rows.map(r => [r.id, r.label, r.value])).toEqual([
      ['plotArea', 'Tomteareal', '767 m²'],
      ['plotCost', 'Tomtekostnad', `107,4${NBSP}MNOK`],
      ['buildingCost', 'Byggekostnad', `68,5${NBSP}MNOK`],
      ['height', 'Høyde', '20 m'],
      ['week', 'Ferdig', 'uke 60'],
      ['siteOverhead', 'Rigg og drift', `0,3${NBSP}MNOK per uke`],
    ]);
  });

  it('names the height limit when it is broken', () => {
    const rows = conceptRows({
      plotArea: 479,
      plotCost: 1,
      buildingCost: 1,
      height: 32,
      heightLimit: 28,
      week: 58,
      siteOverheadPerWeek: 300_000,
    });
    expect(rows.find(r => r.id === 'height')?.value).toBe('32 m (maks 28 m)');
  });
});

describe('plot card and breaches', () => {
  it('plotFacts: price per m² of plot, %BYA and height', () => {
    expect(plotFacts(140_000, 60, 28)).toEqual([`140${NBSP}000 kr/m² tomt`, 'maks 60 % BYA', 'maks 28 m høyde']);
  });

  it('height breach: InfoBar and reason', () => {
    expect(breachInfo({ limit: 'height', value: 32, max: 28 }, 8)).toEqual({
      lead: 'Over høydegrensen.',
      text: '8 etasjer gir 32 m; tomta tillater maks 28 m.',
    });
    expect(blockedReason({ limit: 'height', value: 32, max: 28 }, 7)).toBe(
      'Velg 7 etasjer eller færre for å gå videre.',
    );
  });

  it('footprint breach (not reachable with 3–8 floors, kept for any Breach): InfoBar and reason', () => {
    expect(breachInfo({ limit: 'footprint', value: 3833, max: 2000 }, 1)).toEqual({
      lead: 'For stort tomteareal.',
      text: `Konseptet trenger 3${NBSP}833 m² tomt; tomta har maks 2${NBSP}000 m².`,
    });
    expect(blockedReason({ limit: 'footprint', value: 3833, max: 2000 }, 7)).toBe(
      'Velg flere etasjer for å gå videre.',
    );
  });
});
