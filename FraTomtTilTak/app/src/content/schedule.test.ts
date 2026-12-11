import { describe, expect, it } from 'vitest';
import { PARTS } from '../engine/concept';
import { shortReason } from './durations';
import {
  GANTT,
  MILESTONE_NAME,
  MILESTONES,
  missingReason,
  PART_NAME,
  scheduleRows,
  scheduleWarningInfo,
  USE_SUGGESTION,
} from './schedule';

const NBSP = '\u00a0';

describe('Tidsplan text', () => {
  it('names the six parts in R6 order', () => {
    expect(Object.values(PART_NAME)).toEqual([
      'Prosjektering og tillatelse',
      'Grunnarbeid',
      'Råbygg',
      'Tett bygg',
      'Teknikk og innredning',
      'Overlevering',
    ]);
  });

  it('counts missing parts in singular and plural, and is empty when none are missing', () => {
    expect(missingReason(6)).toBe('Fyll inn varighet for 6 hoveddeler til.');
    expect(missingReason(2)).toBe('Fyll inn varighet for 2 hoveddeler til.');
    expect(missingReason(1)).toBe('Fyll inn varighet for 1 hoveddel til.');
    expect(missingReason(0)).toBe('');
  });

  it('rows: dash until complete, then week and site overhead', () => {
    expect(scheduleRows({ estimatedWeek: null, targetWeek: 67, siteOverhead: null }).map(r => r.value)).toEqual([
      '–',
      'uke 67',
      '–',
    ]);
    expect(scheduleRows({ estimatedWeek: 58, targetWeek: 67, siteOverhead: 13_800_000 })).toEqual([
      { id: 'week', label: 'Ferdig (uten reserve)', value: 'uke 58' },
      { id: 'target', label: 'Mål', value: 'uke 67' },
      { id: 'siteOverhead', label: 'Rigg og drift i byggetiden', value: `13,8${NBSP}MNOK` },
    ]);
  });

  it('Gantt texts', () => {
    expect(GANTT.target(67)).toBe('mål uke 67');
    expect(GANTT.name(null)).toBe('Gantt-diagram, ikke ferdig utfylt');
    expect(GANTT.name(58)).toBe('Gantt-diagram, ferdig uke 58');
  });
});

describe('milestone texts (story 2.7)', () => {
  it('names the six milestones as R31 does', () => {
    expect(Object.values(MILESTONE_NAME)).toEqual([
      'Tillatelse klar',
      'Grunnarbeid ferdig',
      'Råbygg ferdig',
      'Tett bygg',
      'Teknikk og innredning ferdig',
      'Overlevert',
    ]);
  });

  it('writes the week texts with the shared week format', () => {
    expect(MILESTONES.beforeFinish(33)).toBe('Før planlagt ferdig (uke 33)');
    expect(GANTT.milestone(33)).toBe('uke 33');
    expect(MILESTONES.weekLabel('Tett bygg')).toBe('Uke for Tett bygg');
    expect(MILESTONES.removeLabel('Tett bygg')).toBe('Fjern Tett bygg');
  });
});

describe('the R9 InfoBar (story 3.3 part 2)', () => {
  it('names the part, the estimate, the reference and its source in short, with no rule id', () => {
    const info = scheduleWarningInfo({
      kind: 'warning',
      ruleId: 'R9',
      subject: 'frame',
      values: { estimate: 3, reference: 8, source: 'elvebredden' },
    });
    expect(info).toEqual({
      lead: 'Mye kortere enn referansen.',
      text: 'Råbygg: du har 3 uker, referansen er 8 uker (Elvebredden, Byggeindustrien 2025).',
    });
  });

  it('an estimate far above the reference says it is longer', () => {
    const info = scheduleWarningInfo({
      kind: 'warning',
      ruleId: 'R9',
      subject: 'interior',
      values: { estimate: 30, reference: 10, source: 'elvebredden' },
    });
    expect(info).toEqual({
      lead: 'Mye lengre enn referansen.',
      text: 'Teknikk og innredning: du har 30 uker, referansen er 10 uker (Elvebredden, Byggeindustrien 2025).',
    });
  });
});

describe('"Bruk forslaget" text (story 3.4)', () => {
  it('names the part and the suggested weeks for screen readers, starting with the visible label', () => {
    expect(USE_SUGGESTION.oneLabel('frame', 8)).toBe('Bruk forslaget for Råbygg: 8 uker');
    expect(USE_SUGGESTION.oneLabel('handover', 1)).toBe('Bruk forslaget for Overlevering: 1 uke');
    expect(USE_SUGGESTION.oneLabel('frame', 8).startsWith(USE_SUGGESTION.one)).toBe(true);
    expect(USE_SUGGESTION.allLabel.startsWith(USE_SUGGESTION.all)).toBe(true);
  });

  it('says the basis and the reason in words, without a rule id (story 3.10)', () => {
    expect(USE_SUGGESTION.basis(8, shortReason('frame', 'steel'))).toBe(
      'Fra Rådgivers forslag (referanse 8 uker): 1,2 uker per etasje, anslag',
    );
    for (const part of PARTS) expect(USE_SUGGESTION.basis(8, shortReason(part, 'steel'))).not.toMatch(/\b(R|S)\d/);
  });
});
