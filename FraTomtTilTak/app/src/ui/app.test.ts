// @vitest-environment jsdom
// The mountApp smoke test with fake deps (story 2.2) and the start and meeting flow (story 2.3).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The landing page has its own scroll and 3D code; here we only check that mountApp hands it the root.
vi.mock('../landing', () => ({ mountLanding: vi.fn() }));
// start and reduce are wrapped (not replaced), so the tests can read the seed, the difficulty and the log.
vi.mock('../engine/playthrough', async importOriginal => {
  const actual = await importOriginal<typeof import('../engine/playthrough')>();
  return { ...actual, start: vi.fn(actual.start), reduce: vi.fn(actual.reduce) };
});

import { CONCEPT, conceptRows } from '../content/concept';
import {
  BAND_NAME,
  DECISION_LOG,
  DESKTOP_NOTICE,
  DONE_STEP,
  EMPTY_VALUE,
  SKIP_TO_ADVISER,
  STEPS,
} from '../content/frame';
import { MEETING, meetingLines } from '../content/meeting';
import { DIFFICULTIES, START } from '../content/start';
import { fixed } from '../engine/data/params';
import { derive } from '../engine/derive';
import { type Playthrough, reduce, start } from '../engine/playthrough';
import { mountLanding } from '../landing';
import { type AppDeps, mountApp, mountFrame, seedFromUrl } from './app';
import { setLeaveGuard } from './leaveGuard';

const deps: AppDeps = { now: () => 0, seed: () => 115 };

function setUrl(search: string) {
  window.history.replaceState(null, '', `/${search}`);
}

function newRoot(): HTMLElement {
  document.body.innerHTML = '<div id="app"></div>';
  return document.querySelector<HTMLElement>('#app')!;
}

/** Presses "Start ny gjennomspilling" on the start screen. */
function startPlaythrough(root: HTMLElement) {
  root.querySelector<HTMLElement>('[data-action="start"]')!.click();
}

const leavePrevented = () => {
  const e = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(e);
  return e.defaultPrevented;
};

beforeEach(() => {
  vi.mocked(mountLanding).mockClear();
  vi.mocked(start).mockClear();
  vi.mocked(reduce).mockClear();
});
afterEach(() => {
  setUrl('');
  setLeaveGuard(window, false);
});

describe('mountApp without ?ramme', () => {
  it('shows the landing page in the given root', () => {
    const root = newRoot();
    mountApp(root, deps);
    expect(mountLanding).toHaveBeenCalledTimes(1);
    expect(mountLanding).toHaveBeenCalledWith(root);
    expect(root.querySelector('.app-frame')).toBeNull();
  });

  it('ignores the old v0.5 URL parameters (?uke, ?scene)', () => {
    setUrl('?uke=12&scene=walk');
    const root = newRoot();
    mountApp(root, deps);
    expect(mountLanding).toHaveBeenCalledTimes(1);
    expect(mountLanding).toHaveBeenCalledWith(root);
  });
});

describe('mountApp with ?ramme', () => {
  beforeEach(() => setUrl('?ramme'));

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

  it('has the project name as the heading and a disabled Beslutningslogg button in the top bar', () => {
    const root = newRoot();
    mountApp(root, deps);
    startPlaythrough(root);
    const topBar = root.querySelector('[data-region="top-bar"]')!;
    expect(topBar.querySelector('h1.project-name')).not.toBeNull();
    expect(topBar.querySelector('[data-region="warnings"]')?.textContent).toBe('');
    const log = topBar.querySelector<HTMLButtonElement>('[data-action="log"]')!;
    expect(log.textContent).toBe(DECISION_LOG);
    expect(log.getAttribute('aria-disabled')).toBe('true');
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

describe('mountApp with ?ramme: the 3D card (story 2.4)', () => {
  it('without a 3D factory the card shows the empty site as a drawing and text', () => {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, deps);
    startPlaythrough(root);
    const card = root.querySelector('[data-region="view3d"]');
    expect(card?.querySelector('.view-title')?.textContent).toBe('Tom tomt');
    expect(card?.querySelector('.view-stage')?.getAttribute('data-mode')).toBe('fallback');
  });

  it('with WebGL, the factory from deps gets the card host that holds the canvas', async () => {
    setUrl('?ramme');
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

// Story 2.3: start screen and site-office meeting (I/O matrix rows).

const NOW = 1_234;
const flowDeps: AppDeps = { now: () => NOW, seed: () => 115 };

/** The playthrough the app holds now: the last accepted reduce result, else the started one. */
function current(): Playthrough {
  const accepted = vi.mocked(reduce).mock.results.map(r => r.value as Playthrough);
  return accepted.at(-1) ?? (vi.mocked(start).mock.results.at(-1)!.value as Playthrough);
}

const stepLefts = (step: string) => current().log.filter(e => e.kind === 'stepLeft' && e.step === step);

function started(search = '?ramme'): HTMLElement {
  setUrl(search);
  const root = newRoot();
  mountApp(root, flowDeps);
  startPlaythrough(root);
  return root;
}

const q = <T extends HTMLElement = HTMLElement>(root: HTMLElement, selector: string) =>
  root.querySelector<T>(selector)!;
const nextButton = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="meetingNext"]');
const skipButton = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="meetingSkip"]');
const shownLines = (root: HTMLElement) =>
  [...root.querySelectorAll('[data-region="meeting-lines"] .meeting-line')].map(l => l.textContent);
const figure = (root: HTMLElement, id: string) => q(root, `[data-figure="${id}"] .key-figure-value`).textContent;
const stepButton = (root: HTMLElement, id: string) => q<HTMLButtonElement>(root, `[data-step="${id}"]`);

const lines = meetingLines({
  workplaces: fixed.workplaces.value,
  ...derive(start({ seed: 1, difficulty: 'medium' })).targets,
});

describe('start screen (?ramme)', () => {
  beforeEach(() => setUrl('?ramme'));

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
    started(`?ramme&seed=${raw}`);
    expect(start).toHaveBeenCalledWith({ seed, difficulty: 'medium' });
  });

  it.each(['', '-1', '4294967296', '1.5', '1e3', '0x2A', 'abc', '%2042', '+42'])('ignores ?seed=%s', raw => {
    started(`?ramme&seed=${raw}`);
    expect(start).toHaveBeenCalledWith({ seed: 115, difficulty: 'medium' });
  });

  it('seedFromUrl accepts only 1 to 10 decimal digits up to 2^32 − 1', () => {
    expect(seedFromUrl('?seed=007')).toBe(7);
    expect(seedFromUrl('?seed=12345678901')).toBeNull();
    expect(seedFromUrl('?ramme')).toBeNull();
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

// Story 2.5: the Konsept step (I/O matrix rows).

describe('Konsept step', () => {
  /** Starts a playthrough and skips the meeting, so Konsept is open. */
  function konsept(d: AppDeps = flowDeps): HTMLElement {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, d);
    startPlaythrough(root);
    skipButton(root).click();
    return root;
  }

  const slider = (root: HTMLElement) => q<HTMLInputElement>(root, '#floors-slider');
  const numberField = (root: HTMLElement) => q<HTMLInputElement>(root, '#floors-number');
  const radio = (root: HTMLElement, system: string) =>
    q<HTMLInputElement>(root, `input[name="system"][value="${system}"]`);
  const conceptNext = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="conceptNext"]');
  const row = (root: HTMLElement, id: string) => q(root, `[data-region="consequence"] tr[data-row="${id}"]`);
  const rowValue = (root: HTMLElement, id: string) => row(root, id).querySelector('td')!.textContent;

  function fire(el: HTMLInputElement, type: 'input' | 'change', value?: string) {
    if (value !== undefined) el.value = value;
    el.dispatchEvent(new Event(type, { bubbles: true }));
  }

  /** Every table value equals the formatted `derive(state).concept` of the app's current state. */
  function expectTable(root: HTMLElement) {
    const d = derive(current());
    const heightBreach = d.breaches.find(b => b.limit === 'height');
    const expected = conceptRows({
      plotArea: d.concept.plotArea,
      plotCost: d.concept.plotCost,
      buildingCost: d.concept.buildingCost,
      height: d.concept.height,
      heightLimit: heightBreach ? heightBreach.max : null,
      week: d.concept.referenceWeek,
      siteOverheadPerWeek: d.concept.siteOverheadPerWeek,
    });
    const shown = [...root.querySelectorAll('[data-region="consequence"] tr')].map(tr => [
      tr.querySelector('th')!.textContent,
      tr.querySelector('td')!.textContent,
    ]);
    expect(shown).toEqual(
      expected.map(r => [r.label, r.id === 'week' ? `${r.value} ${BAND_NAME[d.concept.weekBand]}` : r.value]),
    );
  }

  it('opens with the plot card, the start concept (5 floors, cast) and its consequences', () => {
    const root = konsept();
    expect(q(root, '.step-intro').textContent).toBe(CONCEPT.intro);
    expect([...root.querySelectorAll('.plot-facts li')].map(li => li.textContent)).toEqual([
      '140 000 kr/m² tomt',
      'maks 60 % BYA',
      'maks 28 m høyde',
    ]);
    expect([slider(root).value, numberField(root).value]).toEqual(['5', '5']);
    expect(radio(root, 'cast').checked).toBe(true);
    expect(q(root, '[data-region="consequence"] caption').textContent).toBe(CONCEPT.tableCaption);
    expectTable(root);
    expect(rowValue(root, 'siteOverhead')).toBe('0,3 MNOK per uke');
    expect(row(root, 'week').querySelector('.badge')).not.toBeNull();
    expect(q(root, '[data-region="concept-alert"]').children).toHaveLength(0);
    expect(conceptNext(root).textContent).toBe(CONCEPT.next);
    expect(conceptNext(root).hasAttribute('aria-disabled')).toBe(false);
    expect(q(root, '[data-region="warnings"]').textContent).toBe('');
  });

  it.each([3, 4, 6, 7, 8])(
    'the slider at %i floors: table from derive, number mirrors, focus and input node stay',
    n => {
      const root = konsept();
      const s = slider(root);
      s.focus();
      fire(s, 'input', String(n));
      expect(current().draft.concept.floors).toBe(n);
      expect(numberField(root).value).toBe(String(n));
      expectTable(root);
      expect(document.activeElement).toBe(s);
      expect(slider(root)).toBe(s);
      expect(q(root, '.slider-tick[data-current]').textContent).toBe(String(n));
    },
  );

  it('uses native controls, so arrows, Home and End work by keyboard: a 3–8 range in steps of 1, one radio group', () => {
    const root = konsept();
    const s = slider(root);
    expect([s.type, s.min, s.max, s.step]).toEqual(['range', '3', '8', '1']);
    expect([numberField(root).type, numberField(root).min, numberField(root).max]).toEqual(['number', '3', '8']);
    expect(q(root, `label[for="${s.id}"]`).textContent).toBe(CONCEPT.floorsLabel);
    const radios = [...root.querySelectorAll<HTMLInputElement>('input[type="radio"][data-input="system"]')];
    expect(radios.map(r => r.name)).toEqual(['system', 'system', 'system', 'system']);
    expect(q(root, '.system-options legend').textContent).toBe(CONCEPT.systemLegend);
  });

  it('moving the slider logs nothing; only leaving the step does', () => {
    const root = konsept();
    const before = current().log.length;
    for (const n of ['6', '7', '8', '7']) fire(slider(root), 'input', n);
    expect(current().log).toHaveLength(before);
  });

  it('typing a whole number in range in the number field commits it and moves the slider', () => {
    const root = konsept();
    const field = numberField(root);
    field.focus();
    fire(field, 'input', '7');
    expect(current().draft.concept.floors).toBe(7);
    expect(slider(root).value).toBe('7');
    expectTable(root);
    expect(document.activeElement).toBe(field);
  });

  it.each(['9', '2', '', '7.5'])('typing "%s" changes nothing; on change the field returns to the floors', typed => {
    const root = konsept();
    fire(numberField(root), 'input', '6');
    fire(numberField(root), 'input', typed);
    expect(current().draft.concept.floors).toBe(6);
    expect(slider(root).value).toBe('6');
    fire(numberField(root), 'change');
    expect(numberField(root).value).toBe('6');
  });

  it.each(['precast', 'steel', 'clt', 'cast'])('choosing %s updates the figures at once and keeps focus', system => {
    const root = konsept();
    fire(slider(root), 'input', '7');
    const r = radio(root, system);
    r.focus();
    r.checked = true;
    fire(r, 'change');
    expect(current().draft.concept.system).toBe(system);
    expectTable(root);
    expect(document.activeElement).toBe(r);
  });

  it('8 floors: red InfoBar, red height row with its limit, 1 varsel, Neste blocked with a visible reason', () => {
    const root = konsept();
    fire(slider(root), 'input', '8');
    const alert = q(root, '[data-region="concept-alert"]');
    expect(alert.getAttribute('aria-live')).toBe('assertive');
    expect(alert.querySelector('.infobar-error p')?.textContent).toBe(
      'Over høydegrensen. 8 etasjer gir 32 m; tomta tillater maks 28 m.',
    );
    expect(row(root, 'height').classList.contains('row-bad')).toBe(true);
    expect(rowValue(root, 'height')).toBe('32 m (maks 28 m)');
    expect(q(root, '[data-region="warnings"]').textContent).toBe('1 varsel');
    const next = conceptNext(root);
    expect(next.getAttribute('aria-disabled')).toBe('true');
    expect(next.tagName).toBe('BUTTON');
    expect(next.hasAttribute('disabled')).toBe(false);
    const reason = q(root, `#${next.getAttribute('aria-describedby')}`);
    expect(reason.textContent).toBe('Velg 7 etasjer eller færre for å gå videre.');
  });

  it('a blocked Neste does nothing on click: no log entry, Konsept stays open', () => {
    const root = konsept();
    fire(slider(root), 'input', '8');
    const before = current().log.length;
    conceptNext(root).click();
    expect(current().log).toHaveLength(before);
    expect(stepButton(root, 'konsept').getAttribute('aria-current')).toBe('step');
  });

  it('back within the limit clears the InfoBar, the red row, the count and the reason', () => {
    const root = konsept();
    fire(slider(root), 'input', '8');
    fire(slider(root), 'input', '7');
    expect(q(root, '[data-region="concept-alert"]').children).toHaveLength(0);
    expect(row(root, 'height').classList.contains('row-bad')).toBe(false);
    expect(rowValue(root, 'height')).toBe('28 m');
    expect(q(root, '[data-region="warnings"]').textContent).toBe('');
    expect(conceptNext(root).hasAttribute('aria-disabled')).toBe(false);
    expect(q(root, '[data-region="concept-reason"]').textContent).toBe('');
  });

  it('the rail cannot skip a blocked Konsept: a done Tidsplan stays shut at 8 floors, opens again at 7', () => {
    const root = konsept();
    conceptNext(root).click();
    stepButton(root, 'konsept').click();
    fire(slider(root), 'input', '8');
    const before = current().log.length;
    stepButton(root, 'tidsplan').click();
    expect(current().log).toHaveLength(before);
    expect(stepButton(root, 'konsept').getAttribute('aria-current')).toBe('step');
    stepButton(root, 'oppdrag').click();
    expect(stepButton(root, 'oppdrag').getAttribute('aria-current')).toBe('step');
    stepButton(root, 'konsept').click();
    fire(slider(root), 'input', '7');
    stepButton(root, 'tidsplan').click();
    expect(stepButton(root, 'tidsplan').getAttribute('aria-current')).toBe('step');
  });

  it('the table sits in a polite live region on Konsept only; an input replaces only the rows that changed', () => {
    const root = konsept();
    const live = q(root, '[data-region="consequence-live"]');
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(q(root, '[data-region="consequence"]').hasAttribute('aria-live')).toBe(false);
    const cell = (id: string) => row(root, id).querySelector('td');
    const [overhead, area, table] = [cell('siteOverhead'), cell('plotArea'), q(root, '.consequence-table')];
    fire(slider(root), 'input', '6');
    expect(q(root, '[data-region="consequence-live"]')).toBe(live);
    expect(q(root, '.consequence-table')).toBe(table);
    expect(cell('siteOverhead')).toBe(overhead);
    expect(cell('plotArea')).not.toBe(area);
    expectTable(root);
    conceptNext(root).click();
    expect(root.querySelector('[data-region="consequence-live"]')).toBeNull();
  });

  it('5 floors, cast: the exact rows and the band badge', () => {
    const root = konsept();
    const shown = [...root.querySelectorAll('[data-region="consequence"] tr')].map(tr => [
      tr.querySelector('th')!.textContent,
      tr.querySelector('td')!.textContent,
    ]);
    const nb = String.fromCharCode(0xa0);
    expect(shown).toEqual([
      ['Tomteareal', '767 m²'],
      ['Tomtekostnad', `107,4${nb}MNOK`],
      ['Byggekostnad', `68,5${nb}MNOK`],
      ['Høyde', '20 m'],
      ['Ferdig', 'uke 60 På mål'],
      ['Rigg og drift', `0,3${nb}MNOK per uke`],
    ]);
    const badge = q(root, 'tr[data-row="week"] .badge');
    expect([badge.dataset.band, badge.classList.contains('badge-ok')]).toEqual(['on', true]);
  });

  it('the slider commits on input only: the change at the end of a drag dispatches nothing', () => {
    const root = konsept();
    fire(slider(root), 'input', '6');
    const calls = vi.mocked(reduce).mock.calls.length;
    fire(slider(root), 'change');
    expect(vi.mocked(reduce).mock.calls.length).toBe(calls);
  });

  it('the number field has its own name, so it is not read as a second slider', () => {
    const root = konsept();
    expect(numberField(root).getAttribute('aria-label')).toBe(CONCEPT.floorsNumberLabel);
    expect(CONCEPT.floorsNumberLabel).not.toBe(CONCEPT.floorsLabel);
  });

  it('reopening Konsept at 8 floors does not rewrite the InfoBar on the next input', () => {
    const root = konsept();
    fire(slider(root), 'input', '8');
    stepButton(root, 'oppdrag').click();
    stepButton(root, 'konsept').click();
    const bar = q(root, '.infobar-error');
    const steel = radio(root, 'steel');
    steel.checked = true;
    fire(steel, 'change');
    expect(q(root, '.infobar-error')).toBe(bar);
  });

  it('Neste logs leaving Konsept, opens Tidsplan and marks Konsept done; reopening keeps the concept', () => {
    const root = konsept();
    fire(slider(root), 'input', '7');
    const r = radio(root, 'steel');
    r.checked = true;
    fire(r, 'change');
    conceptNext(root).click();
    const left = stepLefts('konsept');
    expect(left).toHaveLength(1);
    expect(left[0].at).toBe(NOW);
    expect(stepButton(root, 'tidsplan').getAttribute('aria-current')).toBe('step');
    expect(stepButton(root, 'konsept').getAttribute('data-status')).toBe('done');
    const heading = q(root, '[data-region="form"] .step-title');
    expect(heading.textContent).toBe(STEPS.tidsplan);
    expect(document.activeElement).toBe(heading);
    expect(root.querySelector('[data-region="consequence"] table')).toBeNull();
    stepButton(root, 'konsept').click();
    expect([slider(root).value, numberField(root).value]).toEqual(['7', '7']);
    expect(radio(root, 'steel').checked).toBe(true);
    expectTable(root);
  });

  it('the 3D card shows the empty site in the meeting and the concept from Konsept on, red floor at 8', async () => {
    const getContext = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({ getExtension: () => null } as unknown as RenderingContext);
    try {
      const view = { update: vi.fn(), setActive: vi.fn(), dispose: vi.fn() };
      const root = konsept({ ...flowDeps, view3d: () => Promise.resolve(view) });
      await new Promise(r => setTimeout(r, 0));
      const last = () => view.update.mock.calls.at(-1)![0];
      expect(last()).toMatchObject({ kind: 'building', floors: 5, system: 'cast', floorsOverLimit: 0 });
      fire(slider(root), 'input', '8');
      expect(last()).toMatchObject({ kind: 'building', floors: 8, floorsOverLimit: 1 });
      expect(last().footprintM2).toBe(derive(current()).concept.footprint);
      expect(q(root, '.view-title').textContent).toContain('8 etasjer');
      const steel = radio(root, 'steel');
      steel.checked = true;
      fire(steel, 'change');
      expect(last()).toMatchObject({ kind: 'building', floors: 8, system: 'steel' });
      expect(last().footprintM2).toBe(derive(current()).concept.footprint);
      stepButton(root, 'oppdrag').click();
      expect(last()).toMatchObject({ kind: 'empty' });
    } finally {
      getContext.mockRestore();
    }
  });
});
