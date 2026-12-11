import { describe, expect, it } from 'vitest';
import type { ImpactRow } from '../engine/debrief/types';
import { DEBRIEF_FIXTURE } from '../ui/surfaces/debrief.fixture';
import { PLAN_ACTUAL } from './debriefPlan';
import {
  BRIDGE,
  BRIDGE_LABEL,
  bridgeValue,
  DEBRIEF_FIGURES,
  DEBRIEF_SECTIONS,
  decisionName,
  IMPACT,
  impactWording,
  RESULT,
} from './debrief';
import { formatNokAsMnokNumber, formatNokDeltaAsMnok } from './format';
import { OPPORTUNITY_TITLE, OPTION_NAME } from './events';

// Story 5.4: the debrief's wordings. Figures from simulation-rules.md examples (d) and (k).
const nbsp = (s: string) => s.replaceAll(' ', ' ');

const row = (r: Partial<ImpactRow> & Pick<ImpactRow, 'decision' | 'basis'>): ImpactRow => ({
  nok: 0,
  weeks: 0,
  small: false,
  ...r,
});

describe('debrief formats', () => {
  it('signs a change in MNOK with 1 decimal; totals stay plain', () => {
    expect(nbsp(formatNokDeltaAsMnok(4_800_000))).toBe('+4,8 MNOK');
    expect(nbsp(formatNokDeltaAsMnok(-7_646_000))).toBe('−7,6 MNOK');
    expect(nbsp(formatNokDeltaAsMnok(554_000))).toBe('+0,6 MNOK');
    expect(nbsp(formatNokDeltaAsMnok(40_000))).toBe('0,0 MNOK');
    expect(nbsp(bridgeValue(171_000_000, true))).toBe('171,0 MNOK');
    expect(formatNokAsMnokNumber(3_000_000)).toBe('3,0');
  });

  it('the reserve line reads "3,0 av 3,0 MNOK brukt" (example (d))', () => {
    expect(nbsp(BRIDGE.reserve(3_000_000, 3_000_000))).toContain('3,0 av 3,0 MNOK brukt');
  });
});

describe('impact wording (example (k))', () => {
  it('an estimate that was too low says what the plan hid', () => {
    const r = row({ decision: { kind: 'estimate', part: 'ground' }, basis: 'estimate', nok: 1_800_000, weeks: 6 });
    expect(nbsp(impactWording(r))).toBe('Planen skjulte 6 uker og 1,8 MNOK (faktisk varighet mot anslaget)');
    expect(decisionName(r.decision)).toBe('Grunnarbeid, anslag');
  });

  it('an estimate that was too high says the plan was cautious', () => {
    const r = row({ decision: { kind: 'estimate', part: 'frame' }, basis: 'estimate', nok: -600_000, weeks: -2 });
    expect(nbsp(impactWording(r))).toBe('Planen var 2 uker for forsiktig (0,6 MNOK)');
  });

  it('a stage 1 response compares with the reference choice (decision 2026-12-07)', () => {
    const r = row({
      decision: { kind: 'response', risk: 'E5', alternative: 'reduce' },
      basis: 'result',
      nok: -960_000,
      weeks: -2,
    });
    expect(nbsp(impactWording(r))).toBe('Med Redusere i stedet: 1,0 MNOK og 2 uker mindre');
    expect(decisionName(r.decision)).toBe('Forurenset grunn, tiltak');
  });

  it('a stage 2 row compares with the adviser and names both directions when they differ', () => {
    const r = row({
      decision: { kind: 'event', event: 'E8', alternative: 'now' },
      basis: 'result',
      nok: -400_000,
      weeks: 2,
    });
    expect(nbsp(impactWording(r))).toBe('Med Ta endringen nå i stedet: 0,4 MNOK mindre og 2 uker mer');
  });

  it('a row without a week or cost change says the other stays the same', () => {
    const cost = row({ decision: { kind: 'system', alternative: 'steel' }, basis: 'result', nok: 1_200_000 });
    expect(nbsp(impactWording(cost))).toBe('Med Stål i stedet: 1,2 MNOK mer, samme ferdigstillelse');
    const weeks = row({ decision: { kind: 'floors', alternative: 7 }, basis: 'result', weeks: 3 });
    expect(impactWording(weeks)).toBe('Med 7 etasjer i stedet: 3 uker mer, samme kostnad');
  });

  it('a small row reads "liten betydning" instead of figures', () => {
    const r = row({
      decision: { kind: 'estimate', part: 'frame' },
      basis: 'estimate',
      nok: 600_000,
      weeks: 2,
      small: true,
    });
    expect(impactWording(r)).toBe(IMPACT.small);
    expect(IMPACT.small).toBe('liten betydning');
  });
});

describe('a cost that rounds to 0,0 MNOK is left out', () => {
  it('an estimate row with no cost (the permit) reads only the weeks', () => {
    // On purpose a row the UI cannot reach (a permit estimate under 12, §1.1): the wording handles any row it is given.
    const hid = row({ decision: { kind: 'estimate', part: 'permit' }, basis: 'estimate', weeks: 4 });
    expect(impactWording(hid)).toBe('Planen skjulte 4 uker (faktisk varighet mot anslaget)');
    const cautious = row({
      decision: { kind: 'estimate', part: 'permit' },
      basis: 'estimate',
      nok: -40_000,
      weeks: -4,
    });
    expect(impactWording(cautious)).toBe('Planen var 4 uker for forsiktig');
  });

  it('a result row whose cost rounds to 0,0 says the cost stays the same', () => {
    const r = row({
      decision: { kind: 'event', event: 'E8', alternative: 'now' },
      basis: 'result',
      nok: -40_000,
      weeks: 4,
    });
    expect(impactWording(r)).toBe('Med Ta endringen nå i stedet: 4 uker mer, samme kostnad');
  });
});

describe('debrief voice', () => {
  it('has no exclamation marks and no pass/fail wording', () => {
    const texts = [
      BRIDGE.intro,
      BRIDGE.sum,
      BRIDGE.reserve(1, 2),
      IMPACT.intro,
      IMPACT.empty,
      IMPACT.small,
      BRIDGE.chartName([{ label: 'Mål', value: '171,0' }]),
      RESULT.cost,
      RESULT.week,
      RESULT.intro,
      RESULT.target('uke 67'),
      ...Object.values(DEBRIEF_SECTIONS),
      ...Object.values(DEBRIEF_FIGURES),
      ...Object.values(BRIDGE_LABEL),
      ...DEBRIEF_FIXTURE.impact.flatMap(r => [
        impactWording({ ...r, small: false }),
        impactWording(r),
        decisionName(r.decision),
      ]),
    ].join(' ');
    expect(texts).not.toMatch(/!|bestått|ikke bestått|strøk|godkjent|flott|bra jobbet/i);
  });

  it('the bridge intro says the total bars do not start at zero', () => {
    expect(BRIDGE.intro).toContain('starter ikke på null');
  });
});

describe('Epic 4 names (story 5.4 on real data)', () => {
  it('an opportunity and heavy overtime are named as on the event card', () => {
    const o1: ImpactRow = {
      decision: { kind: 'event', event: 'O1', alternative: 'decline' },
      basis: 'result',
      nok: 1_000_000,
      weeks: 0,
      small: false,
    };
    expect(decisionName(o1.decision)).toBe(`${OPPORTUNITY_TITLE.O1}, valg`);
    expect(impactWording(o1)).toContain(`Med ${OPTION_NAME.decline} i stedet`);
    const heavy: ImpactRow = { ...o1, decision: { kind: 'event', event: 'E1', alternative: 'heavyOvertime' } };
    expect(impactWording(heavy)).toContain(`Med ${OPTION_NAME.heavyOvertime} i stedet`);
  });
});

describe('milestone line (playtest of 97cc61f)', () => {
  it('names the planned and the actual week without repeating «ferdig»', () => {
    const line = PLAN_ACTUAL.milestoneLine('Råbygg ferdig', 33, 37).replaceAll(' ', ' ');
    expect(line).toBe('Råbygg ferdig: planlagt uke 33, faktisk uke 37');
  });
});
