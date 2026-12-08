import { describe, expect, it } from 'vitest';
import { CALL_OUT, callOutText } from './callOut';
import { CALL_OUT as WALK_CALL_OUT } from './walk';

const IDS = ['E1', 'E2', 'E3', 'E4', 'E5', 'E8', 'E9', 'E10', 'O1', 'O2'] as const;

describe('event call-outs (story 4.11 part B)', () => {
  it('every event has one speaker and one line', () => {
    expect(Object.keys(CALL_OUT).sort()).toEqual([...IDS].sort());
    for (const id of IDS) {
      expect(CALL_OUT[id].who.length).toBeGreaterThan(0);
      expect(CALL_OUT[id].line.length).toBeGreaterThan(0);
    }
  });

  it('the lines follow the content rules: no exclamation marks, no figures, "du" not "De"', () => {
    for (const id of IDS) {
      const { who, line } = CALL_OUT[id];
      expect(`${who} ${line}`).not.toMatch(/[!0-9]/);
      expect(line).not.toMatch(/\b(De|Dem|Deres)\b/);
      expect(line).toMatch(/[.]$/);
    }
  });

  it('the live region reads "who: line"', () => {
    expect(callOutText(CALL_OUT.E5)).toBe('Arbeider i byggegropen: Her er det forurenset masse. Vi må stoppe.');
  });

  it('the prototype uses the same lines', () => {
    expect(WALK_CALL_OUT).toBe(CALL_OUT);
  });
});
