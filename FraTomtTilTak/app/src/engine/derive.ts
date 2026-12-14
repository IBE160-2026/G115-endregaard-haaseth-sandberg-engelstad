// Everything shown about a playthrough is computed here from its state, never stored (AD-7/AD-8):
// plan figures by R8, risk exposure by R11, targets by R14, bands by R29, and the blocking and
// target warnings. Pure: the same state always gives the same result.

import {
  type Breach,
  baseCost,
  buildingCost,
  constructionWeeks,
  type Durations,
  estimateWarning,
  footprint,
  PARTS,
  planCost,
  planWeek,
  plotArea,
  plotCost,
  referenceDurations,
  siteOverhead,
  totalWeeks,
  zoningBreaches,
} from './concept';
import { type Part, params, type Response, type Risk, type System } from './data/params';
import { deepFreeze } from './adviser/record';
import { bridge } from './debrief/bridge';
import { goals } from './debrief/goals';
import { outcomeOf, planResult } from './debrief/outcome';
import { trust } from './debrief/trust';
import { selectEvents } from './events';
import { type ImpactRow as EngineImpactRow, impact } from './debrief/impact';
import type { BridgeCause, DebriefView, Decision, ImpactRow as DebriefImpactRow, EventId } from './debrief/types';
import { aiOwnAt, aiOwnRun } from './adviser/ownPlan';
import { type Recommendation, recommend } from './adviser/recommend';
import {
  type CapacityRecord,
  eventOptions,
  forecastOptions,
  hireOption,
  isRefused,
  maxHire,
  type Option,
  type OptionId,
} from './options';
import { decisionsOf, type PendingEvent, type Playthrough, pendingEvent } from './playthrough';
import { type Effect, type ReplayPlan, type Run, replay, reserveUse, type Timeline, timelineAt } from './replay';
import { type Exposure, exposure, knownRisks } from './risks';
import { aiOwnPlan, type Band, costBand, type Plan, type Targets, targets, weekBand } from './targets';

/** A warning the engine raises; the UI names it. Zoning breaches block approval, missed targets only warn. */
export type WarningCode = 'heightLimit' | 'footprintLimit' | 'costTarget' | 'weekTarget';

/** What the Konsept step shows about the draft concept (R2–R8, FR-3–FR-6). Areas in m², money in NOK. */
export interface ConceptFigures {
  readonly footprint: number;
  readonly plotArea: number;
  readonly plotCost: number;
  /** R5 total: work, lifts and fire class. */
  readonly buildingCost: number;
  /** Floors × floor height (S4), metres. */
  readonly height: number;
  /** R6: the finish week with the reference durations and no reserve. */
  readonly referenceWeek: number;
  /** R29: the band of the reference week against the target week. */
  readonly weekBand: Band;
  /** R7: site overhead for one construction week. */
  readonly siteOverheadPerWeek: number;
}

/** What the Tidsplan step shows (R6–R8, FR-8); null until every main part has an estimate. */
export interface ScheduleFigures {
  /** Sum of the estimates in weeks, without reserve. */
  readonly estimatedWeek: number | null;
  /** R29: the band of the estimated week against the target week. */
  readonly weekBand: Band | null;
  /** R7: site overhead in NOK for the estimated construction weeks (parts 2–6). */
  readonly siteOverhead: number | null;
}

/** A milestone as shown (R31): its week, whether the student typed it, and its part's planned finish. */
export interface MilestoneFigures {
  readonly part: Part;
  /** The typed week, or the planned finish when unedited; null while unedited and not computable. */
  readonly week: number | null;
  readonly edited: boolean;
  /** The part's planned finish (R8 running sum), null while it or an earlier part has no estimate. */
  readonly plannedFinish: number | null;
}

/** Each part's planned finish: the running sum of the estimates, null from the first gap on. */
export function plannedFinishes(estimates: Readonly<Record<Part, number | null>>): Record<Part, number | null> {
  let at: number | null = 0;
  const out = {} as Record<Part, number | null>;
  for (const part of PARTS) {
    const weeks = estimates[part];
    at = at === null || weeks === null ? null : at + weeks;
    out[part] = at;
  }
  return out;
}

export interface Derived {
  readonly targets: Targets;
  readonly concept: ConceptFigures;
  readonly schedule: ScheduleFigures;
  /** The draft's milestones in R6 order (R31). */
  readonly milestones: readonly MilestoneFigures[];
  readonly breaches: readonly Breach[];
  /** Main parts without an estimate, in R6 order. */
  readonly missingParts: readonly Part[];
  /** Known risks of the concept without a chosen response, in R10 order. */
  readonly missingResponses: readonly Risk['id'][];
  /** Both reserve fields filled (0 counts as filled). */
  readonly reserveComplete: boolean;
  /** R11 exposure under the chosen responses; a missing response counts as accept here, for display. */
  readonly exposure: Exposure;
  /** The plan by R8, or null until every estimate, response and the reserve are filled. */
  readonly plan: Plan | null;
  /**
   * R3 follow-up F14: what the plan comes to with the choices made so far, by R8, for display while the student
   * chooses. A risk without a response counts as accept (nothing paid now) and an empty reserve field as 0. Null
   * until every main part has an estimate. `plan` is still the only plan that can be approved.
   */
  readonly planSoFar: PlanSoFar | null;
  readonly bands: { readonly cost: Band; readonly week: Band } | null;
  /** Open warnings: zoning breaches first, then missed targets (only when there is a plan). */
  readonly warnings: readonly WarningCode[];
  /** A complete plan with no zoning breach. */
  readonly canApprove: boolean;
}

/**
 * The plan's cost in NOK and finish week with the choices so far, how many of the two reserve fields are filled,
 * and how many known risks have no response yet (they count as accepted).
 */
export interface PlanSoFar {
  readonly cost: number;
  readonly week: number;
  readonly reserveFields: 0 | 1 | 2;
  readonly unanswered: number;
}

const BREACH_WARNING: Record<Breach['limit'], WarningCode> = { height: 'heightLimit', footprint: 'footprintLimit' };

/**
 * One derive per state (deferred from review of story 2.6): a render asks many helpers, and each calls
 * derive. A state is never changed in place (AD-7, `reduce` returns a new one), so its figures can be kept.
 */
const derived = new WeakMap<Playthrough, Derived>();

/** Computes the figures, bands and warnings of a playthrough's draft plan. */
export function derive(state: Playthrough): Derived {
  let out = derived.get(state);
  if (!out) {
    out = computeDerived(state);
    derived.set(state, out);
  }
  return out;
}

function computeDerived(state: Playthrough): Derived {
  const { concept, estimates, choices, reserve, milestones } = state.draft;
  const target = targets();
  const breaches = zoningBreaches(concept);
  const missingParts = PARTS.filter(part => estimates[part] === null);
  const missingResponses = knownRisks(concept)
    .map(cr => cr.risk.id)
    .filter(id => choices[id] === undefined);
  const reserveComplete = reserve.weeks !== null && reserve.cost !== null;
  const risk = exposure(concept, choices);

  let plan: Plan | null = null;
  if (missingParts.length === 0 && missingResponses.length === 0 && reserve.weeks !== null && reserve.cost !== null) {
    const durations = Object.fromEntries(PARTS.map(part => [part, estimates[part] as number])) as Record<Part, number>;
    const base = baseCost(concept, constructionWeeks(durations));
    plan = {
      concept,
      durations,
      choices,
      reserve: { weeks: reserve.weeks, cost: reserve.cost },
      upfront: risk.upfront,
      costExclReserve: planCost(base, risk.upfront, 0),
      cost: planCost(base, risk.upfront, reserve.cost),
      week: planWeek(durations, reserve.weeks),
    };
  }

  const warnings: WarningCode[] = breaches.map(b => BREACH_WARNING[b.limit]);
  if (plan && plan.cost > target.cost) warnings.push('costTarget');
  if (plan && plan.week > target.week) warnings.push('weekTarget');

  const referenceWeek = totalWeeks(referenceDurations(concept));
  const filled =
    missingParts.length === 0
      ? (Object.fromEntries(PARTS.map(part => [part, estimates[part] as number])) as Record<Part, number>)
      : null;
  const estimatedWeek = filled ? totalWeeks(filled) : null;
  const planSoFar = filled
    ? {
        cost: planCost(baseCost(concept, constructionWeeks(filled)), risk.upfront, reserve.cost ?? 0),
        week: planWeek(filled, reserve.weeks ?? 0),
        reserveFields: ((reserve.weeks === null ? 0 : 1) + (reserve.cost === null ? 0 : 1)) as 0 | 1 | 2,
        unanswered: missingResponses.length,
      }
    : null;
  const finishes = plannedFinishes(estimates);
  return {
    targets: target,
    concept: {
      footprint: footprint(concept),
      plotArea: plotArea(concept),
      plotCost: plotCost(concept),
      buildingCost: buildingCost(concept).total,
      height: concept.floors * params.S4.value,
      referenceWeek,
      weekBand: weekBand(referenceWeek, target),
      siteOverheadPerWeek: siteOverhead(1),
    },
    schedule: {
      estimatedWeek,
      weekBand: estimatedWeek === null ? null : weekBand(estimatedWeek, target),
      siteOverhead: filled ? siteOverhead(constructionWeeks(filled)) : null,
    },
    milestones: milestones.map(m => ({
      part: m.part,
      week: m.week ?? finishes[m.part],
      edited: m.week !== null,
      plannedFinish: finishes[m.part],
    })),
    breaches,
    missingParts,
    missingResponses,
    reserveComplete,
    exposure: risk,
    plan,
    planSoFar,
    bands: plan ? { cost: costBand(plan.cost, target), week: weekBand(plan.week, target) } : null,
    warnings,
    canApprove: plan !== null && breaches.length === 0,
  };
}

/** What stage 2 shows at a playback week (story 4.6, FR-34, R13, R34). */
export interface RunFigures {
  /** The full run with the decisions so far (R24): playback moves over it. */
  readonly run: Run;
  /** The playback cursor over the run, stopped at the first undecided event. */
  readonly timeline: Timeline;
  /** The visible forecast at the cursor's week (R34): everything the student sees. */
  readonly visible: { readonly cost: number; readonly week: number };
  /** The visible run (R34) and its timeline: parts not started yet count at the student's estimate. The rail shows these. */
  readonly visibleRun: Run;
  readonly visibleTimeline: Timeline;
  /** The plan reserve minus what the visible forecast uses (R13), in NOK and weeks. */
  readonly reserveLeft: { readonly cost: number; readonly weeks: number };
  readonly targets: Targets;
  /** Each approved milestone with its R31 state at the cursor's week, in plan order (story 4.9). */
  readonly milestones: readonly MilestoneStatus[];
}

/** R31's four states in stage 2: Planlagt, I fare, Nådd, Ikke nådd. */
export type MilestoneState = 'planned' | 'atRisk' | 'reached' | 'missed';

export interface MilestoneStatus {
  readonly part: Part;
  readonly week: number;
  readonly state: MilestoneState;
}

/**
 * R31 (FR-32): a milestone's state, checked in the rule's order. `finish` is the part's finish in the
 * visible run (R34), `now` the playback week; the part has finished when `finish ≤ now`.
 */
export function milestoneState(milestoneWeek: number, finish: number, now: number): MilestoneState {
  const finished = finish <= now;
  if (finished && finish <= milestoneWeek) return 'reached';
  if (finished || now > milestoneWeek) return 'missed';
  return finish > milestoneWeek ? 'atRisk' : 'planned';
}

/** Stage 2's figures at playback week `week`. Throws before approval: there is no run to show. */
export function deriveRun(state: Playthrough, week: number): RunFigures {
  const plan = state.approved;
  if (!plan) throw new Error('There is no run before the plan is approved');
  const decisions = decisionsOf(state);
  const policy = (_event: unknown, index: number) => decisions[index] ?? null;
  const run = replay(plan, state.draws, policy);
  const timeline = timelineAt(run, week);
  const shown = replay(plan, state.draws, policy, { visibleAt: timeline.week });
  const used = reserveUse(plan, shown);
  return {
    run,
    timeline,
    visible: { cost: shown.cost, week: shown.week },
    visibleRun: shown,
    visibleTimeline: timelineAt(shown, timeline.week),
    reserveLeft: { cost: plan.reserve.cost - used.cost, weeks: plan.reserve.weeks - used.weeks },
    targets: targets(),
    milestones: plan.milestones.map(m => ({
      ...m,
      state: milestoneState(m.week, shown.parts[m.part].finish, timeline.week),
    })),
  };
}

/** One option row of the event card (story 4.7, FR-20): its effect now, the forecast later, and the change. */
export interface CardRow {
  readonly option: Option;
  /** Now: the part's weeks with this option (work + idle) and the option's own cost. */
  readonly now: { readonly weeks: number; readonly cost: number };
  /** Later: the visible forecast (R34) with this option and no further events. */
  readonly later: { readonly cost: number; readonly week: number };
  /** Later minus the forecast shown before the decision. */
  readonly delta: { readonly cost: number; readonly weeks: number };
  /** R29 with this option: the bands of the later forecast against the targets (R1 follow-up F8). */
  readonly bands: { readonly cost: Band; readonly week: Band };
  /** R13 with this option: the plan reserve minus what its visible forecast uses (F8), as the top bar would show it. */
  readonly reserveLeft: { readonly cost: number; readonly weeks: number };
  /** R31 with this option: the approved milestones that are "I fare" or "Ikke nådd" at the event's week (F8). */
  readonly milestonesInDanger: readonly MilestoneStatus[];
}

/** R13: the reserve left after a visible forecast. */
function reserveLeftWith(plan: ReplayPlan, visible: { readonly cost: number; readonly week: number }) {
  const used = reserveUse(plan, visible);
  return { cost: plan.reserve.cost - used.cost, weeks: plan.reserve.weeks - used.weeks };
}

export interface CardFigures {
  readonly pending: PendingEvent;
  readonly rows: readonly CardRow[];
  /** R25 over the options at the default h (revision 11). */
  readonly recommendation: Recommendation;
  /** R32: the record that explains the cap, from one step past `maxHire()`. */
  readonly capacity: CapacityRecord | null;
}

/** The event card for the pending event with the stepper at `h`, or null when nothing waits. */
export function deriveCard(state: Playthrough, h: number): CardFigures | null {
  const pending = pendingEvent(state);
  const plan = state.approved;
  if (!pending || !plan) return null;
  const ctx = { concept: plan.concept, choices: plan.choices, W: pending.W, mode: pending.mode };
  const options = eventOptions(pending.event, { ...ctx, h });
  const forecasts = forecastOptions(plan, state.draws, pending.decisions, pending.index, options, pending.week);
  const before = deriveRun(state, pending.week).visible;
  const goal = targets();
  const rows = forecasts.map(({ option, visible, visibleFinish }) => ({
    option,
    // The part as decided so far (an earlier overtime or hire, earlier idle weeks), then this option on top.
    now: {
      weeks: (option.effect.work ?? pending.part.work) + pending.part.idle + option.effect.idle,
      cost: option.effect.cost,
    },
    later: visible,
    delta: { cost: visible.cost - before.cost, weeks: visible.week - before.week },
    bands: { cost: costBand(visible.cost, goal), week: weekBand(visible.week, goal) },
    reserveLeft: reserveLeftWith(plan, visible),
    milestonesInDanger: plan.milestones
      .map(m => ({ ...m, state: milestoneState(m.week, visibleFinish[m.part], pending.week) }))
      .filter(m => m.state === 'atRisk' || m.state === 'missed'),
  }));
  const { record } = recommend(
    plan,
    state.draws,
    state.difficulty,
    pending.decisions,
    pending.index,
    eventOptions(pending.event, ctx),
    pending.week,
  );
  const over = hireOption(pending.event.part, pending.W, maxHire() + params.S37.value, null);
  return { pending, rows, recommendation: record, capacity: isRefused(over) ? over.refused : null };
}

/** One path after a decision (story 4.8, FR-22): the visible forecast (R34) against the targets, with R29 bands. */
export interface PathFigures {
  readonly cost: number;
  readonly week: number;
  readonly costBand: Band;
  readonly weekBand: Band;
}

export interface PathsFigures {
  readonly student: PathFigures;
  /** AI-veien (F7, revision 16): the AI opponent's own plan through its own events, visible at the same week (R34). */
  readonly ai: PathFigures;
  /** Rådgiver's recommended option id at this event (R25, from the student's state), for Din vei's wording. */
  readonly recommended: OptionId;
  readonly targets: Targets;
  /**
   * Playtest 2026-12-11: the parts not started at the comparison week, summed as Din vei counts them (the
   * student's estimates) and by their R12 references for the plan's concept, when the estimates are the lower;
   * null otherwise. Din vei's forecast is only as good as those estimates; AI-veien counts at the references.
   */
  readonly remaining: Readonly<{ estimate: number; reference: number }> | null;
  /**
   * `remaining` is set and the approved schedule as a whole fails the F1 test (`unrealisticSchedule`, S25):
   * Din vei's week band then rests on estimates that hardly hold, so the UI shows no green band for it.
   */
  readonly optimistic: boolean;
  /** No decision before this one in the run: the first comparison, where the AI-veien note is shown in full. */
  readonly first: boolean;
}

/**
 * Story 4.8: "Din vei" and "AI-veien" after the decision on event `index`. The student's path is the replay
 * with the decisions before it, the student's effect and no later events, visible at the event's week.
 * AI-veien is the opponent's own run (F7, `aiOwnAt`) at the same week, cut at the parts the student has
 * started and at as many events in that week as the student has met. Rådgiver's recommendation is the R25
 * record logged at commit. Read from the log only.
 */
export function derivePaths(state: Playthrough, index: number): PathsFigures {
  const plan = state.approved;
  const entry = state.log.find(e => e.kind === 'eventDecided' && e.index === index);
  if (!plan || !entry || entry.kind !== 'eventDecided') throw new RangeError(`Event ${index} has no decision`);
  const before = decisionsOf(state).slice(0, index);
  const earlier = replay(plan, state.draws, (_e, i) => (i < index ? (before[i] ?? null) : null));
  const visibleAt = earlier.events[index].week;
  const policy = (_e: unknown, i: number) =>
    i < index ? (before[i] ?? null) : i === index ? entry.choice.effect : null;
  const mine = replay(plan, state.draws, policy, { visibleAt });
  const target = targets();
  const path = (cost: number, week: number): PathFigures => ({
    cost,
    week,
    costBand: costBand(cost, target),
    weekBand: weekBand(week, target),
  });
  const started = PARTS.filter(p => mine.parts[p].start <= visibleAt).length;
  const decidedAtWeek = earlier.events.slice(0, index + 1).filter(e => e.week === visibleAt).length;
  const ai = aiOwnAt(state.draws, visibleAt, started, decidedAtWeek);
  const reference = referenceDurations(plan.concept);
  const waiting = PARTS.filter(p => mine.parts[p].start > visibleAt);
  const sum = (d: Durations) => waiting.reduce((total, p) => total + d[p], 0);
  const remaining =
    sum(plan.durations) < sum(reference) ? { estimate: sum(plan.durations), reference: sum(reference) } : null;
  const total = totalWeeks(plan.durations);
  const all = totalWeeks(reference);
  return {
    student: path(mine.cost, mine.week),
    ai: path(ai.cost, ai.week),
    recommended: entry.recommendation.values.option as OptionId,
    targets: target,
    remaining,
    optimistic: remaining !== null && total < all && estimateWarning(total, all),
    first: !state.log.some(e => e.kind === 'eventDecided' && e.index < index),
  };
}

/** Story 5.4: one R30 row in the debrief's shape; the engine's row names the decision by kind and subject. */
function impactRow(row: EngineImpactRow): DebriefImpactRow {
  const decision = (): Decision => {
    switch (row.kind) {
      case 'estimate':
        return { kind: 'estimate', part: row.subject as Part };
      case 'floors':
        return { kind: 'floors', alternative: row.compared as number };
      case 'system':
        return { kind: 'system', alternative: row.compared as System };
      case 'response':
        return { kind: 'response', risk: row.subject as Risk['id'], alternative: row.compared as Response };
      case 'reserve':
        return { kind: 'reserve' };
      case 'event':
        return { kind: 'event', event: row.subject as EventId, alternative: row.compared as OptionId };
    }
  };
  return {
    decision: decision(),
    basis: row.kind === 'estimate' ? 'estimate' : 'result',
    nok: row.cost,
    weeks: row.weeks,
    small: row.small,
  };
}

/**
 * Story 5.4: what the debrief shows of a finished playthrough, from the bridge (R26, story 5.1) and the
 * decision impact (R30, story 5.3), and for story 5.6 AI-veien (the opponent's own run, F7), trust (R27), the
 * learning goals (R28), the known risks and the decided events (FR-25). Every figure is a replay of plan,
 * draws and log (AD-9); nothing here adds a rule. Throws before
 * every event is decided: the debrief has no result until the run is over.
 */
export function deriveDebrief(state: Playthrough): DebriefView {
  const plan = state.approved;
  if (!plan) throw new Error('There is no debrief before the plan is approved');
  const effects = decisionsOf(state);
  if (effects.some(e => e === null)) throw new Error('There is no debrief before every event is decided');
  const entries = state.log.flatMap(e => (e.kind === 'eventDecided' ? [e] : [])).sort((a, b) => a.index - b.index);
  const decided = entries.map(e => ({
    option: e.choice.option,
    ...(e.choice.h === undefined ? {} : { h: e.choice.h }),
  }));
  const target = targets();
  const b = bridge(plan, state.draws, state.difficulty, effects as Effect[], target);
  const cause = <C extends BridgeCause>(id: C) => ({ cause: id, nok: b.causes.find(c => c.id === id)?.cost ?? 0 });
  const bands = (r: { cost: number; week: number }) => ({
    cost: costBand(r.cost, target),
    week: weekBand(r.week, target),
  });
  const { final } = b.runs;
  const fired = new Set<string>(selectEvents(plan, state.draws).events.map(e => e.id));
  // R1 follow-up F9: the same result against the approved plan (week and cost incl. reserve, as presented).
  const againstPlan = planResult({ week: plan.week, cost: plan.cost }, final, plan.reserve);
  // F7 (revision 16): AI-veien is the opponent's own run on the same draws, not bridge run 3 (Rådgiver's run).
  const aiOwn = aiOwnRun(state.draws);
  const ai = { cost: aiOwn.run.cost, week: aiOwn.run.week };
  const aiOwnPlanned = aiOwnPlan();
  const reference = referenceDurations(plan.concept);
  const below = PARTS.some(p => plan.durations[p] < reference[p] && estimateWarning(plan.durations[p], reference[p]));
  return deepFreeze({
    targets: target,
    final: { cost: final.cost, week: final.week },
    bands: bands(final),
    planResult: againstPlan,
    estimateBelowReference: below,
    outcome: outcomeOf(bands(final), againstPlan.bands),
    bridge: {
      causes: [cause('plan'), cause('estimate'), cause('events'), cause('decisions')],
      reserve: { budget: plan.reserve.cost, used: b.reserve.cost },
    },
    impact: [...impact(plan, state.draws, state.difficulty, decided)].sort((x, y) => x.rank - y.rank).map(impactRow),
    // Story 5.6: trust and goals take the same choices as the impact.
    ai,
    aiBands: bands(ai),
    // Round 2 (exp): what AI-veien planned and chose, from the same pure run (AD-10); hiring is ranked at h = 12.
    aiPlan: { cost: aiOwnPlanned.cost, week: aiOwnPlanned.week },
    aiEvents: aiOwn.run.events.map((e, i) => ({
      id: e.event.id,
      option: aiOwn.records[i]?.values.option as OptionId,
    })),
    trust: trust(plan, state.draws, state.difficulty, decided),
    goals: goals(plan, state.draws, state.difficulty, decided),
    risks: knownRisks(plan.concept).map(({ risk }) => ({
      id: risk.id,
      response: plan.choices[risk.id] ?? 'accept',
      occurred: fired.has(risk.id),
    })),
    events: entries.map((e, i) => ({ id: e.event.id, ...decided[i] })),
  });
}
