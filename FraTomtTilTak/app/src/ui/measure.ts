// Story 6.5 (NFR-3, NFR-4, SM-1): the measuring panel behind `?maaling`. It shows the time spent in each
// stage, the 3D card's frame rate and its quality step, and copies one line for the results sheet
// (docs/performance-and-timing.md). Nothing leaves the browser: no storage, no network.

import { formatClock } from '../content/format';
import { MEASURE } from '../content/measure';
import type { Stage } from '../engine/playthrough';
import { setHtml } from './dom';
import { FPS_EVENT, type FpsDetail, type Step } from './scene/quality';

export { measuring } from './scene/quality';

/** Time per stage in ms: the open stage counts until now. */
export interface StageTimer {
  /** Notes the stage shown at `at`; a new stage closes the one before. */
  observe(stage: Stage, at: number): void;
  times(at: number): Record<Stage, number>;
}

/** A stage timer that starts in stage 1 at `start`. */
export function stageTimer(start: number): StageTimer {
  const spent: Record<Stage, number> = { plan: 0, run: 0, debrief: 0 };
  let open: Stage = 'plan';
  let since = start;
  return {
    observe(stage, at) {
      if (stage === open) return;
      spent[open] += Math.max(0, at - since);
      open = stage;
      since = at;
    },
    times(at) {
      return { ...spent, [open]: spent[open] + Math.max(0, at - since) };
    },
  };
}

/** The frame rate so far: the last second, the lowest second, and the step in use. */
export interface FpsStats {
  readonly last: number | null;
  readonly lowest: number | null;
  readonly step: Step | null;
}

export const NO_FPS: FpsStats = { last: null, lowest: null, step: null };

/** Adds one FPS_EVENT sample. */
export const addSample = (stats: FpsStats, { fps, step }: FpsDetail): FpsStats => ({
  last: fps,
  lowest: stats.lowest === null ? fps : Math.min(stats.lowest, fps),
  step,
});

const stages: readonly Stage[] = ['plan', 'run', 'debrief'];

const total = (times: Record<Stage, number>) => stages.reduce((sum, s) => sum + times[s], 0);

const fpsText = (fps: FpsStats) =>
  fps.last === null || fps.lowest === null ? MEASURE.fpsNone : MEASURE.fpsValue(fps.last, fps.lowest);

const stepText = (fps: FpsStats) => (fps.step ? MEASURE.step[fps.step] : MEASURE.fpsNone);

/** The rows: each stage, the total, frames per second and the quality step. */
function rows(times: Record<Stage, number>, fps: FpsStats): [string, string, string][] {
  return [
    ...stages.map((s): [string, string, string] => [s, MEASURE.stage[s], formatClock(times[s])]),
    ['total', MEASURE.total, formatClock(total(times))],
    ['fps', MEASURE.fps, fpsText(fps)],
    ['step', MEASURE.quality, stepText(fps)],
  ];
}

/** The one line "Kopier" gives the results sheet, e.g. "Planlegging 9:41 · … · Kvalitet høy". */
export function measureLine(times: Record<Stage, number>, fps: FpsStats): string {
  return rows(times, fps)
    .map(([, label, value]) => `${label} ${value}`)
    .join(' · ');
}

/** The panel's rows. */
export function measureRowsHtml(times: Record<Stage, number>, fps: FpsStats): string {
  return rows(times, fps)
    .map(([id, label, value]) => `<dt>${label}</dt><dd class="measure-value" data-measure="${id}">${value}</dd>`)
    .join('');
}

/**
 * Mounts the panel in `root` for one playthrough: the times follow the store's stage, the frame rate
 * follows the 3D card's FPS_EVENT, and the shown values refresh every second while `clock` runs.
 */
export function mountMeasure(
  root: HTMLElement,
  stage: () => Stage,
  now: () => number,
  clock: { every(ms: number, fn: () => void): () => void } | undefined,
): { refresh(): void } {
  const timer = stageTimer(now());
  let fps = NO_FPS;
  const panel = document.createElement('aside');
  panel.className = 'measure-panel';
  panel.setAttribute('aria-label', MEASURE.title);
  // Folded by default, so a tester does not play against a running clock; the observer opens it to copy.
  panel.innerHTML = `<details class="measure-details"><summary class="measure-title">${MEASURE.title}</summary><dl class="measure-rows" data-region="measure-rows"></dl><button type="button" class="button button-secondary measure-copy">${MEASURE.copy}</button></details>`;
  root.append(panel);
  const list = panel.querySelector<HTMLElement>('[data-region="measure-rows"]');
  const copy = panel.querySelector<HTMLButtonElement>('.measure-copy');
  const refresh = () => {
    timer.observe(stage(), now());
    if (list) setHtml(list, measureRowsHtml(timer.times(now()), fps));
  };
  root.addEventListener(FPS_EVENT, e => {
    fps = addSample(fps, (e as CustomEvent<FpsDetail>).detail);
    refresh();
  });
  copy?.addEventListener('click', () => {
    refresh();
    void globalThis.navigator?.clipboard?.writeText(measureLine(timer.times(now()), fps)).then(
      () => {
        copy.textContent = MEASURE.copied;
      },
      () => undefined,
    );
  });
  clock?.every(1_000, refresh);
  refresh();
  return { refresh };
}
