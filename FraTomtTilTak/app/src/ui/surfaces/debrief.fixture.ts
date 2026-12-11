// The debrief preview's data (story 5.4) until stories 5.1 and 5.3 compute it: worked examples (d) and (k)
// in planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md, copied as whole NOK.
// - (d) "The bridge" and "Reserve line": target 171.000, causes −7.646 / +4.800 / +5.536
//   / +0.664 (rules revision 14), final 174.354 at week 69 against week 67, all 3.000 of the reserve used.
// - (k) ranking table: ten rows, rows 4–10 small.
// - Story 5.6's fields for (d): AI path, trust 9 / 1 / 7 / 6, goals, risks and events (see below).
// The figures follow the simulation rules, not epics.md story 5.1 (stale, see epic-5-context.md).
// When `derive` returns a DebriefView this stays as test data; the `?ramme&debrief` switch goes.
import type { DebriefView, ImpactRow } from '../../engine/debrief/types';
import { aiOwnPlan, costBand, targets, weekBand } from '../../engine/targets';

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
  // R1 follow-up F9: the plan of examples (c) and (d), 166.354 at week 53 (49 + 4 reserve weeks); the result is 16 weeks
  // and 8.000 over it: clearly over on the week (limit 56), slightly on cost (limit 174.672), so `bad`.
  planResult: {
    plan: { week: 53, cost: 166_354_000 },
    reserve: { weeks: 4, cost: 3_000_000 },
    gap: { weeks: 16, nok: 8_000_000 },
    bands: { cost: 'slightly', week: 'clearly' },
  },
  outcome: 'bad',
  bridge: {
    causes: [
      { cause: 'plan', nok: -7_646_000 },
      { cause: 'estimate', nok: 4_800_000 },
      { cause: 'events', nok: 5_536_000 },
      { cause: 'decisions', nok: 664_000 },
    ],
    reserve: { budget: 3_000_000, used: 3_000_000 },
  },
  impact,
  // Story 5.6 with F7, example (l) as the engine computes it (derive.debrief.test.ts checks the same figures):
  // AI-veien is the opponent's own reference plan on (d)'s draws, 172.830 at week 65 (not bridge run 3).
  ai: { cost: 172_830_000, week: 65 },
  aiBands: { cost: 'slightly', week: 'on' },
  // Round 2 (exp): AI-veien's own plan is the reference plan (the targets' source); one event, decided by overtime.
  aiPlan: { cost: aiOwnPlan().cost, week: aiOwnPlan().week },
  aiEvents: [{ id: 'E1', option: 'overtime' }],
  estimateBelowReference: true,
  trust: {
    recommendations: 9,
    followed: 1,
    right: 7,
    rightNotFollowed: 6,
    records: [
      { stage: 1, subject: 'permit', followed: true, right: true },
      { stage: 1, subject: 'ground', followed: false, right: false },
      { stage: 1, subject: 'frame', followed: false, right: true },
      { stage: 1, subject: 'envelope', followed: false, right: true },
      { stage: 1, subject: 'interior', followed: false, right: false },
      { stage: 1, subject: 'handover', followed: false, right: true },
      { stage: 2, subject: 'E1', followed: false, right: true },
      { stage: 2, subject: 'E5', followed: false, right: true },
      { stage: 2, subject: 'E8', followed: false, right: true },
    ],
  },
  goals: [
    { id: 'time', missed: true, evidence: ['E1', 'E5'] },
    { id: 'resources', missed: false, evidence: [] },
    { id: 'risk', missed: true, evidence: ['E2'], ranOut: true },
    { id: 'ai', missed: true, evidence: ['frame', 'envelope', 'handover', 'E1', 'E5', 'E8'] },
  ],
  risks: [
    { id: 'E4', response: 'accept', occurred: false },
    { id: 'E5', response: 'accept', occurred: true },
    { id: 'E2', response: 'accept', occurred: false },
    { id: 'E3', response: 'accept', occurred: false },
  ],
  events: [
    { id: 'E1', option: 'delay' },
    { id: 'E5', option: 'impact' },
    { id: 'E8', option: 'later' },
  ],
};
