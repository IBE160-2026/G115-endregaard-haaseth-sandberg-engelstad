// R1 follow-ups F5 and F8 (2026-12-11): the events' concrete detail and the rule-based line per option.
import { describe, expect, it } from 'vitest';
import { type Consequence, consequenceText, EVENT_DETAIL } from './events';

const IDS = ['E1', 'E2', 'E3', 'E4', 'E5', 'E8', 'E9', 'E10', 'O1', 'O2'] as const;

describe('EVENT_DETAIL (F5)', () => {
  it('has one detail for every event the game can draw', () => {
    expect(Object.keys(EVENT_DETAIL).sort()).toEqual([...IDS].sort());
  });

  it.each(IDS)('%s has no digit: its figures come from the engine only (FR-17)', id => {
    expect(EVENT_DETAIL[id]).not.toMatch(/\d/);
    expect(EVENT_DETAIL[id]).not.toContain('!');
  });

  it('the archaeological find says what was found and who decides', () => {
    expect(EVENT_DETAIL.E4).toContain('middelalderbyen');
    expect(EVENT_DETAIL.E4).toContain('kulturminneloven');
    expect(EVENT_DETAIL.E4).toContain('Riksantikvaren');
  });
});

describe('consequenceText (F8)', () => {
  const base: Consequence = {
    bands: { week: 'on', cost: 'on' },
    reserveLeft: { cost: 2_500_000, weeks: 6 },
    milestonesInDanger: [],
  };

  it('names the bands and the reserve left, with no milestone clause when none is in danger', () => {
    expect(consequenceText(base)).toBe(
      'Fører til: ferdig uke «På mål» og sluttkostnad «På mål» mot målene. Reserve igjen: 2,5 MNOK · 6 uker.',
    );
  });

  it('says which part of the reserve is used up', () => {
    expect(consequenceText({ ...base, reserveLeft: { cost: 0, weeks: 0 } })).toContain(
      'Reserven blir brukt opp, både penger og tid.',
    );
    expect(consequenceText({ ...base, reserveLeft: { cost: 0, weeks: 2 } })).toContain(
      'Pengene i reserven blir brukt opp; igjen av tiden: 2 uker.',
    );
    expect(consequenceText({ ...base, reserveLeft: { cost: 1_000_000, weeks: 0 } })).toContain(
      'Tiden i reserven blir brukt opp; igjen av pengene: 1,0 MNOK.',
    );
  });

  it('names the milestones in danger and those that will be missed', () => {
    const text = consequenceText({
      ...base,
      bands: { week: 'clearly', cost: 'slightly' },
      milestonesInDanger: [
        { part: 'frame', state: 'atRisk' },
        { part: 'envelope', state: 'atRisk' },
        { part: 'ground', state: 'missed' },
      ],
    });
    expect(text).toContain('ferdig uke «Klart over» og sluttkostnad «Litt over»');
    expect(text).toContain('Milepælene «Råbygg ferdig» og «Tett bygg» kommer i fare.');
    expect(text).toContain('Milepælen «Grunnarbeid ferdig» blir ikke nådd.');
  });

  it('is deterministic: the same row gives the same line', () => {
    expect(consequenceText(base)).toBe(consequenceText({ ...base }));
  });
});
