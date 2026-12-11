// Plan against actual in the debrief (story 5.5, FR-15, FR-23, FR-32, R31): each part's planned and
// actual weeks, each milestone's final state, and each warning open at approval beside what happened.
// Data only (AD-10): content/debriefPlan.ts words it. Takes data, not a Playthrough, like bridge.ts.

import type { WarningKey } from '../adviser/warn';
import { PARTS, referenceDurations } from '../concept';
import type { Part } from '../data/params';
import { type ScheduleSourceId, scheduleSource } from '../data/references';
import { type MilestoneState, milestoneState } from '../derive';
import type { ApprovedPlan } from '../playthrough';
import type { Run } from '../replay';
import type { Targets } from '../targets';

export interface PartPlanActual {
  readonly part: Part;
  readonly plan: { readonly start: number; readonly finish: number };
  readonly actual: { readonly start: number; readonly finish: number };
  /** Weeks the actual finish is after the planned finish; 0 when on time or early. */
  readonly lateWeeks: number;
}

export interface MilestoneResult {
  readonly part: Part;
  readonly week: number;
  /** The part's actual finish. */
  readonly finish: number;
  /** R31 at the end of the run: reached or missed. */
  readonly state: MilestoneState;
}

/** A warning open at approval, with what happened. `right` is false when the outcome went the student's way. */
export type PastWarning =
  | {
      readonly key: WarningKey;
      readonly kind: 'estimate';
      readonly part: Part;
      readonly reference: number;
      /** What the reference rests on (B1), so the debrief can name it. */
      readonly source: ScheduleSourceId;
      readonly estimate: number;
      readonly actual: number;
      readonly right: boolean;
    }
  | {
      readonly key: WarningKey;
      readonly kind: 'target';
      readonly subject: 'cost' | 'week';
      readonly final: number;
      readonly target: number;
      readonly right: boolean;
    }
  | { readonly key: WarningKey; readonly kind: 'other' };

export interface PlanVsActual {
  readonly parts: readonly PartPlanActual[];
  readonly milestones: readonly MilestoneResult[];
  readonly warnings: readonly PastWarning[];
  readonly targets: Targets;
  /** The run's final week and cost. */
  readonly final: { readonly week: number; readonly cost: number };
  /**
   * The plan's finish week incl. the time reserve (R8, as Resultat and Konklusjon give it) and the reserve weeks.
   * The parts above run without the reserve, so the chart shows the reserve after the last part.
   */
  readonly plan: { readonly week: number; readonly reserveWeeks: number };
}

/**
 * Story 5.5: the plan (parts one after another from week 0, at the approved estimates) over the full run,
 * the milestones' final R31 states, and the warnings open at approval judged against the result.
 */
export function planVsActual(
  plan: ApprovedPlan,
  run: Run,
  openWarnings: readonly WarningKey[],
  targets: Targets,
): PlanVsActual {
  let at = 0;
  const parts = PARTS.map((part): PartPlanActual => {
    const start = at;
    at += plan.durations[part];
    const { start: actualStart, finish } = run.parts[part];
    return {
      part,
      plan: { start, finish: at },
      actual: { start: actualStart, finish },
      lateWeeks: Math.max(0, finish - at),
    };
  });
  const milestones = plan.milestones.map(m => {
    const finish = run.parts[m.part].finish;
    return { part: m.part, week: m.week, finish, state: milestoneState(m.week, finish, finish) };
  });
  const reference = referenceDurations(plan.concept);
  const warnings = openWarnings.map((key): PastWarning => {
    const [rule, subject] = key.split(':') as [string, string];
    if (rule === 'R9' && (PARTS as readonly string[]).includes(subject)) {
      const part = subject as Part;
      const estimate = plan.durations[part];
      const actual = run.parts[part].finish - run.parts[part].start;
      // Rådgiver was right when the outcome came closer to the reference than to the student's estimate.
      const right = Math.abs(actual - reference[part]) < Math.abs(actual - estimate);
      const source = scheduleSource(part, plan.concept.system);
      return { key, kind: 'estimate', part, reference: reference[part], source, estimate, actual, right };
    }
    if (subject === 'cost' || subject === 'week') {
      const final = subject === 'cost' ? run.cost : run.week;
      const target = subject === 'cost' ? targets.cost : targets.week;
      return { key, kind: 'target', subject, final, target, right: final > target };
    }
    return { key, kind: 'other' };
  });
  return {
    parts,
    milestones,
    warnings,
    targets,
    final: { week: run.week, cost: run.cost },
    plan: { week: plan.week, reserveWeeks: plan.reserve.weeks },
  };
}
