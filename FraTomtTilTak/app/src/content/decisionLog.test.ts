import { describe, expect, it } from 'vitest';
import type { Recommendation } from '../engine/adviser/recommend';
import { PARTS } from '../engine/concept';
import type { Part } from '../engine/data/params';
import type { CapWarning } from '../engine/options';
import { type Command, type EventDecided, type Playthrough, reduce, start } from '../engine/playthrough';
import { knownRisks } from '../engine/risks';
import { formatClock, LOG_TEXT, logCsv, logRows, warningLabel } from './decisionLog';

/** 13:00:00 in Oslo on 8 Dec 2026 (UTC+1), plus seconds. */
const T = Date.UTC(2026, 11, 8, 12, 0, 0);
const at = (s: number) => T + s * 1_000;

const estimates: Record<Part, number> = { permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 };

/** A stage 1 playthrough through approval, every command at its own second. */
function planned(frame = estimates.frame): Playthrough {
  const commands: Command[] = [
    { type: 'leaveStep', at: at(1), step: 'oppdrag' },
    { type: 'setFloors', at: at(2), floors: 7 },
    { type: 'setSystem', at: at(2), system: 'steel' },
    { type: 'leaveStep', at: at(3), step: 'konsept' },
    ...PARTS.map(
      (part): Command => ({ type: 'setDuration', at: at(4), part, weeks: part === 'frame' ? frame : estimates[part] }),
    ),
    { type: 'leaveStep', at: at(5), step: 'tidsplan' },
    ...knownRisks({ floors: 7, system: 'steel' }).map(
      (cr): Command => ({ type: 'setResponse', at: at(6), risk: cr.risk.id, response: 'accept' }),
    ),
    { type: 'setReserveWeeks', at: at(6), weeks: 4 },
    { type: 'setReserveCost', at: at(6), cost: 3_000_000 },
    { type: 'leaveStep', at: at(7), step: 'risiko' },
    { type: 'approvePlan', at: at(8) },
  ];
  return commands.reduce(reduce, start({ seed: 115, difficulty: 'medium' }));
}

/** A decided event built by hand, to fix the option, hire and warning. */
function decided(
  option: EventDecided['choice']['option'],
  h: number | undefined,
  recommended: string,
  warning: boolean,
) {
  return {
    at: at(20),
    kind: 'eventDecided',
    index: 0,
    event: { id: 'E1', part: 'frame' },
    choice: { option, h, effect: { cost: 0, idle: 0 } },
    recommendation: { values: { option: recommended } } as unknown as Recommendation,
    warning: warning ? ({ kind: 'warning', ruleId: 'R20', values: {} } as unknown as CapWarning) : null,
    warnings: [],
  } as unknown as EventDecided;
}

describe('the decision log rows (story 5.7)', () => {
  it('the time is the Oslo clock time of the entry', () => {
    expect(formatClock(at(5))).toBe('kl. 13:00:05');
  });

  it('an empty log has no rows, and the CSV has the header only', () => {
    expect(logRows([])).toEqual([]);
    expect(logCsv([])).toBe('﻿Tid;Hva;Valg;Rådgiver anbefalte;Varsel\r\n');
  });

  it('stage 1: one row per entry, in log order, with each step left and what it held', () => {
    const state = planned();
    const rows = logRows(state.log);
    expect(rows).toHaveLength(state.log.length);
    expect(rows.map(r => r[1])).toEqual([
      'Forlot Oppdrag',
      'Forlot Konsept',
      'Forlot Tidsplan',
      'Forlot Risiko og reserve',
      LOG_TEXT.approved,
    ]);
    expect(rows[0]).toEqual(['kl. 13:00:01', 'Forlot Oppdrag', '–', '', '']);
    expect(rows[1][2]).toBe('7 etasjer, stål');
    expect(rows[2][2]).toBe(
      'Prosjektering og tillatelse 12 uker, Grunnarbeid 10 uker, Råbygg 7 uker, Tett bygg 8 uker, Teknikk og innredning 8 uker, Overlevering 4 uker',
    );
    expect(rows[3][2]).toMatch(/: aksepter, .*reserve 4 uker og 3,0+\sMNOK$/);
  });

  it('a plan approved with an estimate far from its reference names the warning without figures', () => {
    const rows = logRows(planned(2).log);
    expect(rows.at(-1)?.[4]).toContain('Råbygg er langt fra referansen');
  });

  it('a hire shows the workers and the AI recommendation by name; heavy overtime its warning', () => {
    expect(logRows([decided('hire', 12, 'overtime', false)])[0].slice(1)).toEqual([
      'Råbygg tar lengre tid enn du anslo',
      'Leie inn arbeidere (12 arbeidere)',
      'Overtid',
      '',
    ]);
    expect(logRows([decided('heavyOvertime', undefined, 'delay', true)])[0][4]).toBe('Over grensen for overtid.');
  });

  it('FR-33 reaching the site capacity is one row, and one line in the file', () => {
    const entry = {
      at: at(30),
      kind: 'capacityReached',
      index: 0,
      part: 'frame',
      recommendation: null,
      warnings: [],
    } as const;
    const rows = logRows([entry]);
    expect(rows).toEqual([
      [formatClock(at(30)), 'Nådde plassen på byggeplassen', 'Råbygg', '–', 'Høyst 40 arbeidere samtidig'],
    ]);
    const lines = logCsv(rows).split('\r\n').filter(Boolean);
    expect(lines).toHaveLength(2);
    expect(lines.filter(l => l.includes(LOG_TEXT.capacityReached))).toHaveLength(1);
  });

  it('every warning rule gets a short label', () => {
    expect(
      ['R4:height', 'R4:coverage', 'R9:ground', 'FR-36:reserve', 'FR-36:E5', 'FR-13:cost', 'FR-13:week'].map(k =>
        warningLabel(k as Parameters<typeof warningLabel>[0]),
      ),
    ).toEqual([
      'Over høydegrensen',
      'Over grensen for bebygd areal',
      'Grunnarbeid er langt fra referansen',
      'Reserven mangler uker eller penger',
      'Forurenset grunn: tiltaket koster mer enn risikoen',
      'Budsjettet er over målet',
      'Ferdigstillelsen er etter målet',
    ]);
  });
});

describe('the decision log file (story 5.7, spine convention)', () => {
  it('UTF-8 BOM, ; separators, CRLF, a header and one line per log entry', () => {
    const state = planned();
    const csv = logCsv(logRows(state.log));
    expect(csv.startsWith('﻿Tid;Hva;Valg;Rådgiver anbefalte;Varsel\r\n')).toBe(true);
    expect(csv.endsWith('\r\n')).toBe(true);
    expect(csv.split('\r\n').filter(Boolean)).toHaveLength(state.log.length + 1);
  });

  it('a field with ; or " is quoted, and quotes are doubled', () => {
    const csv = logCsv([['kl. 13:00:00', 'a;b', 'si "hei"', 'linje\nto', 'enkel']]);
    expect(csv.split('\r\n')[1]).toBe('kl. 13:00:00;"a;b";"si ""hei""";"linje\nto";enkel');
  });
});
