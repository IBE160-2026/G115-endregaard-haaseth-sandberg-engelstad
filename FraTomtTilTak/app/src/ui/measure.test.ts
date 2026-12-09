// @vitest-environment jsdom
// Story 6.5: the measuring panel behind `?maaling` (NFR-3, NFR-4).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatClock } from '../content/format';
import { MEASURE } from '../content/measure';
import { type AppDeps, mountApp } from './app';
import { addSample, measureLine, NO_FPS, stageTimer } from './measure';
import { FPS_EVENT, type FpsDetail } from './scene/quality';

const MIN = 60_000;
const q = (root: ParentNode, s: string) => root.querySelector<HTMLElement>(s)!;

/** Mounts the app at `url`, starts a playthrough, and returns a clock the test moves by hand. */
function mounted(url: string) {
  window.history.replaceState(null, '', url);
  document.body.innerHTML = '<div id="app"></div>';
  const root = q(document.body, '#app');
  let time = Date.UTC(2026, 11, 9, 12, 0, 0);
  const ticks: (() => void)[] = [];
  const deps: AppDeps = {
    now: () => time,
    seed: () => 1,
    clock: {
      every(_ms, fn) {
        ticks.push(fn);
        return () => ticks.splice(ticks.indexOf(fn), 1);
      },
    },
  };
  mountApp(root, deps);
  q(root, '[data-action="start"]').click();
  /** Moves wall time on and fires the one-second refresh (the run clock is not started in stage 1). */
  const wait = (ms: number) => {
    time += ms;
    for (const fn of [...ticks]) fn();
  };
  return { root, wait };
}

const value = (root: HTMLElement, id: string) => q(root, `[data-measure="${id}"]`).textContent;

afterEach(() => window.history.replaceState(null, '', '/'));

describe('story 6.5 the stage timer', () => {
  it('counts the open stage until now, and closes it when the next opens', () => {
    const t = stageTimer(0);
    expect(t.times(4 * MIN)).toEqual({ plan: 4 * MIN, run: 0, debrief: 0 });
    t.observe('plan', 5 * MIN);
    t.observe('run', 9 * MIN);
    expect(t.times(12 * MIN)).toEqual({ plan: 9 * MIN, run: 3 * MIN, debrief: 0 });
    t.observe('debrief', 15 * MIN);
    expect(t.times(19 * MIN)).toEqual({ plan: 9 * MIN, run: 6 * MIN, debrief: 4 * MIN });
  });

  it('keeps the last and the lowest second of the frame rate, and the step in use', () => {
    const s = [55, 28, 40].reduce((acc, fps) => addSample(acc, { fps, step: 'medium' }), NO_FPS);
    expect(s).toEqual({ last: 40, lowest: 28, step: 'medium' });
  });

  it('formats a stopwatch time as m:ss, with hours when needed', () => {
    expect([formatClock(0), formatClock(65_000), formatClock(9 * MIN + 5_000), formatClock(62 * MIN + 30_000)]).toEqual(
      ['0:00', '1:05', '9:05', '1:02:30'],
    );
  });
});

describe('story 6.5 the panel', () => {
  it('?ramme alone: no panel', () => {
    const { root } = mounted('/?ramme&seed=1');
    expect(root.querySelector('.measure-panel')).toBeNull();
  });

  it('?ramme&maaling: stage times count, and without WebGL the frame rate reads as not measured', () => {
    const { root, wait } = mounted('/?ramme&maaling&seed=1');
    const panel = q(root, '.measure-panel');
    expect(panel.getAttribute('aria-label')).toBe(MEASURE.title);
    // Folded until the observer opens it: the tester does not play against a clock.
    expect(q(panel, 'details').hasAttribute('open')).toBe(false);
    wait(9 * MIN + 41_000);
    expect(value(root, 'plan')).toBe('9:41');
    expect(value(root, 'run')).toBe('0:00');
    expect(value(root, 'total')).toBe('9:41');
    expect(value(root, 'fps')).toBe(MEASURE.fpsNone);
    expect(value(root, 'step')).toBe(MEASURE.fpsNone);
  });

  it("follows the 3D card's samples: the shown step changes when the quality drops", () => {
    const { root } = mounted('/?ramme&maaling&seed=1');
    const send = (detail: FpsDetail) =>
      q(root, '[data-region="view3d"]').dispatchEvent(new CustomEvent(FPS_EVENT, { bubbles: true, detail }));
    send({ fps: 24, step: 'high' });
    expect(value(root, 'step')).toBe(MEASURE.step.high);
    send({ fps: 47, step: 'medium' });
    expect(value(root, 'fps')).toBe(MEASURE.fpsValue(47, 24));
    expect(value(root, 'step')).toBe(MEASURE.step.medium);
  });

  it('"Kopier" puts one line on the clipboard with every row, and nothing goes over the network', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { root, wait } = mounted('/?ramme&maaling&seed=1');
    wait(2 * MIN);
    q(root, '.measure-copy').click();
    await Promise.resolve();
    const line = measureLine({ plan: 2 * MIN, run: 0, debrief: 0 }, NO_FPS);
    expect(writeText).toHaveBeenCalledWith(line);
    expect(line).toContain(`${MEASURE.stage.plan} 2:00`);
    expect(line).toContain(`${MEASURE.total} 2:00`);
    await Promise.resolve();
    expect(q(root, '.measure-copy').textContent).toBe(MEASURE.copied);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
