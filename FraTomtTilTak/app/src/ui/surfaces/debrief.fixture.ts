// The debrief preview's data (story 5.4) until stories 5.1 and 5.3 compute it: worked examples (d) and (k)
// in planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md, copied as whole NOK.
// - (d) "The bridge" and "Reserve line": target 171.000, causes −7.646 / +4.800 / +5.646
//   / +0.554, final 174.354 at week 69 against week 67, all 3.000 of the reserve used.
// - (k) ranking table: ten rows, rows 4–10 small.
// The figures follow the simulation rules, not epics.md story 5.1 (stale, see epic-5-context.md).
// It stays test data until `derive` returns a DebriefView; no URL opens it (the old `debrief` switch is gone).
import type { DebriefView, ImpactRow } from '../../engine/debrief/types';
import { costBand, targets, weekBand } from '../../engine/targets';

const target = targets();
const final = { cost: 174_354_000, week: 69 };

/** Example (k), in rank order. */
const impact: readonly ImpactRow[] = [
  { decision: { kind: 'estimate', part: 'ground' }, basis: 'estimate', nok: 1_800_000, weeks: 6, small: false },
  { decision: { kind: 'estimate', part: 'interior' }, basis: 'estimate', nok: 1_500_000, weeks: 5, small: false },
  {
    decision: { kind: 'response', risk: 'E5', alternative: 'reduce' },
    basis: 'result',
    nok: -960_000,
    weeks: -2,
    small: false,
  },
  { decision: { kind: 'estimate', part: 'frame' }, basis: 'estimate', nok: 600_000, weeks: 2, small: true },
  { decision: { kind: 'estimate', part: 'envelope' }, basis: 'estimate', nok: 600_000, weeks: 2, small: true },
  {
    decision: { kind: 'event', event: 'E8', alternative: 'now' },
    basis: 'result',
    nok: -400_000,
    weeks: 2,
    small: true,
  },
  { decision: { kind: 'estimate', part: 'handover' }, basis: 'estimate', nok: 300_000, weeks: 1, small: true },
  {
    decision: { kind: 'event', event: 'E5', alternative: 'alternative' },
    basis: 'result',
    nok: -100_000,
    weeks: -2,
    small: true,
  },
  {
    decision: { kind: 'response', risk: 'E2', alternative: 'reduce' },
    basis: 'result',
    nok: 100_000,
    weeks: 0,
    small: true,
  },
  {
    decision: { kind: 'event', event: 'E1', alternative: 'overtime' },
    basis: 'result',
    nok: -54_000,
    weeks: -2,
    small: true,
  },
];

/** Examples (d) and (k) as the debrief shows them. */
export const DEBRIEF_FIXTURE: DebriefView = {
  targets: target,
  final,
  bands: { cost: costBand(final.cost, target), week: weekBand(final.week, target) },
  bridge: {
    causes: [
      { cause: 'plan', nok: -7_646_000 },
      { cause: 'estimate', nok: 4_800_000 },
      { cause: 'events', nok: 5_646_000 },
      { cause: 'decisions', nok: 554_000 },
    ],
    reserve: { budget: 3_000_000, used: 3_000_000 },
  },
  impact,
};
