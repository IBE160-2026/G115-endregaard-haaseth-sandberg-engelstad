// Shared setup for the app tests (src/ui/app*.test.ts), split by surface in epic 3 retro B3. Each test
// file still declares the two vi.mock calls itself, since vitest hoists them per file:
//
//   vi.mock('../landing', () => ({ mountLanding: vi.fn() }));
//   vi.mock('../engine/playthrough', async importOriginal => {
//     const actual = await importOriginal<typeof import('../engine/playthrough')>();
//     return { ...actual, start: vi.fn(actual.start), reduce: vi.fn(actual.reduce) };
//   });
//
// and calls `useAppHooks()` once at the top level.
import { afterEach, beforeEach, vi } from 'vitest';
import { meetingLines } from '../src/content/meeting';
import { fixed } from '../src/engine/data/params';
import { derive } from '../src/engine/derive';
import { type Playthrough, reduce, start } from '../src/engine/playthrough';
import { mountLanding } from '../src/landing';
import { type AppDeps, mountApp } from '../src/ui/app';
import { setLeaveGuard } from '../src/ui/leaveGuard';

export const deps: AppDeps = { now: () => 0, seed: () => 115 };

/** Sets the URL: a path with any query, e.g. `/` (landing page) or `/spill/?seed=1` (the game). */
export function setUrl(url: string) {
  window.history.replaceState(null, '', url);
}

export function newRoot(): HTMLElement {
  document.body.innerHTML = '<div id="app"></div>';
  return document.querySelector<HTMLElement>('#app')!;
}

/** Presses "Start ny gjennomspilling" on the start screen. */
export function startPlaythrough(root: HTMLElement) {
  root.querySelector<HTMLElement>('[data-action="start"]')!.click();
}

export const leavePrevented = () => {
  const e = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(e);
  return e.defaultPrevented;
};

/** Clears the mocks before each test and resets the URL and the leave guard after it. */
export function useAppHooks() {
  beforeEach(() => {
    vi.mocked(mountLanding).mockClear();
    vi.mocked(start).mockClear();
    vi.mocked(reduce).mockClear();
  });
  afterEach(() => {
    setUrl('/');
    setLeaveGuard(window, false);
  });
}

// Story 2.3: start screen and site-office meeting.

export const NOW = 1_234;
export const flowDeps: AppDeps = { now: () => NOW, seed: () => 115 };

/** The playthrough the app holds now: the last accepted reduce result, else the started one. */
export function current(): Playthrough {
  const accepted = vi.mocked(reduce).mock.results.map(r => r.value as Playthrough);
  return accepted.at(-1) ?? (vi.mocked(start).mock.results.at(-1)!.value as Playthrough);
}

export const stepLefts = (step: string) => current().log.filter(e => e.kind === 'stepLeft' && e.step === step);

/** Opens the game at `/spill/` plus `search` (e.g. `?seed=42`) and presses Start. */
export function started(search = ''): HTMLElement {
  setUrl(`/spill/${search}`);
  const root = newRoot();
  mountApp(root, flowDeps);
  startPlaythrough(root);
  return root;
}

export const q = <T extends HTMLElement = HTMLElement>(root: HTMLElement, selector: string) =>
  root.querySelector<T>(selector)!;
export const nextButton = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="meetingNext"]');
export const skipButton = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="meetingSkip"]');
export const shownLines = (root: HTMLElement) =>
  [...root.querySelectorAll('[data-region="meeting-lines"] .meeting-line')].map(l => l.textContent);
export const figure = (root: HTMLElement, id: string) => q(root, `[data-figure="${id}"] .key-figure-value`).textContent;
export const stepButton = (root: HTMLElement, id: string) => q<HTMLButtonElement>(root, `[data-step="${id}"]`);

/** The meeting's lines, as the app builds them. */
export const lines = meetingLines({
  workplaces: fixed.workplaces.value,
  ...derive(start({ seed: 1, difficulty: 'medium' })).targets,
});
