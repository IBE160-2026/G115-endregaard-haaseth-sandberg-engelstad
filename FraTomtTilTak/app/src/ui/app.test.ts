// @vitest-environment jsdom
// The mountApp smoke test with fake deps (story 2.2), the frame, the 3D card, and the start and meeting flow (story 2.3).
// Split from app.test.ts by surface (epic 3 retro B3); the shared setup is test/appHarness.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The landing page has its own scroll and 3D code; here we only check that mountApp hands it the root.
vi.mock('../landing', () => ({ mountLanding: vi.fn() }));
// start and reduce are wrapped (not replaced), so the tests can read the seed, the difficulty and the log.
vi.mock('../engine/playthrough', async importOriginal => {
  const actual = await importOriginal<typeof import('../engine/playthrough')>();
  return { ...actual, start: vi.fn(actual.start), reduce: vi.fn(actual.reduce) };
});

import { DECISION_LOG, DESKTOP_NOTICE, DONE_STEP, EMPTY_VALUE, SKIP_TO_ADVISER, STEPS } from '../content/frame';
import { MEETING } from '../content/meeting';
import { DIFFICULTIES, START } from '../content/start';
import { fixed } from '../engine/data/params';
import { reduce, start } from '../engine/playthrough';
import { mountLanding } from '../landing';
import { GAME_PATH, legacyFrameUrl, mountApp, mountFrame, seedFromUrl } from './app';
import { setLeaveGuard } from './leaveGuard';
import {
  current,
  deps,
  figure,
  flowDeps,
  leavePrevented,
  lines,
  newRoot,
  nextButton,
  NOW,
  q,
  setUrl,
  shownLines,
  skipButton,
  started,
  startPlaythrough,
  stepButton,
  stepLefts,
  useAppHooks,
} from '../../test/appHarness';

useAppHooks();

describe('mountApp at / (the landing page)', () => {
  it('shows the landing page in the given root', () => {
    const root = newRoot();
    mountApp(root, deps);
    expect(mountLanding).toHaveBeenCalledTimes(1);
    expect(mountLanding).toHaveBeenCalledWith(root);
    expect(root.querySelector('.app-frame')).toBeNull();
  });

  it('ignores the old v0.5 URL parameters (?uke, ?scene)', () => {
    setUrl('/?uke=12&scene=walk');
    const root = newRoot();
    mountApp(root, deps);
    expect(mountLanding).toHaveBeenCalledTimes(1);
    expect(mountLanding).toHaveBeenCalledWith(root);
  });

  it.each(['/spillere', '/spill.html', '/spill-x'])('shows the landing page at %s (not the game)', path => {
    setUrl(path);
    const root = newRoot();
    mountApp(root, deps);
    expect(mountLanding).toHaveBeenCalledWith(root);
    expect(root.querySelector('[data-action="start"]')).toBeNull();
  });
});

describe('old ?ramme links (the switch is gone, epic 1 retro A5)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('replaces /?ramme&seed=115 by the game address with ?seed=115, without mounting anything', () => {
    // jsdom cannot navigate, so the test hands mountApp a location that records the replace.
    const replace = vi.fn();
    vi.stubGlobal('location', { pathname: '/', search: '?ramme&seed=115', hash: '', replace });
    const root = newRoot();
    mountApp(root, deps);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith('/spill/?seed=115');
    expect(mountLanding).not.toHaveBeenCalled();
    expect(root.innerHTML).toBe('');
  });

  it.each([
    ['/', '?ramme', '', GAME_PATH],
    ['/', '?ramme&seed=115', '', '/spill/?seed=115'],
    ['/', '?seed=115&ramme&kvalitet=lav', '', '/spill/?seed=115&kvalitet=lav'],
    ['/', '?ramme=1', '#x', '/spill/#x'],
    ['/index.html', '?ramme&debrief', '', '/spill/?debrief'],
    ['/spillere', '?ramme&seed=115', '', '/spill/?seed=115'],
    ['/spill.html', '?ramme', '', GAME_PATH],
  ])('legacyFrameUrl(%s, %s, %s) is %s', (path, search, hash, target) => {
    expect(legacyFrameUrl(path, search, hash)).toBe(target);
  });

  it.each([
    ['/', ''],
    ['/', '?seed=115'],
    ['/spill/', '?ramme&seed=115'],
    ['/spill', '?ramme'],
  ])('legacyFrameUrl(%s, %s) is null: nothing to redirect', (path, search) => {
    expect(legacyFrameUrl(path, search)).toBeNull();
  });
});

describe('mountApp at /spill/ (the game)', () => {
  beforeEach(() => setUrl('/spill/'));

  it('renders the frame instead of the landing page', () => {
    const root = newRoot();
    mountApp(root, deps);
    startPlaythrough(root);
    expect(mountLanding).not.toHaveBeenCalled();
    for (const region of ['top-bar', 'warnings', 'step-rail', 'main', 'form', 'view3d', 'consequence', 'adviser']) {
      expect(root.querySelector(`[data-region="${region}"]`), region).not.toBeNull();
    }
  });

  it('puts form, 3D card and consequence card in the main grid', () => {
    const root = newRoot();
    mountApp(root, deps);
    startPlaythrough(root);
    const main = root.querySelector('[data-region="main"]')!;
    for (const region of ['form', 'view3d', 'consequence']) {
      expect(main.querySelector(`[data-region="${region}"]`), region).not.toBeNull();
    }
  });

  it('lists the five stage 1 steps in order, each with a data-action', () => {
    const root = newRoot();
    mountApp(root, deps);
    startPlaythrough(root);
    const steps = [...root.querySelectorAll<HTMLElement>('[data-region="step-rail"] [data-action="step"]')];
    expect(steps.map(s => s.querySelector('.step-label')!.textContent)).toEqual(Object.values(STEPS));
  });

  it('marks Oppdrag as the current step and the four later steps as disabled but focusable', () => {
    const root = newRoot();
    mountApp(root, deps);
    startPlaythrough(root);
    const steps = [...root.querySelectorAll<HTMLButtonElement>('[data-action="step"]')];
    expect(steps[0].getAttribute('aria-current')).toBe('step');
    expect(steps[0].hasAttribute('aria-disabled')).toBe(false);
    for (const step of steps.slice(1)) {
      expect(step.getAttribute('aria-disabled')).toBe('true');
      expect(step.hasAttribute('aria-current')).toBe(false);
      expect(step.disabled).toBe(false);
    }
  });

  it('has the project name as the heading and an active Beslutningslogg button in the top bar (story 5.7)', () => {
    const root = newRoot();
    mountApp(root, deps);
    startPlaythrough(root);
    const topBar = root.querySelector('[data-region="top-bar"]')!;
    expect(topBar.querySelector('h1.project-name')).not.toBeNull();
    expect(topBar.querySelector('[data-region="warnings"]')?.textContent).toBe('');
    const log = topBar.querySelector<HTMLButtonElement>('[data-action="log"]')!;
    expect(log.textContent).toBe(DECISION_LOG);
    expect(log.hasAttribute('aria-disabled')).toBe(false);
    expect(log.disabled).toBe(false);
  });

  it('hides the key-figure meters from assistive tech', () => {
    const root = newRoot();
    mountApp(root, deps);
    startPlaythrough(root);
    const meters = [...root.querySelectorAll('.key-figure-meter')];
    expect(meters).toHaveLength(3);
    for (const meter of meters) expect(meter.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows the empty-value dash for every key figure', () => {
    const root = newRoot();
    mountApp(root, deps);
    startPlaythrough(root);
    const values = [...root.querySelectorAll('.key-figure-value')].map(v => v.textContent);
    expect(values).toEqual([EMPTY_VALUE, EMPTY_VALUE, EMPTY_VALUE]);
  });

  it('makes the skip link to the adviser the first focusable element', () => {
    const root = newRoot();
    mountApp(root, deps);
    startPlaythrough(root);
    const first = root.querySelector<HTMLAnchorElement>('a[href], button, input, select, textarea, [tabindex]')!;
    expect(first.textContent).toBe(SKIP_TO_ADVISER);
    const target = root.querySelector(first.getAttribute('href')!);
    expect(target?.getAttribute('data-region')).toBe('adviser');
  });

  it('has the desktop notice for windows under 1280 px', () => {
    const root = newRoot();
    mountApp(root, deps);
    startPlaythrough(root);
    expect(root.querySelector('.desktop-notice')?.textContent?.trim()).toBe(DESKTOP_NOTICE);
  });

  it('leaves the leave guard off before Start and turns it on at Start', () => {
    const root = newRoot();
    mountApp(root, deps);
    expect(leavePrevented()).toBe(false);
    startPlaythrough(root);
    expect(leavePrevented()).toBe(true);
  });
});

describe('mountFrame', () => {
  it('runs exactly one handler, once, for a click on a child of a [data-action] element', () => {
    const root = newRoot();
    const step = vi.fn();
    const other = vi.fn();
    mountFrame(root, { step, other });
    const label = root.querySelector<HTMLElement>('[data-step="konsept"] .step-label')!;
    label.click();
    expect(step).toHaveBeenCalledTimes(1);
    expect(step).toHaveBeenCalledWith(root.querySelector('[data-step="konsept"]'));
    expect(other).not.toHaveBeenCalled();
  });

  it('ignores clicks on elements without a known action', () => {
    const root = newRoot();
    const step = vi.fn();
    mountFrame(root, { step });
    root.querySelector<HTMLElement>('.project-name')!.click();
    root.querySelector<HTMLElement>('[data-step="konsept"]')!.setAttribute('data-action', 'unknown');
    root.querySelector<HTMLElement>('[data-step="konsept"]')!.click();
    expect(step).not.toHaveBeenCalled();
  });
});

describe('setLeaveGuard', () => {
  const fire = () => {
    const e = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(e);
    return e.defaultPrevented;
  };

  afterEach(() => setLeaveGuard(window, false));

  it('prevents beforeunload while on, and stops when turned off', () => {
    setLeaveGuard(window, true);
    expect(fire()).toBe(true);
    setLeaveGuard(window, false);
    expect(fire()).toBe(false);
  });

  it('also sets a non-empty returnValue, for browsers that prompt only on that', () => {
    let listener: ((e: Event) => void) | undefined;
    const target = {
      addEventListener: (_type: 'beforeunload', l: (e: Event) => void) => {
        listener = l;
      },
      removeEventListener: () => {},
    };
    setLeaveGuard(target, true);
    // A plain Event's returnValue is the legacy boolean, so the handler gets a stand-in.
    const e = { preventDefault: vi.fn(), returnValue: '' };
    listener!(e as unknown as Event);
    expect(e.preventDefault).toHaveBeenCalledTimes(1);
    expect(e.returnValue).not.toBe('');
  });

  it('adds only one handler when turned on twice', () => {
    const add = vi.spyOn(window, 'addEventListener');
    try {
      setLeaveGuard(window, true);
      setLeaveGuard(window, true);
      expect(add.mock.calls.filter(([type]) => type === 'beforeunload')).toHaveLength(1);
    } finally {
      add.mockRestore();
    }
    setLeaveGuard(window, false);
    expect(fire()).toBe(false);
  });
});

describe('mountApp at /spill/: the 3D card (story 2.4)', () => {
  it('without a 3D factory the card shows the empty site as a drawing and text', () => {
    setUrl('/spill/');
    const root = newRoot();
    mountApp(root, deps);
    startPlaythrough(root);
    const card = root.querySelector('[data-region="view3d"]');
    expect(card?.querySelector('.view-title')?.textContent).toBe('Tom tomt');
    expect(card?.querySelector('.view-stage')?.getAttribute('data-mode')).toBe('fallback');
  });

  it('with WebGL, the factory from deps gets the card host that holds the canvas', async () => {
    setUrl('/spill/');
    // jsdom has no WebGL: pretend it does, so the card asks for the view.
    const getContext = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({ getExtension: () => null } as unknown as RenderingContext);
    const factory = vi.fn(() => Promise.resolve({ update: vi.fn(), setActive: vi.fn(), dispose: vi.fn() }));
    const root = newRoot();
    mountApp(root, { ...deps, view3d: factory });
    // The start screen has no 3D card: the frame, and with it the card, comes at Start (story 2.3).
    expect(factory).not.toHaveBeenCalled();
    startPlaythrough(root);
    expect(factory).toHaveBeenCalledWith(root.querySelector('[data-region="view3d-host"]'));
    await new Promise(r => setTimeout(r, 0));
    expect(root.querySelector('.view-stage')?.getAttribute('data-mode')).toBe('3d');
    getContext.mockRestore();
  });
});

describe('start screen (/spill/)', () => {
  beforeEach(() => setUrl('/spill/'));

  it('shows the start screen, not the frame, with Middels checked', () => {
    const root = newRoot();
    mountApp(root, flowDeps);
    expect(root.querySelector('.app-frame')).toBeNull();
    expect(q(root, '.start-title').textContent).toBe(START.title);
    expect(q(root, '.start-premise').textContent).toBe(START.premise);
    expect(q(root, 'fieldset legend').textContent).toBe(START.difficultyLegend);
    const radios = [...root.querySelectorAll<HTMLInputElement>('fieldset input[type="radio"]')];
    expect(radios.map(r => r.parentElement?.textContent?.trim())).toEqual(Object.values(DIFFICULTIES));
    expect(radios.filter(r => r.checked).map(r => r.value)).toEqual(['medium']);
    expect(q(root, '[data-action="start"]').textContent).toBe(START.start);
    expect(start).not.toHaveBeenCalled();
  });

  it('starts with deps.seed() and medium, shows the frame with Oppdrag current and focuses the meeting heading', () => {
    const root = started();
    expect(start).toHaveBeenCalledTimes(1);
    expect(start).toHaveBeenCalledWith({ seed: 115, difficulty: 'medium' });
    expect(root.querySelector('.start-screen')).toBeNull();
    expect(root.querySelector('.app-frame')).not.toBeNull();
    expect(stepButton(root, 'oppdrag').getAttribute('aria-current')).toBe('step');
    expect(leavePrevented()).toBe(true);
    expect(document.activeElement).toBe(q(root, '.meeting-heading'));
    expect(q(root, '[data-region="form"] .meeting-heading').textContent).toBe(MEETING.heading);
  });

  it('reads the difficulty from the checked radio at Start (click on the label)', () => {
    const root = newRoot();
    mountApp(root, flowDeps);
    q(root, 'input[value="hard"]').parentElement?.click();
    startPlaythrough(root);
    expect(start).toHaveBeenCalledWith({ seed: 115, difficulty: 'hard' });
  });

  it('reads the difficulty from the checked radio at Start (checked by keyboard)', () => {
    const root = newRoot();
    mountApp(root, flowDeps);
    q<HTMLInputElement>(root, 'input[value="easy"]').checked = true;
    startPlaythrough(root);
    expect(start).toHaveBeenCalledWith({ seed: 115, difficulty: 'easy' });
  });
});

describe('seed from the URL', () => {
  it.each([
    ['42', 42],
    ['0', 0],
    ['4294967295', 4_294_967_295],
  ])('uses ?seed=%s', (raw, seed) => {
    started(`?seed=${raw}`);
    expect(start).toHaveBeenCalledWith({ seed, difficulty: 'medium' });
  });

  it('reads ?seed= beside ?kvalitet= at /spill/', () => {
    started('?seed=7&kvalitet=lav');
    expect(start).toHaveBeenCalledWith({ seed: 7, difficulty: 'medium' });
  });

  it('opens the game at /spill without the trailing slash too', () => {
    setUrl('/spill?seed=42');
    const root = newRoot();
    mountApp(root, flowDeps);
    expect(mountLanding).not.toHaveBeenCalled();
    startPlaythrough(root);
    expect(start).toHaveBeenCalledWith({ seed: 42, difficulty: 'medium' });
  });

  it.each(['', '-1', '4294967296', '1.5', '1e3', '0x2A', 'abc', '%2042', '+42'])('ignores ?seed=%s', raw => {
    started(`?seed=${raw}`);
    expect(start).toHaveBeenCalledWith({ seed: 115, difficulty: 'medium' });
  });

  it('seedFromUrl accepts only 1 to 10 decimal digits up to 2^32 − 1', () => {
    expect(seedFromUrl('?seed=007')).toBe(7);
    expect(seedFromUrl('?seed=12345678901')).toBeNull();
    expect(seedFromUrl('?kvalitet=lav')).toBeNull();
  });
});

describe('site-office meeting', () => {
  it('starts on line 1, adds one line per Neste and labels the last button Gå til Konsept', () => {
    const root = started();
    expect(q(root, '.meeting-speaker').textContent).toBe(MEETING.speaker);
    expect(shownLines(root)).toEqual(lines.slice(0, 1));
    const button = nextButton(root);
    expect(button.textContent).toBe(MEETING.next);
    expect(skipButton(root).textContent).toBe(MEETING.skip);
    for (let n = 2; n <= 4; n++) {
      button.focus();
      button.click();
      expect(nextButton(root)).toBe(button);
      expect(document.activeElement).toBe(button);
      expect(shownLines(root)).toEqual(lines.slice(0, n));
      expect(skipButton(root)).not.toBeNull();
    }
    expect(button.textContent).toBe(MEETING.end);
    expect(stepLefts('oppdrag')).toHaveLength(0);
  });

  it('puts the lines in a polite live region', () => {
    const root = started();
    const live = q(root, '[data-region="meeting-lines"]');
    expect(live.getAttribute('aria-live')).toBe('polite');
    nextButton(root).click();
    expect(live.textContent).toContain(lines[1]);
  });

  it('appends only the new line on Neste: the earlier lines stay the same nodes', () => {
    const root = started();
    const live = q(root, '[data-region="meeting-lines"]');
    const before = [...live.children];
    nextButton(root).click();
    const middle = [...live.children];
    expect(middle.slice(0, 1)).toEqual(before);
    expect(middle[0]).toBe(before[0]);
    nextButton(root).click();
    const after = [...live.children];
    expect(after).toHaveLength(3);
    for (let i = 0; i < middle.length; i++) expect(after[i]).toBe(middle[i]);
  });

  it('builds the order from the engine: 100 workplaces, uke 67, 171,0 MNOK', () => {
    expect(lines[1]).toContain(String(fixed.workplaces.value));
    expect(lines[2]).toContain('uke 67');
    expect(lines[3]).toContain('171,0 MNOK');
  });

  it('settles each target into the top bar on the line that names it; risk stays empty', () => {
    const root = started();
    const settled = () => [figure(root, 'finish'), figure(root, 'budget'), figure(root, 'risk')];
    expect(settled()).toEqual([EMPTY_VALUE, EMPTY_VALUE, EMPTY_VALUE]);
    nextButton(root).click();
    expect(settled()).toEqual([EMPTY_VALUE, EMPTY_VALUE, EMPTY_VALUE]);
    nextButton(root).click();
    expect(settled()).toEqual(['– / uke 67', EMPTY_VALUE, EMPTY_VALUE]);
    nextButton(root).click();
    expect(settled()).toEqual(['– / uke 67', '– / 171,0 MNOK', EMPTY_VALUE]);
  });

  /** Skip, or End on the last line, both lead here. */
  function expectKonsept(root: HTMLElement) {
    expect(figure(root, 'finish')).toBe('– / uke 67');
    expect(figure(root, 'budget')).toBe('– / 171,0 MNOK');
    expect(figure(root, 'risk')).toBe(EMPTY_VALUE);
    const left = stepLefts('oppdrag');
    expect(left).toHaveLength(1);
    expect(left[0].at).toBe(NOW);
    expect(current().log).toHaveLength(1);
    expect(stepButton(root, 'konsept').getAttribute('aria-current')).toBe('step');
    expect(stepButton(root, 'oppdrag').hasAttribute('aria-current')).toBe(false);
    expect(stepButton(root, 'oppdrag').getAttribute('data-status')).toBe('done');
    expect(stepButton(root, 'oppdrag').hasAttribute('aria-disabled')).toBe(false);
    expect(stepButton(root, 'oppdrag').textContent).toContain(DONE_STEP);
    expect(stepButton(root, 'konsept').textContent).not.toContain(DONE_STEP);
    const heading = q(root, '[data-region="form"] .step-title');
    expect(heading.textContent).toBe(STEPS.konsept);
    expect(document.activeElement).toBe(heading);
    expect(root.querySelector('.meeting')).toBeNull();
  }

  it.each([0, 1, 2, 3])(
    'Hopp over on line %i shows both targets, logs leaving Oppdrag once and opens Konsept',
    line => {
      const root = started();
      for (let i = 0; i < line; i++) nextButton(root).click();
      skipButton(root).click();
      expectKonsept(root);
    },
  );

  it('Gå til Konsept on the last line does the same as Hopp over', () => {
    const root = started();
    for (let i = 0; i < 4; i++) nextButton(root).click();
    expectKonsept(root);
  });

  it('reopens Oppdrag from Konsept: logs leaving Konsept, restarts the meeting, keeps the targets', () => {
    const root = started();
    skipButton(root).click();
    stepButton(root, 'oppdrag').click();
    const left = stepLefts('konsept');
    expect(left).toHaveLength(1);
    expect(left[0].at).toBe(NOW);
    expect(current().log).toHaveLength(2);
    expect(stepButton(root, 'oppdrag').getAttribute('aria-current')).toBe('step');
    expect(stepButton(root, 'konsept').getAttribute('data-status')).toBe('done');
    expect(shownLines(root)).toEqual(lines.slice(0, 1));
    expect(nextButton(root).textContent).toBe(MEETING.next);
    expect(figure(root, 'finish')).toBe('– / uke 67');
    expect(figure(root, 'budget')).toBe('– / 171,0 MNOK');
    expect(document.activeElement).toBe(q(root, '.meeting-heading'));
  });

  it('ignores clicks on upcoming steps and on the current step: no change, no log entry', () => {
    const root = started();
    nextButton(root).click();
    for (const id of ['oppdrag', 'konsept', 'tidsplan', 'risiko', 'leggFrem']) stepButton(root, id).click();
    expect(reduce).not.toHaveBeenCalled();
    expect(stepButton(root, 'oppdrag').getAttribute('aria-current')).toBe('step');
    expect(shownLines(root)).toEqual(lines.slice(0, 2));
    for (const id of ['konsept', 'tidsplan', 'risiko', 'leggFrem']) {
      expect(stepButton(root, id).getAttribute('aria-disabled')).toBe('true');
    }
  });

  it('never re-renders the frame root or the 3D region', () => {
    const root = started();
    const frame = q(root, '.app-frame');
    const view3d = q(root, '[data-region="view3d"]');
    nextButton(root).click();
    skipButton(root).click();
    stepButton(root, 'oppdrag').click();
    expect(q(root, '.app-frame')).toBe(frame);
    expect(q(root, '[data-region="view3d"]')).toBe(view3d);
  });
});
