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

import {
  ADVISER,
  type AdviserText,
  ASK,
  CHIPS_LABEL,
  NO_PREPARED_ANSWER,
  PREPARED_CAPTION,
  PREPARED_LABEL,
  steerText,
  forslagText,
  greetingText,
  MESSAGE_LABEL,
  QUESTION_PREFIX,
  varselText,
  vurderingText,
} from '../content/adviser';
import { chipsFor, PREPARED } from '../content/prepared';
import { createAdviser, preparedAnswer } from '../ai/ask';
import { CLIENT_LIMITS } from '../ai/contract';
import { factsFor } from '../ai/facts';
import { guard } from '../ai/guard';
import { referenceDurations } from '../engine/concept';
import { CONCEPT, conceptRows } from '../content/concept';
import { suggest } from '../engine/adviser/suggest';
import { warn, warningKey } from '../engine/adviser/warn';
import { formatNokAsMnok, formatNokAsMnokFine } from '../content/format';
import { exposureText, optionText, RESPONSE_NAME, RISK, RISK_NAME } from '../content/risk';
import { knownRisks, responseOutcomes } from '../engine/risks';
import { shortReason } from '../content/durations';
import { GANTT, MILESTONE_NAME, MILESTONES, PART_NAME, SCHEDULE, USE_SUGGESTION } from '../content/schedule';
import {
  BAND_NAME,
  DECISION_LOG,
  warningCount,
  DESKTOP_NOTICE,
  DONE_STEP,
  EMPTY_VALUE,
  SKIP_TO_ADVISER,
  STEPS,
} from '../content/frame';
import { MEETING, meetingLines } from '../content/meeting';
import { APPROVAL, PRESENT, warningText } from '../content/present';
import { TERM_IDS, TERMS } from '../content/terms';
import { DIFFICULTIES, START } from '../content/start';
import { fixed } from '../engine/data/params';
import { derive } from '../engine/derive';
import { type Playthrough, reduce, STEP_ORDER, type Step, start } from '../engine/playthrough';
import { mountLanding } from '../landing';
import { type AppDeps, mountApp, mountFrame, seedFromUrl } from './app';
import { setLeaveGuard } from './leaveGuard';
import { TERM_SKIP, termPattern } from './terms';
import { approvalBlockedReason, presentHtml } from './surfaces/present';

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

  it('the table sits in a polite live region; an input replaces only the rows that changed', () => {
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
    expect(q(root, '[data-region="consequence"] caption').textContent).toBe(SCHEDULE.tableCaption);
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
    expect(q(root, '[data-region="consequence"] caption').textContent).toBe(SCHEDULE.tableCaption);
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

// Story 2.6: the Tidsplan step (I/O matrix rows).

describe('Tidsplan step', () => {
  const ORDER = ['permit', 'ground', 'frame', 'envelope', 'interior', 'handover'] as const;
  const WEEKS = [12, 13, 8, 10, 10, 5];

  /** Starts a playthrough, skips the meeting and goes on from Konsept, so Tidsplan is open. */
  function tidsplan(d: AppDeps = flowDeps): HTMLElement {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, d);
    startPlaythrough(root);
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    return root;
  }

  const field = (root: HTMLElement, part: string) => q<HTMLInputElement>(root, `#duration-${part}`);
  const next = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="scheduleNext"]');
  const reason = (root: HTMLElement) => q(root, '[data-region="schedule-reason"]').textContent;
  const bars = (root: HTMLElement) =>
    [...root.querySelectorAll<SVGRectElement>('[data-region="gantt"] rect.g-bar')].map(b => b.dataset.part);
  const cellText = (root: HTMLElement, id: string) =>
    q(root, `[data-region="consequence"] tr[data-row="${id}"] td`).textContent;

  /** Types a value and commits it by blur (change), as a browser does. */
  function commit(root: HTMLElement, part: string, value: string) {
    const el = field(root, part);
    el.focus();
    el.value = value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function fillAll(root: HTMLElement) {
    for (const [i, part] of ORDER.entries()) commit(root, part, String(WEEKS[i]));
  }

  it('opens with six empty fields in order, the empty Gantt, and Neste blocked with a count', () => {
    const root = tidsplan();
    const fields = [...root.querySelectorAll<HTMLInputElement>('input[data-input="duration"]')];
    expect(fields.map(f => f.dataset.part)).toEqual([...ORDER]);
    expect(fields.map(f => f.value)).toEqual(['', '', '', '', '', '']);
    expect(fields.map(f => q(root, `label[for="${f.id}"]`).textContent)).toEqual(Object.values(PART_NAME));
    expect(q(root, '[data-region="gantt"] svg').textContent).toContain(GANTT.empty);
    expect(bars(root)).toEqual([]);
    expect(next(root).getAttribute('aria-disabled')).toBe('true');
    expect(reason(root)).toBe('Fyll inn varighet for 6 hoveddeler til.');
    expect(root.querySelector('.infobar')).toBeNull();
    expect(cellText(root, 'week')).toBe('–');
  });

  it('shows the Gantt in the right column instead of the 3D card, and the 3D card again on Konsept', () => {
    const root = tidsplan();
    expect(q(root, '[data-region="gantt"]').hidden).toBe(false);
    expect(q(root, '[data-region="view3d"]').hidden).toBe(true);
    stepButton(root, 'konsept').click();
    expect(q(root, '[data-region="gantt"]').hidden).toBe(true);
    expect(q(root, '[data-region="view3d"]').hidden).toBe(false);
  });

  it('a commit draws the bar, lowers the count, and keeps focus and the field node', () => {
    const root = tidsplan();
    const el = field(root, 'permit');
    commit(root, 'permit', '12');
    expect(current().draft.estimates.permit).toBe(12);
    expect(bars(root)).toEqual(['permit']);
    expect(reason(root)).toBe('Fyll inn varighet for 5 hoveddeler til.');
    expect(document.activeElement).toBe(el);
    expect(field(root, 'permit')).toBe(el);
    expect(q(root, '[data-region="gantt-rows"] tr[data-part="permit"]').textContent).toBe(`${PART_NAME.permit}01212`);
  });

  it('Enter commits too', () => {
    const root = tidsplan();
    const el = field(root, 'permit');
    el.focus();
    el.value = '9';
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(current().draft.estimates.permit).toBe(9);
    expect(document.activeElement).toBe(el);
  });

  it('Enter and then blur commit once: the same value again changes nothing', () => {
    const root = tidsplan();
    const el = field(root, 'permit');
    el.focus();
    el.value = '9';
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const after = current();
    el.dispatchEvent(new Event('change', { bubbles: true }));
    expect(current()).toBe(after);
  });

  it('typing alone commits nothing', () => {
    const root = tidsplan();
    const el = field(root, 'permit');
    el.value = '12';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    expect(current().draft.estimates.permit).toBeNull();
  });

  it('partial: bars stop at the first empty part, later filled parts wait', () => {
    const root = tidsplan();
    commit(root, 'permit', '12');
    commit(root, 'ground', '13');
    commit(root, 'envelope', '10');
    expect(bars(root)).toEqual(['permit', 'ground']);
    expect(reason(root)).toBe('Fyll inn varighet for 3 hoveddeler til.');
    commit(root, 'frame', '8');
    expect(bars(root)).toEqual(['permit', 'ground', 'frame', 'envelope']);
  });

  it('all six: six critical bars, the finish week as the sum with its band, Neste enabled', () => {
    const root = tidsplan();
    fillAll(root);
    expect(bars(root)).toEqual([...ORDER]);
    const svg = q(root, '[data-region="gantt"] svg');
    expect(svg.querySelectorAll('.g-critical-label')).toHaveLength(6);
    expect(svg.getAttribute('aria-label')).toBe(GANTT.name(58));
    expect(svg.textContent).toContain(GANTT.target(67));
    const d = derive(current());
    expect(d.schedule.estimatedWeek).toBe(58);
    expect(cellText(root, 'week')).toBe(`uke 58 ${BAND_NAME[d.schedule.weekBand!]}`);
    expect(next(root).hasAttribute('aria-disabled')).toBe(false);
    expect(reason(root)).toBe('');
  });

  it('a long estimate past the target moves the band', () => {
    const root = tidsplan();
    fillAll(root);
    commit(root, 'frame', '40');
    expect(cellText(root, 'week')).toBe(`uke 90 ${BAND_NAME.clearly}`);
  });

  it.each(['0', '-3', '2,5', 'abc', '1000', '0000'])(
    '"%s" changes nothing and the field shows the last value',
    typed => {
      const root = tidsplan();
      commit(root, 'frame', '8');
      const before = current();
      commit(root, 'frame', typed);
      expect(current()).toBe(before);
      expect(current().draft.estimates.frame).toBe(8);
      expect(field(root, 'frame').value).toBe('8');
    },
  );

  it('an invalid first entry leaves the field empty', () => {
    const root = tidsplan();
    commit(root, 'frame', 'abc');
    expect(current().draft.estimates.frame).toBeNull();
    expect(field(root, 'frame').value).toBe('');
  });

  it('clearing a field removes its estimate, the finish week and later bars', () => {
    const root = tidsplan();
    fillAll(root);
    commit(root, 'ground', '');
    expect(current().draft.estimates.ground).toBeNull();
    expect(bars(root)).toEqual(['permit']);
    expect(cellText(root, 'week')).toBe('–');
    expect(reason(root)).toBe('Fyll inn varighet for 1 hoveddel til.');
  });

  it('one missing: Neste does nothing on click', () => {
    const root = tidsplan();
    for (const [i, part] of ORDER.slice(0, 5).entries()) commit(root, part, String(WEEKS[i]));
    expect(reason(root)).toBe('Fyll inn varighet for 1 hoveddel til.');
    const before = current().log.length;
    next(root).click();
    expect(current().log).toHaveLength(before);
    expect(stepButton(root, 'tidsplan').getAttribute('aria-current')).toBe('step');
  });

  it('Neste logs leaving Tidsplan, opens Risiko og reserve; reopening shows the values', () => {
    const root = tidsplan();
    fillAll(root);
    next(root).click();
    expect(stepLefts('tidsplan')).toHaveLength(1);
    expect(stepButton(root, 'risiko').getAttribute('aria-current')).toBe('step');
    expect(q(root, '[data-region="form"] .step-title').textContent).toBe(STEPS.risiko);
    expect(q(root, '[data-region="gantt"]').hidden).toBe(true);
    expect(q(root, '[data-region="consequence"] caption').textContent).toBe(RISK.tableCaption);
    stepButton(root, 'tidsplan').click();
    expect(ORDER.map(part => field(root, part).value)).toEqual(WEEKS.map(String));
    expect(bars(root)).toEqual([...ORDER]);
  });

  it('rail skip: a done Risiko og reserve stays shut while a part is missing', () => {
    const root = tidsplan();
    fillAll(root);
    next(root).click();
    stepButton(root, 'tidsplan').click();
    commit(root, 'handover', '');
    const before = current().log.length;
    stepButton(root, 'risiko').click();
    expect(current().log).toHaveLength(before);
    expect(stepButton(root, 'tidsplan').getAttribute('aria-current')).toBe('step');
  });

  it('an opened "Vis som tabell" stays open after a commit', () => {
    const root = tidsplan();
    const details = q<HTMLDetailsElement>(root, '[data-region="gantt"] details');
    details.open = true;
    commit(root, 'permit', '12');
    expect(q(root, '[data-region="gantt"] details')).toBe(details);
    expect(details.open).toBe(true);
  });

  it('the Tidsplan table is a polite live region and updates only changed rows', () => {
    const root = tidsplan();
    const live = q(root, '[data-region="consequence-live"]');
    expect(live.getAttribute('aria-live')).toBe('polite');
    const target = q(root, 'tr[data-row="target"] td');
    fillAll(root);
    expect(q(root, 'tr[data-row="target"] td')).toBe(target);
    expect(q(root, '[data-region="consequence-live"]')).toBe(live);
  });
});

// Story 3.4: "Bruk forslaget" on Tidsplan (I/O matrix rows).

describe('Bruk forslaget', () => {
  const ORDER = ['permit', 'ground', 'frame', 'envelope', 'interior', 'handover'] as const;

  /** Tidsplan open on a 7-floor steel concept. */
  function tidsplan(): HTMLElement {
    const root = started();
    skipButton(root).click();
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = '7';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const steel = q<HTMLInputElement>(root, 'input[name="system"][value="steel"]');
    steel.checked = true;
    steel.dispatchEvent(new Event('change', { bubbles: true }));
    q(root, '[data-action="conceptNext"]').click();
    return root;
  }

  const field = (root: HTMLElement, part: string) => q<HTMLInputElement>(root, `#duration-${part}`);
  const useOne = (root: HTMLElement, part: string) =>
    q<HTMLButtonElement>(root, `[data-action="useSuggestion"][data-part="${part}"]`);
  const note = (root: HTMLElement, part: string) => q(root, `[data-region="duration-basis-${part}"]`).textContent;
  const followed = () => current().log.filter(e => e.kind === 'suggestionFollowed');
  const messageCount = (root: HTMLElement) => root.querySelectorAll('[data-region="adviser-messages"] > li').length;
  const bars = (root: HTMLElement) =>
    [...root.querySelectorAll<SVGRectElement>('[data-region="gantt"] rect.g-bar')].map(b => b.dataset.part);
  function commit(root: HTMLElement, part: string, value: string) {
    const el = field(root, part);
    el.focus();
    el.value = value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  it('has a labelled button per part and one "Bruk alle forslag" in the form', () => {
    const root = tidsplan();
    const form = q(root, '[data-region="form"]');
    const reference = referenceDurations({ floors: 7, system: 'steel' });
    for (const part of ORDER) {
      expect(useOne(root, part).textContent).toBe(USE_SUGGESTION.one);
      expect(useOne(root, part).getAttribute('aria-label')).toBe(USE_SUGGESTION.oneLabel(part, reference[part]));
      expect(form.contains(useOne(root, part))).toBe(true);
    }
    expect(useOne(root, 'all').textContent).toBe(USE_SUGGESTION.all);
    expect(q(root, '[data-region="adviser"]').querySelector('[data-action="useSuggestion"]')).toBeNull();
    expect(ORDER.map(p => note(root, p))).toEqual(['', '', '', '', '', '']);
  });

  it('one part: the frame field gets 8, the note shows, one entry is logged by the UI handler', () => {
    const root = tidsplan();
    const el = field(root, 'frame');
    useOne(root, 'frame').click();
    expect(el.value).toBe('8');
    expect(field(root, 'frame')).toBe(el);
    expect(current().draft.estimates.frame).toBe(8);
    expect(note(root, 'frame')).toBe(USE_SUGGESTION.basis(8, shortReason('frame', 'steel')));
    expect(note(root, 'permit')).toBe('');
    expect(followed()).toHaveLength(1);
    expect(followed()[0]).toMatchObject({
      at: NOW,
      parts: ['frame'],
      recommendation: { ruleId: 'R12', weeks: { frame: 8 } },
      warnings: [],
    });
    // The command comes from the button's handler, through reduce with the UI's own command.
    expect(vi.mocked(reduce).mock.calls.at(-1)![1]).toEqual({ type: 'useSuggestion', at: NOW, parts: ['frame'] });
  });

  it('all: every field gets its reference, one entry, the Gantt is full and Neste is enabled', () => {
    const root = tidsplan();
    useOne(root, 'all').click();
    expect(ORDER.map(p => field(root, p).value)).toEqual(['12', '13', '8', '10', '10', '5']);
    expect(followed()).toHaveLength(1);
    expect(followed()[0]).toMatchObject({ parts: [...ORDER] });
    expect(bars(root)).toEqual([...ORDER]);
    expect(q(root, '[data-action="scheduleNext"]').getAttribute('aria-disabled')).toBeNull();
    expect(q(root, '[data-region="schedule-reason"]').textContent).toBe('');
    expect(q(root, '[data-region="consequence"] tr[data-row="week"] td').textContent).not.toBe('–');
    for (const part of ORDER) expect(note(root, part)).not.toBe('');
  });

  it('overwrite: a typed 3 with its R9 warning becomes 8, the warning closes and the count drops', () => {
    const root = tidsplan();
    commit(root, 'frame', '3');
    const count = warn(current()).length;
    expect(warn(current()).some(r => r.ruleId === 'R9' && r.subject === 'frame')).toBe(true);
    expect(q(root, '[data-region="warnings"]').textContent).toBe(warningCount(count));
    useOne(root, 'frame').click();
    expect(field(root, 'frame').value).toBe('8');
    expect(warn(current()).some(r => r.ruleId === 'R9' && r.subject === 'frame')).toBe(false);
    expect(warn(current()).length).toBe(count - 1);
    expect(q(root, '[data-region="warnings"]').textContent).toBe(warningCount(count - 1));
    expect(q(root, '[data-region="schedule-alert"]').textContent).not.toContain(PART_NAME.frame);
  });

  it('edit after: typing 9 commits as usual and the note goes', () => {
    const root = tidsplan();
    useOne(root, 'frame').click();
    commit(root, 'frame', '9');
    expect(current().draft.estimates.frame).toBe(9);
    expect(field(root, 'frame').value).toBe('9');
    expect(note(root, 'frame')).toBe('');
  });

  it('a concept change after the suggestion changes the reference, so the note goes', () => {
    const root = tidsplan();
    useOne(root, 'frame').click();
    expect(note(root, 'frame')).toBe(USE_SUGGESTION.basis(8, shortReason('frame', 'steel')));
    stepButton(root, 'konsept').click();
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = '5';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    q(root, '[data-action="conceptNext"]').click();
    expect(current().draft.estimates.frame).toBe(8);
    expect(referenceDurations(current().draft.concept).frame).not.toBe(8);
    expect(note(root, 'frame')).toBe('');
  });

  it('focus: pressed from the keyboard, focus stays on the button and no message is posted', () => {
    const root = tidsplan();
    const button = useOne(root, 'frame');
    button.focus();
    const messages = messageCount(root);
    button.click();
    expect(document.activeElement).toBe(button);
    expect(useOne(root, 'frame')).toBe(button);
    expect(messageCount(root)).toBe(messages);
  });
});

// Story 2.7: milestones on Tidsplan (I/O matrix rows).

describe('Tidsplan milestones', () => {
  const ORDER = ['permit', 'ground', 'frame', 'envelope', 'interior', 'handover'] as const;
  const WEEKS = [12, 13, 8, 10, 10, 5];

  function tidsplan(): HTMLElement {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    return root;
  }

  function commitTo(el: HTMLInputElement | HTMLSelectElement, value: string) {
    el.focus();
    el.value = value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const duration = (root: HTMLElement, part: string) => q<HTMLInputElement>(root, `#duration-${part}`);
  const week = (root: HTMLElement, part: string) => q<HTMLInputElement>(root, `#milestone-week-${part}`);
  const nameSelect = (root: HTMLElement, part: string) => q<HTMLSelectElement>(root, `#milestone-name-${part}`);
  const rows = (root: HTMLElement) =>
    [...root.querySelectorAll<HTMLElement>('[data-region="milestone-list"] .milestone-row')].map(
      r => r.dataset.milestone,
    );
  const stateText = (root: HTMLElement, part: string) => q(root, `#milestone-state-${part}`).textContent;
  const note = (root: HTMLElement, part: string) => q(root, `[data-region="milestone-note-${part}"]`).textContent;
  const add = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="addMilestone"]');
  const remove = (root: HTMLElement, part: string) =>
    q<HTMLButtonElement>(root, `[data-action="removeMilestone"][data-part="${part}"]`);
  const diamonds = (root: HTMLElement) =>
    [...root.querySelectorAll<SVGElement>('[data-region="gantt"] .g-milestone')].map(d => d.dataset.part);

  function fillAll(root: HTMLElement) {
    for (const [i, part] of ORDER.entries()) commitTo(duration(root, part), String(WEEKS[i]));
  }

  it('starts with Råbygg ferdig and Tett bygg, following the plan', () => {
    const root = tidsplan();
    expect(rows(root)).toEqual(['frame', 'envelope']);
    expect(nameSelect(root, 'frame').selectedOptions[0].textContent).toBe(MILESTONE_NAME.frame);
    expect(stateText(root, 'frame')).toBe(MILESTONES.follows);
  });

  it('incomplete: no week and no diamond while an earlier part is empty', () => {
    const root = tidsplan();
    commitTo(duration(root, 'permit'), '12');
    expect(week(root, 'frame').value).toBe('');
    expect(diamonds(root)).toEqual([]);
  });

  it('complete: weeks 33 and 43 and diamonds on both rows', () => {
    const root = tidsplan();
    fillAll(root);
    expect(week(root, 'frame').value).toBe('33');
    expect(week(root, 'envelope').value).toBe('43');
    expect(diamonds(root)).toEqual(['frame', 'envelope']);
    expect(q(root, '[data-region="gantt-milestones"]').textContent).toContain('33');
  });

  it('follows: an unedited week moves with the estimates', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(duration(root, 'frame'), '10');
    expect(week(root, 'frame').value).toBe('35');
    expect(week(root, 'envelope').value).toBe('45');
  });

  it('edited: a typed week stays, is marked, and gets the neutral note when early', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'frame'), '30');
    commitTo(duration(root, 'frame'), '12');
    expect(week(root, 'frame').value).toBe('30');
    expect(stateText(root, 'frame')).toBe(MILESTONES.edited);
    expect(note(root, 'frame')).toBe(MILESTONES.beforeFinish(37));
    expect(week(root, 'envelope').value).toBe('47');
    expect(root.querySelector('.infobar')).toBeNull();
    expect(q(root, '[data-action="scheduleNext"]').hasAttribute('aria-disabled')).toBe(false);
  });

  it('no note for an edited week on or after the planned finish', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'frame'), '40');
    expect(note(root, 'frame')).toBe('');
    commitTo(week(root, 'frame'), '33');
    expect(stateText(root, 'frame')).toBe(MILESTONES.edited);
    expect(note(root, 'frame')).toBe('');
  });

  it('reset: clearing an edited week follows the plan again', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'frame'), '30');
    commitTo(week(root, 'frame'), '');
    expect(week(root, 'frame').value).toBe('33');
    expect(stateText(root, 'frame')).toBe(MILESTONES.follows);
    expect(current().draft.milestones[0]).toEqual({ part: 'frame', week: null });
  });

  it('confirming the shown week of an unedited milestone keeps it following', () => {
    const root = tidsplan();
    fillAll(root);
    const el = week(root, 'frame');
    el.focus();
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(current().draft.milestones[0].week).toBeNull();
  });

  it('Enter commits a typed week', () => {
    const root = tidsplan();
    fillAll(root);
    const el = week(root, 'frame');
    el.focus();
    el.value = '30';
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(current().draft.milestones[0]).toEqual({ part: 'frame', week: 30 });
    expect(stateText(root, 'frame')).toBe(MILESTONES.edited);
  });

  it('a week with spaces or a leading zero is read as whole weeks', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'frame'), ' 030 ');
    expect(week(root, 'frame').value).toBe('30');
  });

  it('the note is part of the week field description', () => {
    const root = tidsplan();
    expect(week(root, 'frame').getAttribute('aria-describedby')).toBe('milestone-state-frame milestone-note-frame');
  });

  it('add: a third row on the first free part, focus on its name; add blocked at 3 with a reason', () => {
    const root = tidsplan();
    add(root).click();
    expect(rows(root)).toEqual(['permit', 'frame', 'envelope']);
    expect(document.activeElement).toBe(nameSelect(root, 'permit'));
    expect(add(root).getAttribute('aria-disabled')).toBe('true');
    expect(q(root, '[data-region="milestone-limit"]').textContent).toBe(MILESTONES.maxReason);
    add(root).click();
    expect(rows(root)).toHaveLength(3);
  });

  it('remove: down to two, focus on add; remove blocked at 2 with a reason', () => {
    const root = tidsplan();
    expect(remove(root, 'frame').getAttribute('aria-disabled')).toBe('true');
    expect(q(root, '[data-region="milestone-limit"]').textContent).toBe(MILESTONES.minReason);
    remove(root, 'frame').click();
    expect(rows(root)).toEqual(['frame', 'envelope']);
    add(root).click();
    remove(root, 'frame').click();
    expect(rows(root)).toEqual(['permit', 'envelope']);
    expect(document.activeElement).toBe(add(root));
    expect(remove(root, 'permit').getAttribute('aria-disabled')).toBe('true');
  });

  it('part change: only free parts and its own are offered; a new part follows the plan', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'frame'), '30');
    const offered = [...nameSelect(root, 'frame').options].map(o => o.value);
    expect(offered).toEqual(['permit', 'ground', 'frame', 'interior', 'handover']);
    commitTo(nameSelect(root, 'frame'), 'interior');
    expect(rows(root)).toEqual(['envelope', 'interior']);
    expect(document.activeElement).toBe(nameSelect(root, 'interior'));
    expect(week(root, 'interior').value).toBe('53');
    expect(stateText(root, 'interior')).toBe(MILESTONES.follows);
  });

  it.each(['0', 'abc', '1000', '2,5'])('invalid week "%s": no command, the field shows its last value', typed => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'frame'), '30');
    const before = current();
    commitTo(week(root, 'frame'), typed);
    expect(current()).toBe(before);
    expect(week(root, 'frame').value).toBe('30');
  });

  it('a week change keeps focus and the field node', () => {
    const root = tidsplan();
    fillAll(root);
    const el = week(root, 'envelope');
    commitTo(el, '50');
    expect(week(root, 'envelope')).toBe(el);
    expect(document.activeElement).toBe(el);
  });

  it('leave: the step-leave entry carries the milestones', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'envelope'), '50');
    q(root, '[data-action="scheduleNext"]').click();
    const entry = current().log.at(-1);
    expect(entry?.kind === 'stepLeft' && entry.choice.milestones).toEqual([
      { part: 'frame', week: null },
      { part: 'envelope', week: 50 },
    ]);
  });
});

// Story 2.8: the Risiko og reserve step (I/O matrix rows).

describe('Risiko og reserve step', () => {
  const WEEKS = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };

  function fire(el: HTMLInputElement, value?: string) {
    el.focus();
    if (value !== undefined) el.value = value;
    else el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** Starts, picks the system (default cast), fills Tidsplan and opens Risiko og reserve. */
  function risiko(system?: string, floors?: number): HTMLElement {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    if (system) fire(q<HTMLInputElement>(root, `input[data-input="system"][value="${system}"]`));
    if (floors) {
      const slider = q<HTMLInputElement>(root, '#floors-slider');
      slider.value = String(floors);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }
    q(root, '[data-action="conceptNext"]').click();
    for (const [part, w] of Object.entries(WEEKS)) fire(q<HTMLInputElement>(root, `#duration-${part}`), String(w));
    q(root, '[data-action="scheduleNext"]').click();
    return root;
  }

  const risks = (root: HTMLElement) =>
    [...root.querySelectorAll<HTMLElement>('fieldset.risk')].map(f => f.dataset.risk);
  const options = (root: HTMLElement, risk: string) =>
    [...root.querySelectorAll<HTMLInputElement>(`input[data-risk="${risk}"]`)].map(i => i.value);
  const radio = (root: HTMLElement, risk: string, response: string) =>
    q<HTMLInputElement>(root, `input[data-risk="${risk}"][value="${response}"]`);
  const weeks = (root: HTMLElement) => q<HTMLInputElement>(root, '#reserve-weeks');
  const cost = (root: HTMLElement) => q<HTMLInputElement>(root, '#reserve-cost');
  const next = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="riskNext"]');
  const reason = (root: HTMLElement) => q(root, '[data-region="risk-reason"]').textContent;
  const cell = (root: HTMLElement, id: string) =>
    q(root, `[data-region="consequence"] tr[data-row="${id}"] td`).textContent;
  const exposureNow = () => {
    const e = derive(current()).exposure;
    return exposureText(e.expectedTotal, e.expectedDelayTenths);
  };

  function complete(root: HTMLElement) {
    for (const id of risks(root)) fire(radio(root, id as string, 'accept'));
    fire(weeks(root), '2');
    fire(cost(root), '4,5');
  }

  it('opens with the four risks of 5 floors cast, every option, none chosen, and Neste blocked', () => {
    const root = risiko();
    expect(risks(root)).toEqual(['E4', 'E5', 'E2', 'E9']);
    expect(q(root, 'fieldset[data-risk="E2"] legend').textContent).toContain(RISK_NAME.E2);
    expect(q(root, 'fieldset[data-risk="E2"] .risk-facts').textContent).toContain('25 % sjanse');
    for (const id of ['E4', 'E5', 'E2', 'E9'])
      expect(options(root, id)).toEqual(['accept', 'reduce', 'transfer', 'avoid']);
    expect(root.querySelectorAll('input[data-input="response"]:checked')).toHaveLength(0);
    expect(next(root).getAttribute('aria-disabled')).toBe('true');
    expect(reason(root)).toBe('Velg tiltak for 4 risikoer og fyll inn reserve.');
    expect(root.querySelector('.infobar')).toBeNull();
    expect(figure(root, 'risk')).toBe(exposureNow());
    expect(q(root, '[data-region="view3d"]').hidden).toBe(false);
  });

  it('every offered option of every risk shows the texts of its responseOutcomes', () => {
    const root = risiko();
    for (const cr of knownRisks(current().draft.concept)) {
      const shown = [...root.querySelectorAll<HTMLElement>(`fieldset[data-risk="${cr.risk.id}"] .risk-option`)].map(
        l => [
          l.querySelector('.option-name')?.textContent,
          l.querySelector('.option-now')?.textContent,
          l.querySelector('.option-effect')?.textContent,
        ],
      );
      const expected = responseOutcomes(cr)
        .filter(o => o.offered)
        .map(o => {
          const t = optionText(o);
          return [t.name, t.now, t.effect];
        });
      expect(shown).toEqual(expected);
    }
  });

  it('avoid says the risk is removed; reduce on E2 halves the delay to 0 weeks', () => {
    const root = risiko();
    const label = radio(root, 'E2', 'avoid').closest('label') as HTMLElement;
    expect(label.querySelector('.option-name')?.textContent).toBe(RESPONSE_NAME.avoid);
    expect(label.querySelector('.option-effect')?.textContent).toBe('risikoen fjernes');
    const reduce = radio(root, 'E2', 'reduce').closest('label') as HTMLElement;
    expect(reduce.querySelector('.option-effect')?.textContent).toMatch(/^hvis den inntreffer: 0 uker, /);
    fire(radio(root, 'E2', 'reduce'));
    expect(current().draft.choices.E2).toBe('reduce');
  });

  it('steel, 7 floors: the strike risk has no transfer option; wind is 35 %', () => {
    const root = risiko('steel', 7);
    expect(q(root, 'fieldset[data-risk="E2"] .risk-facts').textContent).toContain('35 % sjanse');
    expect(risks(root)).toEqual(['E4', 'E5', 'E2', 'E3']);
    expect(options(root, 'E3')).toEqual(['accept', 'reduce', 'avoid']);
  });

  it('choosing a response updates exposure in the table and the top bar, and the count', () => {
    const root = risiko();
    const before = figure(root, 'risk');
    fire(radio(root, 'E4', 'avoid'));
    expect(current().draft.choices.E4).toBe('avoid');
    expect(figure(root, 'risk')).toBe(exposureNow());
    expect(figure(root, 'risk')).not.toBe(before);
    const e = derive(current()).exposure;
    expect(cell(root, 'exposureCost')).toBe(formatNokAsMnokFine(e.expectedTotal));
    expect(reason(root)).toBe('Velg tiltak for 3 risikoer og fyll inn reserve.');
  });

  it('reserve: 2 weeks and "4,5" MNOK commit; the field shows "4,5"; focus stays', () => {
    const root = risiko();
    fire(weeks(root), '2');
    const el = cost(root);
    fire(el, '4,5');
    expect(current().draft.reserve).toEqual({ weeks: 2, cost: 4_500_000 });
    expect(cost(root).value).toBe('4,5');
    expect(document.activeElement).toBe(el);
  });

  it('Enter commits a reserve field', () => {
    const root = risiko();
    const el = weeks(root);
    el.focus();
    el.value = '3';
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(current().draft.reserve.weeks).toBe(3);
  });

  it('zero reserve is accepted and counts as filled', () => {
    const root = risiko();
    for (const id of risks(root)) fire(radio(root, id as string, 'accept'));
    fire(weeks(root), '0');
    fire(cost(root), '0');
    expect(current().draft.reserve).toEqual({ weeks: 0, cost: 0 });
    expect(next(root).hasAttribute('aria-disabled')).toBe(false);
  });

  it.each([
    ['weeks', '-1'],
    ['weeks', '2,5'],
    ['cost', 'abc'],
    ['cost', '1,2345'],
  ])('invalid %s "%s": no command, the field shows its last value', (field, typed) => {
    const root = risiko();
    fire(weeks(root), '2');
    fire(cost(root), '4,5');
    const before = current();
    const el = field === 'weeks' ? weeks(root) : cost(root);
    fire(el, typed);
    expect(current()).toBe(before);
    expect(el.value).toBe(field === 'weeks' ? '2' : '4,5');
  });

  it('complete: plan cost and week with reserve and bands; Neste enabled; the top bar has the plan', () => {
    const root = risiko();
    complete(root);
    const { plan, bands } = derive(current());
    expect(plan).not.toBeNull();
    expect(cell(root, 'planCost')).toBe(`${formatNokAsMnok(plan!.cost)} ${BAND_NAME[bands!.cost]}`);
    expect(cell(root, 'planWeek')).toBe(`uke ${plan!.week} ${BAND_NAME[bands!.week]}`);
    expect(next(root).hasAttribute('aria-disabled')).toBe(false);
    expect(reason(root)).toBe('');
    expect(figure(root, 'finish')).toContain(`uke ${plan!.week}`);
  });

  it('a concept change drops the old system risk and asks for the new one', () => {
    const root = risiko();
    complete(root);
    stepButton(root, 'konsept').click();
    fire(q<HTMLInputElement>(root, 'input[data-input="system"][value="clt"]'));
    stepButton(root, 'risiko').click();
    expect(risks(root)).toEqual(['E4', 'E5', 'E2', 'E10']);
    expect(root.querySelectorAll('input[data-risk="E10"]:checked')).toHaveLength(0);
    expect(reason(root)).toBe('Velg tiltak for 1 risiko til.');
  });

  it('Neste logs leaving the step, opens Legg frem, and reopening keeps the choices', () => {
    const root = risiko();
    complete(root);
    next(root).click();
    expect(stepLefts('risiko')).toHaveLength(1);
    expect(stepButton(root, 'leggFrem').getAttribute('aria-current')).toBe('step');
    expect(q(root, '[data-region="form"] .step-title').textContent).toBe(STEPS.leggFrem);
    stepButton(root, 'risiko').click();
    expect(radio(root, 'E4', 'accept').checked).toBe(true);
    expect([weeks(root).value, cost(root).value]).toEqual(['2', '4,5']);
  });

  it('an invalid first entry leaves a reserve field empty; a space inside is refused', () => {
    const root = risiko();
    fire(cost(root), 'abc');
    expect(current().draft.reserve.cost).toBeNull();
    expect(cost(root).value).toBe('');
    fire(cost(root), '1 5');
    expect(current().draft.reserve.cost).toBeNull();
    fire(cost(root), ',5');
    expect(current().draft.reserve.cost).toBe(500_000);
    expect(cost(root).value).toBe('0,5');
  });

  it('the reserve fields have the right keypad and the unit as description', () => {
    const root = risiko();
    expect(weeks(root).getAttribute('inputmode')).toBe('numeric');
    expect(cost(root).getAttribute('inputmode')).toBe('decimal');
    expect(q(root, `#${cost(root).getAttribute('aria-describedby')}`).textContent).toBe(RISK.mnokUnit);
  });

  it('the top bar keeps the exposure after leaving the step, also back on Konsept', () => {
    const root = risiko();
    complete(root);
    next(root).click();
    expect(figure(root, 'risk')).toBe(exposureNow());
    stepButton(root, 'konsept').click();
    expect(figure(root, 'risk')).toBe(exposureNow());
  });

  it('Neste does nothing while something is missing', () => {
    const root = risiko();
    const before = current().log.length;
    next(root).click();
    expect(current().log).toHaveLength(before);
  });

  it('rail skip: a done Legg frem stays shut while a reserve field is empty', () => {
    const root = risiko();
    complete(root);
    next(root).click();
    stepButton(root, 'risiko').click();
    fire(weeks(root), '');
    const before = current().log.length;
    stepButton(root, 'leggFrem').click();
    expect(current().log).toHaveLength(before);
    expect(stepButton(root, 'risiko').getAttribute('aria-current')).toBe('step');
  });

  it('the top bar shows no exposure before Risiko og reserve opens', () => {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    expect(figure(root, 'risk')).toBe(EMPTY_VALUE);
  });
});

// Story 2.9: Legg frem and plan approval (I/O matrix rows).
describe('Legg frem step', () => {
  const WEEKS = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };

  function fire(el: HTMLInputElement, value?: string) {
    el.focus();
    if (value !== undefined) el.value = value;
    else el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** A complete plan (5 cast, the given estimates, all accepted, reserve 2 weeks and 4,5 MNOK) on Legg frem. */
  function leggFrem(weeks: Record<string, number> = WEEKS, floors?: number): HTMLElement {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    if (floors) {
      const slider = q<HTMLInputElement>(root, '#floors-slider');
      slider.value = String(floors);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }
    q(root, '[data-action="conceptNext"]').click();
    for (const [part, w] of Object.entries(weeks)) fire(q<HTMLInputElement>(root, `#duration-${part}`), String(w));
    q(root, '[data-action="scheduleNext"]').click();
    for (const input of root.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
      fire(input);
    fire(q<HTMLInputElement>(root, '#reserve-weeks'), '2');
    fire(q<HTMLInputElement>(root, '#reserve-cost'), '4,5');
    q(root, '[data-action="riskNext"]').click();
    return root;
  }

  const approve = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="approve"]');
  const layer = (root: HTMLElement) => q(root, '[data-region="dialog"]');
  const row = (root: HTMLElement, id: string) => q(root, `.present-summary tr[data-row="${id}"] td`);
  const key = (root: HTMLElement, k: string, shiftKey = false) =>
    (document.activeElement ?? root).dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true }));
  const title = (root: HTMLElement) => q(root, '[data-region="form"] .step-title').textContent;
  const reduceCalls = () => vi.mocked(reduce).mock.calls.length;
  const STAGE_1_ACTIONS = [
    'conceptNext',
    'scheduleNext',
    'riskNext',
    'addMilestone',
    'removeMilestone',
    'useSuggestion',
  ];

  /** Uses every field and every state-changing button of the open step, as a student could. */
  function useEveryControl(root: HTMLElement) {
    const form = q(root, '[data-region="form"]');
    for (const el of form.querySelectorAll<HTMLInputElement>('input, select')) {
      if (el.type === 'radio') el.checked = true;
      else el.value = el.type === 'range' ? '6' : '3';
      for (const type of ['input', 'change']) el.dispatchEvent(new Event(type, { bubbles: true }));
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      el.dispatchEvent(new Event('blur'));
    }
    for (const action of STAGE_1_ACTIONS)
      for (const el of form.querySelectorAll<HTMLElement>(`[data-action="${action}"]`)) el.click();
  }

  /** Every field of the open step is disabled and every locked button says why. */
  function expectReadOnly(root: HTMLElement) {
    const form = q(root, '[data-region="form"]');
    const fields = [...form.querySelectorAll<HTMLInputElement>('input, select')];
    expect(fields.length).toBeGreaterThan(0);
    expect(fields.filter(f => !f.disabled)).toEqual([]);
    const locked = [...form.querySelectorAll<HTMLElement>(STAGE_1_ACTIONS.map(a => `[data-action="${a}"]`).join(','))];
    expect(locked.length).toBeGreaterThan(0);
    for (const el of locked) {
      expect(el.getAttribute('aria-disabled')).toBe('true');
      expect(q(root, `#${el.getAttribute('aria-describedby')}`).textContent).toBe(PRESENT.locked);
    }
  }

  it('opens with the whole plan against the targets, the Gantt and the 3D card', () => {
    const root = leggFrem();
    const d = derive(current());
    expect(q(root, '[data-region="form"] .step-title').textContent).toBe(STEPS.leggFrem);
    expect(q(root, '.present .meeting-speaker').textContent).toBe(PRESENT.setting);
    expect(row(root, 'concept').textContent).toBe('5 etasjer · Plasstøpt betong');
    expect(row(root, 'cost').textContent).toContain(
      `${formatNokAsMnok(d.plan!.cost)} / ${formatNokAsMnok(d.targets.cost)}`,
    );
    expect(row(root, 'week').textContent).toContain(`uke ${d.plan!.week} / uke ${d.targets.week}`);
    expect(row(root, 'cost').querySelector('[data-band]')?.getAttribute('data-band')).toBe(d.bands!.cost);
    expect(row(root, 'week').querySelector('[data-band]')?.textContent).toBe(BAND_NAME[d.bands!.week]);
    expect(row(root, 'exposure').textContent).toBe(
      exposureText(d.exposure.expectedTotal, d.exposure.expectedDelayTenths),
    );
    expect(row(root, 'reserve').textContent).toBe(PRESENT.reserveValue(2, 4_500_000));
    expect(row(root, 'milestones').textContent).toContain(`${MILESTONE_NAME.frame}, uke 33`);
    expect(row(root, 'milestones').textContent).toContain(`${MILESTONE_NAME.envelope}, uke 43`);
    expect(root.querySelector('.present-gantt svg')).not.toBeNull();
    expect(q(root, '[data-region="view3d"]').hidden).toBe(false);
    expect(approve(root).getAttribute('aria-disabled')).toBeNull();
    expect(layer(root).hidden).toBe(true);
  });

  it('a missed target shows its band and approval stays allowed', () => {
    const root = leggFrem({ ...WEEKS, interior: 30 });
    const d = derive(current());
    expect(d.plan!.week).toBeGreaterThan(d.targets.week);
    expect(d.bands!.week).not.toBe('on');
    expect(row(root, 'week').querySelector('[data-band]')?.textContent).toBe(BAND_NAME[d.bands!.week]);
    expect(approve(root).getAttribute('aria-disabled')).toBeNull();
    approve(root).click();
    expect(layer(root).hidden).toBe(false);
    expect(q(root, '.dialog-warnings').textContent).toContain('Ferdigstillelsen er etter målet');
  });

  it('Godkjenn planen opens the dialog with focus on Gå tilbake and the open warnings listed', () => {
    const root = leggFrem();
    approve(root).click();
    const dialog = q(root, '[role="dialog"]');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(q(root, `#${dialog.getAttribute('aria-labelledby')}`).textContent).toBe(APPROVAL.title);
    expect(dialog.textContent).toContain(APPROVAL.lock);
    const state = current();
    const listed = [...root.querySelectorAll('.dialog-warnings li')].map(li => li.textContent);
    expect(listed).toEqual(warn(state).map(warningText));
    expect(document.activeElement?.textContent).toBe(APPROVAL.back);
    expect(q(root, '.app-frame').hasAttribute('inert')).toBe(true);
  });

  it('Tab stays in the dialog; Gå tilbake and Esc close it with focus back and nothing logged', () => {
    const root = leggFrem();
    const logged = current().log.length;
    approve(root).click();
    // The dialog's stops: the MNOK term in the warning, then the two buttons.
    key(root, 'Tab');
    expect((document.activeElement as HTMLElement).dataset.term).toBe('mnok');
    expect(q(root, '#term-popover').hidden).toBe(false);
    key(root, 'Escape');
    expect(q(root, '#term-popover').hidden).toBe(true);
    expect(layer(root).hidden).toBe(false);
    key(root, 'Tab');
    expect(document.activeElement?.textContent).toBe(APPROVAL.confirm);
    key(root, 'Tab');
    expect(document.activeElement?.textContent).toBe(APPROVAL.back);
    key(root, 'Tab', true);
    expect(document.activeElement?.textContent).toBe(APPROVAL.confirm);
    q(root, '[data-action="cancelApprove"]').click();
    expect(layer(root).hidden).toBe(true);
    expect(document.activeElement).toBe(approve(root));
    expect(q(root, '.app-frame').hasAttribute('inert')).toBe(false);
    approve(root).click();
    key(root, 'Escape');
    expect(layer(root).hidden).toBe(true);
    expect(document.activeElement).toBe(approve(root));
    expect(current().approved).toBeNull();
    expect(current().log).toHaveLength(logged);
  });

  it('Esc closes the dialog even when focus has left it', () => {
    const root = leggFrem();
    approve(root).click();
    (document.activeElement as HTMLElement).blur();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(layer(root).hidden).toBe(true);
    expect(document.activeElement).toBe(approve(root));
  });

  it('nothing behind the open dialog acts: a rail click is ignored', () => {
    const root = leggFrem();
    approve(root).click();
    stepButton(root, 'konsept').click();
    expect(title(root)).toBe(STEPS.leggFrem);
    expect(layer(root).hidden).toBe(false);
  });

  it('confirming approves the plan, logs it and says so on Legg frem', () => {
    const root = leggFrem({ ...WEEKS, interior: 30 });
    approve(root).click();
    const open = warn(current()).map(warningKey);
    expect(open).toContain('FR-13:week');
    q(root, '[data-action="confirmApprove"]').click();
    const state = current();
    expect(state.approved).not.toBeNull();
    const entry = state.log.at(-1);
    expect(entry?.kind === 'planApproved' && entry.openWarnings).toEqual(open);
    expect(layer(root).hidden).toBe(true);
    expect(root.querySelector('[data-action="approve"]')).toBeNull();
    expect(q(root, '.present-approved-title').textContent).toBe(PRESENT.approved);
    expect(document.activeElement).toBe(q(root, '.present-approved-title'));
    expect(leavePrevented()).toBe(true);
  });

  it('after approval every stage 1 step opens read-only from the rail, and no control changes anything', () => {
    const root = leggFrem();
    approve(root).click();
    q(root, '[data-action="confirmApprove"]').click();
    const approved = current();
    for (const step of ['konsept', 'tidsplan', 'risiko'] as const) {
      stepButton(root, step).click();
      expect(title(root)).toBe(STEPS[step]);
      expectReadOnly(root);
      const calls = reduceCalls();
      useEveryControl(root);
      expect(reduceCalls()).toBe(calls);
      expect(stepButton(root, step).getAttribute('aria-current')).toBe('step');
    }
    stepButton(root, 'oppdrag').click();
    skipButton(root).click();
    expect(title(root)).toBe(STEPS.konsept);
    expectReadOnly(root);
    stepButton(root, 'leggFrem').click();
    expect(title(root)).toBe(STEPS.leggFrem);
    expect(q(root, '.present-approved-title').textContent).toBe(PRESENT.approved);
    expect(root.querySelector('[data-action="approve"]')).toBeNull();
    expect(current()).toBe(approved);
  });

  it('a plan within every target: the dialog says there are no open warnings', () => {
    const root = leggFrem({ ...WEEKS, frame: 12 }, 7);
    expect(warn(current())).toEqual([]);
    expect(row(root, 'cost').querySelector('[data-band]')?.getAttribute('data-band')).toBe('on');
    approve(root).click();
    expect(q(root, '.dialog-none').textContent).toBe(APPROVAL.noWarnings);
    expect(root.querySelector('.dialog-warnings')).toBeNull();
  });

  it('before approval the rail opens earlier steps with values kept and editable', () => {
    const root = leggFrem();
    stepButton(root, 'konsept').click();
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    expect(slider.value).toBe('5');
    expect(q<HTMLInputElement>(root, 'input[data-input="system"][value="cast"]').checked).toBe(true);
    expect([...root.querySelectorAll<HTMLInputElement>('[data-region="form"] input')].some(f => f.disabled)).toBe(
      false,
    );
    expect(root.querySelector('.locked-note')).toBeNull();
    stepButton(root, 'risiko').click();
    expect(q<HTMLInputElement>(root, '#reserve-weeks').disabled).toBe(false);
  });

  // The rail and Konsept keep a breaching concept out of Legg frem, so the surface is checked directly.
  it('a zoning breach blocks approval with the Konsept reason', () => {
    const root = leggFrem();
    const breached = reduce(current(), { type: 'setFloors', at: NOW, floors: 8 });
    expect(derive(breached).breaches.length).toBeGreaterThan(0);
    const reason = approvalBlockedReason(breached);
    expect(reason).toBe('Velg 7 etasjer eller færre for å gå videre.');
    const box = document.createElement('div');
    box.innerHTML = presentHtml(breached);
    const button = q(box, '[data-action="approve"]');
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(q(box, `#${button.getAttribute('aria-describedby')}`).textContent).toBe(reason);
    expect(layer(root).hidden).toBe(true);
  });
});

// Story 2.10: term explanations on every card (I/O matrix rows and the scan).
describe('term explanations', () => {
  const WEEKS = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };
  const CARDS = ['key-figures', 'form', 'consequence', 'gantt', 'dialog'];

  function fire(el: HTMLInputElement, value?: string) {
    el.focus();
    if (value !== undefined) el.value = value;
    else el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /**
   * On every visible card: the first occurrence of each listed term (in reading order, outside
   * controls and drawings) is the one marked, it is the only mark, and it is described by its text.
   */
  function expectScan(root: HTMLElement, where: string) {
    for (const name of CARDS) {
      const card = root.querySelector<HTMLElement>(`[data-region="${name}"]`);
      if (!card || card.hidden) continue;
      const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT, {
        acceptNode: n => (n.parentElement?.closest(TERM_SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
      });
      for (const id of TERM_IDS) {
        let first: Text | null = null;
        for (let n = walker.nextNode(); n && !first; n = walker.nextNode()) {
          if (termPattern(id).test((n as Text).data)) first = n as Text;
        }
        walker.currentNode = card;
        const marks = card.querySelectorAll(`.term[data-term="${id}"]`);
        const label = `${where} / ${name} / ${id}`;
        if (!first) {
          expect(marks.length, label).toBe(0);
          continue;
        }
        expect(marks.length, label).toBe(1);
        expect(first.parentElement?.closest('.term'), label).toBe(marks[0]);
        expect(q(root, `#${marks[0].getAttribute('aria-describedby')}`).textContent, label).toBe(TERMS[id].explanation);
      }
    }
  }

  const marked = (root: HTMLElement, name: string) =>
    [...root.querySelectorAll<HTMLElement>(`[data-region="${name}"] .term`)].map(m => m.dataset.term);
  const popover = (root: HTMLElement) => q(root, '#term-popover');

  it('every card of every stage 1 step and the dialog passes the scan, also after re-renders', () => {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    expectScan(root, 'oppdrag');
    // Every meeting line, including the one with the budget in MNOK, and the top bar as it fills.
    while (nextButton(root).textContent !== MEETING.end) {
      nextButton(root).click();
      expectScan(root, `oppdrag line ${shownLines(root).length}`);
    }
    expect(marked(root, 'form')).toContain('mnok');
    expect(marked(root, 'key-figures')).toContain('mnok');
    nextButton(root).click();
    expectScan(root, 'konsept');
    fire(q<HTMLInputElement>(root, 'input[data-input="system"][value="clt"]'));
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = '6';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    expectScan(root, 'konsept clt 6');
    expect(marked(root, 'form')).toContain('clt');
    expect(marked(root, 'form')).toContain('bya');
    fire(q<HTMLInputElement>(root, 'input[data-input="system"][value="cast"]'));
    q(root, '[data-action="conceptNext"]').click();
    expectScan(root, 'tidsplan empty');
    for (const [part, w] of Object.entries(WEEKS)) fire(q<HTMLInputElement>(root, `#duration-${part}`), String(w));
    expectScan(root, 'tidsplan filled');
    expect(q(root, '[data-region="gantt"] .term[data-term="kritiskLinje"]').closest('.gantt-legend')).not.toBeNull();
    q(root, '[data-action="scheduleNext"]').click();
    expectScan(root, 'risiko');
    for (const input of root.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
      fire(input);
    fire(q<HTMLInputElement>(root, '#reserve-weeks'), '2');
    fire(q<HTMLInputElement>(root, '#reserve-cost'), '4,5');
    expectScan(root, 'risiko complete');
    expect(marked(root, 'form')).toEqual(expect.arrayContaining(['reserve', 'mnok', 'riggOgDrift']));
    q(root, '[data-action="riskNext"]').click();
    expectScan(root, 'leggFrem');
    expect(q(root, '[data-region="form"] .term[data-term="kritiskLinje"]').closest('.gantt-legend')).not.toBeNull();
    expect(q(root, '[data-region="form"] .term[data-term="reserve"]').closest('tr')?.dataset.row).toBe('reserve');
    q(root, '[data-action="approve"]').click();
    expectScan(root, 'dialog');
    expect(marked(root, 'dialog')).toContain('mnok');
    q(root, '[data-action="confirmApprove"]').click();
    expectScan(root, 'approved');
    expect(marked(root, 'key-figures')).toContain('mnok');
  });

  it('a re-render keeps the marks and does not rewrite consequence rows whose text is unchanged', () => {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    const before = [...root.querySelectorAll<HTMLElement>('[data-region="consequence"] tr[data-row]')].map(r => ({
      row: r,
      text: r.textContent,
      cell: r.querySelector('td'),
    }));
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = '4';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    expectScan(root, 'konsept 4');
    const unchanged = before.filter(b => b.row.textContent === b.text);
    const changed = before.filter(b => b.row.textContent !== b.text);
    expect(unchanged.length).toBeGreaterThan(0);
    expect(changed.length).toBeGreaterThan(0);
    for (const b of unchanged) expect(b.row.querySelector('td'), b.row.dataset.row).toBe(b.cell);
  });

  it('CLT in the system option: clicking it never changes the system; focusing the option shows it', () => {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    const mark = q(root, '[data-region="form"] .term[data-term="clt"]');
    const radio = q<HTMLInputElement>(root, 'input[data-input="system"][value="clt"]');
    expect(mark.closest('label')?.contains(radio)).toBe(true);
    expect(mark.hasAttribute('tabindex')).toBe(false);
    expect(radio.getAttribute('aria-describedby')).toContain('term-text-clt');
    const system = current().draft.concept.system;
    mark.click();
    expect(radio.checked).toBe(false);
    expect(current().draft.concept.system).toBe(system);
    radio.focus();
    expect(popover(root).hidden).toBe(false);
    expect(popover(root).textContent).toBe(TERMS.clt.explanation);
  });

  it('closing the dialog closes a box opened on one of its terms', () => {
    const root = (() => {
      setUrl('?ramme');
      const r = newRoot();
      mountApp(r, flowDeps);
      startPlaythrough(r);
      skipButton(r).click();
      q(r, '[data-action="conceptNext"]').click();
      for (const [part, w] of Object.entries(WEEKS)) fire(q<HTMLInputElement>(r, `#duration-${part}`), String(w));
      q(r, '[data-action="scheduleNext"]').click();
      for (const input of r.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
        fire(input);
      fire(q<HTMLInputElement>(r, '#reserve-weeks'), '2');
      fire(q<HTMLInputElement>(r, '#reserve-cost'), '4,5');
      q(r, '[data-action="riskNext"]').click();
      return r;
    })();
    q(root, '[data-action="approve"]').click();
    q(root, '[data-region="dialog"] .term').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(popover(root).hidden).toBe(false);
    q(root, '[data-action="cancelApprove"]').click();
    expect(popover(root).hidden).toBe(true);
  });

  it('hover and focus open the explanation; Esc closes it and keeps an open dialog open', () => {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    const mnok = q(root, '[data-region="key-figures"] .term[data-term="mnok"]');
    mnok.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(popover(root).hidden).toBe(false);
    expect(popover(root).textContent).toBe(TERMS.mnok.explanation);
    mnok.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: root }));
    expect(popover(root).hidden).toBe(true);
    mnok.focus();
    expect(popover(root).hidden).toBe(false);
    mnok.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(popover(root).hidden).toBe(true);
    expect(document.activeElement).toBe(mnok);
  });
});

// Story 3.3, part 1: the adviser window (I/O matrix rows).

describe('adviser window', () => {
  const WEEKS = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };

  function fire(el: HTMLInputElement, value?: string) {
    el.focus();
    if (value !== undefined) el.value = value;
    else el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function slide(root: HTMLElement, floors: number) {
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = String(floors);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  }

  const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-region="adviser-messages"] > li')];
  const kinds = (root: HTMLElement) => items(root).map(li => li.dataset.kind);
  const texts = (root: HTMLElement, kind: string) =>
    items(root)
      .filter(li => li.dataset.kind === kind)
      .map(li => li.querySelector('.adviser-message-text')!.textContent);
  const said = (t: AdviserText | null) => t?.text;

  /** Every message ends with its basis line and shows no rule id. */
  function expectHouseRules(root: HTMLElement) {
    for (const li of items(root)) {
      expect(li.lastElementChild?.textContent).toMatch(/^Grunnlag: .+\.$/);
      expect(li.textContent).toMatch(/Grunnlag: [^.]+\.$/);
      expect(li.textContent).not.toMatch(/\b(R\d+|FR-\d+|S\d+)\b/);
    }
  }

  /** Konsept → Tidsplan (filled) → Risiko og reserve (filled), not yet on Legg frem. */
  function toRisk(root: HTMLElement, weeks: Record<string, number> = WEEKS) {
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    for (const [part, w] of Object.entries(weeks)) fire(q<HTMLInputElement>(root, `#duration-${part}`), String(w));
    q(root, '[data-action="scheduleNext"]').click();
    for (const input of root.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
      fire(input);
    fire(q<HTMLInputElement>(root, '#reserve-weeks'), '2');
    fire(q<HTMLInputElement>(root, '#reserve-cost'), '4,5');
  }

  it('the start screen has no adviser window', () => {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    expect(root.querySelector('[data-region="adviser"]')).toBeNull();
    expect(root.querySelector('[data-region="adviser-messages"]')).toBeNull();
  });

  it('the site office: the window with its header and a polite log holding only the greeting', () => {
    const root = started();
    const zone = q(root, '[data-region="adviser"]');
    expect(zone.querySelector('.adviser-title')?.textContent).toBe(ADVISER.header);
    // No close or minimise control: the only buttons are the chips (story 3.5) and Send (story 3.6).
    expect(
      [...zone.querySelectorAll('button')].every(
        b => b.classList.contains('adviser-chip') || b.classList.contains('adviser-send'),
      ),
    ).toBe(true);
    // The live region wraps the list: role="log" on the <ol> itself would drop its list semantics (axe listitem).
    const log = q(root, '[data-region="adviser-messages"]');
    expect(log.tagName).toBe('OL');
    expect(log.parentElement!.getAttribute('role')).toBe('log');
    expect(log.parentElement!.getAttribute('aria-live')).toBe('polite');
    expect(kinds(root)).toEqual(['greeting']);
    expect(texts(root, 'greeting')).toEqual([greetingText().text]);
    // Meeting lines add nothing.
    nextButton(root).click();
    nextButton(root).click();
    expect(kinds(root)).toEqual(['greeting']);
    expectHouseRules(root);
  });

  it('entering Konsept posts one Forslag; at 7 floors both systems work, about 1 MNOK', () => {
    const root = started();
    skipButton(root).click();
    expect(kinds(root)).toEqual(['greeting', 'forslag']);
    expect(texts(root, 'forslag')).toEqual([said(forslagText('konsept', suggest(current(), 'konsept')))]);
    slide(root, 7);
    stepButton(root, 'oppdrag').click();
    stepButton(root, 'konsept').click();
    expect(kinds(root)).toEqual(['greeting', 'forslag', 'forslag']);
    const seven = texts(root, 'forslag')[1];
    expect(seven).toContain('Stål og Massivtre (CLT)');
    expect(seven).toContain('rundt 1,0');
    expect(seven).toContain('begge fungerer');
    expectHouseRules(root);
  });

  it('slider ticks 3 → 7 → 3 add no message', () => {
    const root = started();
    skipButton(root).click();
    const before = items(root);
    for (const n of [3, 4, 5, 6, 7, 6, 5, 4, 3]) slide(root, n);
    const after = items(root);
    expect(after).toHaveLength(before.length);
    for (const [i, li] of after.entries()) expect(li).toBe(before[i]);
  });

  it('8 floors: one Varsel naming 28 m, then a second only after it closed and reopened', () => {
    const root = started();
    skipButton(root).click();
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.focus();
    slide(root, 8);
    expect(document.activeElement).toBe(slider);
    expect(kinds(root)).toEqual(['greeting', 'forslag', 'varsel']);
    expect(texts(root, 'varsel')[0]).toContain('maks 28 m');
    expect(items(root)[2].dataset.severity).toBe('blocking');
    // Still open: a change that keeps it open (a new system) posts nothing.
    fire(q<HTMLInputElement>(root, 'input[data-input="system"][value="steel"]'));
    slider.focus();
    expect(texts(root, 'varsel')).toHaveLength(1);
    slide(root, 7);
    expect(texts(root, 'varsel')).toHaveLength(1);
    slide(root, 8);
    expect(texts(root, 'varsel')).toHaveLength(2);
    expect(document.activeElement).toBe(slider);
    expectHouseRules(root);
  });

  it('re-entering a step posts its Forslag again but no warning again', () => {
    const root = started();
    toRisk(root, { ...WEEKS, interior: 30 });
    expect(warn(current()).map(warningKey)).toEqual(['R9:interior', 'FR-13:cost', 'FR-13:week']);
    // The interior estimate warns on Tidsplan; the missed targets once the plan is complete.
    const opened = ['greeting', 'forslag', 'forslag', 'varsel', 'forslag', 'varsel', 'varsel'];
    expect(kinds(root)).toEqual(opened);
    const records = warn(current());
    expect(texts(root, 'varsel')).toEqual(records.map(r => said(varselText(r))));
    expect(texts(root, 'varsel')[2]).toContain(BAND_NAME[derive(current()).bands!.week]);
    for (const li of items(root).filter(li => li.dataset.kind === 'varsel'))
      expect(li.dataset.severity).toBe('non-blocking');
    stepButton(root, 'tidsplan').click();
    expect(kinds(root)).toEqual([...opened, 'forslag']);
    expect(texts(root, 'forslag')[3]).toBe(texts(root, 'forslag')[1]);
    expectHouseRules(root);
  });

  it('Legg frem posts one Vurdering with both bands and the top-bar warning count', () => {
    const root = started();
    toRisk(root, { ...WEEKS, interior: 30 });
    q(root, '[data-action="riskNext"]').click();
    const d = derive(current());
    const open = warn(current()).length;
    expect(kinds(root).filter(k => k === 'vurdering')).toHaveLength(1);
    expect(texts(root, 'vurdering')).toEqual([said(vurderingText(d.bands!.cost, d.bands!.week, open))]);
    expect(open).toBe(3);
    expect(texts(root, 'vurdering')[0]).toContain('Du har 3 åpne varsler');
    expect(q(root, '[data-region="warnings"]').textContent).toBe(warningCount(open));
    expectHouseRules(root);
  });

  it('after approval, re-entering a step from the rail posts no Forslag or Vurdering', () => {
    const root = started();
    toRisk(root);
    q(root, '[data-action="riskNext"]').click();
    q(root, '[data-action="approve"]').click();
    q(root, '[data-action="confirmApprove"]').click();
    expect(current().approved).toBeTruthy();
    const before = kinds(root);
    for (const step of ['konsept', 'tidsplan', 'risiko', 'leggFrem']) stepButton(root, step).click();
    expect(kinds(root)).toEqual(before);
  });

  it('a plan with no open warnings (the suggested plan, 7 floors steel): the Vurdering says so', () => {
    const root = started();
    skipButton(root).click();
    fire(q<HTMLInputElement>(root, 'input[data-input="system"][value="steel"]'));
    slide(root, 7);
    q(root, '[data-action="conceptNext"]').click();
    for (const r of suggest(current(), 'tidsplan'))
      fire(q<HTMLInputElement>(root, `#duration-${r.subject}`), String(r.values.weeks));
    q(root, '[data-action="scheduleNext"]').click();
    for (const r of suggest(current(), 'risiko')) {
      if (r.subject === 'reserve') {
        fire(q<HTMLInputElement>(root, '#reserve-weeks'), String(r.values.weeks));
        fire(q<HTMLInputElement>(root, '#reserve-cost'), String(Number(r.values.cost) / 1_000_000));
      } else fire(q<HTMLInputElement>(root, `input[data-risk="${r.subject}"][value="${r.values.response}"]`));
    }
    q(root, '[data-action="riskNext"]').click();
    expect(kinds(root)).not.toContain('varsel');
    expect(warn(current())).toEqual([]);
    expect(texts(root, 'vurdering')[0]).toContain('Du har ingen åpne varsler.');
  });

  it('new messages are appended: earlier nodes stay, the log scrolls to the newest, focus stays put', () => {
    const root = started();
    const greeting = items(root)[0];
    skipButton(root).click();
    const title = q(root, '[data-region="form"] .step-title');
    expect(document.activeElement).toBe(title);
    expect(items(root)[0]).toBe(greeting);
    const log = q(root, '[data-region="adviser-messages"]');
    Object.defineProperty(log, 'scrollHeight', { configurable: true, value: 900 });
    slide(root, 8);
    expect(items(root)[0]).toBe(greeting);
    expect(log.scrollTop).toBe(900);
    expect(document.activeElement).toBe(title);
    expect(log.contains(document.activeElement)).toBe(false);
  });
});

describe('warnings from warn() (story 3.3 part 2)', () => {
  const WEEKS = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };

  function fire(el: HTMLInputElement, value?: string) {
    el.focus();
    if (value !== undefined) el.value = value;
    else el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function slide(root: HTMLElement, floors: number) {
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = String(floors);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  }

  const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-region="adviser-messages"] > li')];
  const varsels = (root: HTMLElement) => items(root).filter(li => li.dataset.kind === 'varsel');
  const varselTexts = (root: HTMLElement) =>
    varsels(root).map(li => li.querySelector('.adviser-message-text')!.textContent);
  const count = (root: HTMLElement) => q(root, '[data-region="warnings"]').textContent;
  const bars = (root: HTMLElement, region: string) => [
    ...root.querySelectorAll<HTMLElement>(`[data-region="${region}"] .infobar`),
  ];
  const keys = () => warn(current()).map(warningKey);

  /** Every count shown equals warn(): the top bar, and each open record has had its Varsel. */
  function expectCountFollowsWarn(root: HTMLElement) {
    expect(count(root)).toBe(warningCount(warn(current()).length));
  }

  /** Starts, sets the concept, and opens Tidsplan. */
  function tidsplan(floors?: number, system?: string): HTMLElement {
    const root = started();
    skipButton(root).click();
    if (system) fire(q<HTMLInputElement>(root, `input[data-input="system"][value="${system}"]`));
    if (floors) slide(root, floors);
    q(root, '[data-action="conceptNext"]').click();
    return root;
  }

  function fillSchedule(root: HTMLElement, weeks: Record<string, number>) {
    for (const [part, w] of Object.entries(weeks)) fire(q<HTMLInputElement>(root, `#duration-${part}`), String(w));
  }

  /** From Tidsplan (filled) to Risiko og reserve. */
  function risiko(floors?: number, system?: string, weeks: Record<string, number> = WEEKS): HTMLElement {
    const root = tidsplan(floors, system);
    fillSchedule(root, weeks);
    q(root, '[data-action="scheduleNext"]').click();
    return root;
  }

  it('R9 opens: a yellow InfoBar, a Varsel with the estimate and the reference, the count rises, Neste stays enabled', () => {
    const root = tidsplan(7, 'steel');
    expect(bars(root, 'schedule-alert')).toHaveLength(0);
    expect(count(root)).toBe('');
    const region = q(root, '[data-region="schedule-alert"]');
    expect(region.getAttribute('aria-live')).toBe('polite');
    fillSchedule(root, { ...WEEKS, frame: 3 });
    expect(keys()).toEqual(['R9:frame']);
    const [bar] = bars(root, 'schedule-alert');
    expect(bar.classList.contains('infobar-warning')).toBe(true);
    expect(bar.textContent).toContain(`${PART_NAME.frame}: du har 3 uker, referansen er 8 uker.`);
    expect(varselTexts(root)).toEqual([varselText(warn(current())[0]).text]);
    expect(varselTexts(root)[0]).toContain('3 uker');
    expect(varselTexts(root)[0]).toContain('8 uker');
    expect(varsels(root)[0].dataset.severity).toBe('non-blocking');
    expect(count(root)).toBe('1 varsel');
    expect(q(root, '[data-action="scheduleNext"]').getAttribute('aria-disabled')).toBeNull();
    expect(root.textContent).not.toMatch(/\b(R9|FR-36)\b/);
  });

  it('R9 closes: the InfoBar goes, the count falls, no new message; reopening posts a second Varsel', () => {
    const root = tidsplan(7, 'steel');
    fillSchedule(root, { ...WEEKS, frame: 3 });
    const shown = items(root).length;
    fire(q<HTMLInputElement>(root, '#duration-frame'), '8');
    expect(bars(root, 'schedule-alert')).toHaveLength(0);
    expect(count(root)).toBe('');
    expect(items(root)).toHaveLength(shown);
    fire(q<HTMLInputElement>(root, '#duration-frame'), '3');
    expect(varsels(root)).toHaveLength(2);
    expectCountFollowsWarn(root);
  });

  it('a zero reserve: a yellow InfoBar and a Varsel, the count rises, Neste stays enabled', () => {
    const root = risiko(7, 'steel');
    for (const input of root.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
      fire(input);
    const before = warn(current()).length;
    fire(q<HTMLInputElement>(root, '#reserve-weeks'), '0');
    fire(q<HTMLInputElement>(root, '#reserve-cost'), '2');
    expect(keys()).toContain('FR-36:reserve');
    const region = q(root, '[data-region="risk-alert"]');
    expect(region.getAttribute('aria-live')).toBe('polite');
    const [bar] = bars(root, 'risk-alert');
    expect(bar.classList.contains('infobar-warning')).toBe(true);
    expect(bar.textContent).toContain('Reserven er 0 uker');
    const record = warn(current()).find(r => warningKey(r) === 'FR-36:reserve')!;
    expect(varselTexts(root)).toContain(varselText(record).text);
    expect(warn(current()).length).toBe(before + 1);
    expectCountFollowsWarn(root);
    expect(q(root, '[data-action="riskNext"]').getAttribute('aria-disabled')).toBeNull();
  });

  it('overpaying (3 floors, reduce on wind): a yellow InfoBar and a Varsel naming the upfront and the expected cost', () => {
    const root = risiko(3, undefined, { ...WEEKS, frame: 6 });
    fire(q<HTMLInputElement>(root, 'input[data-risk="E2"][value="reduce"]'));
    expect(keys()).toContain('FR-36:E2');
    const record = warn(current()).find(r => warningKey(r) === 'FR-36:E2')!;
    const [bar] = bars(root, 'risk-alert');
    expect(bar.textContent).toContain(RISK_NAME.E2);
    expect(bar.textContent).toContain(formatNokAsMnokFine(Number(record.values.upfront)));
    expect(bar.textContent).toContain(formatNokAsMnokFine(Number(record.values.expectedCost)));
    const text = varselTexts(root).at(-1)!;
    expect(text).toBe(varselText(record).text);
    expect(text).toContain(formatNokAsMnokFine(Number(record.values.upfront)));
    expect(text).toContain(formatNokAsMnokFine(Number(record.values.expectedCost)));
    expectCountFollowsWarn(root);
  });

  it('8 floors: the red InfoBar as before, one blocking Varsel, "1 varsel", no yellow InfoBar', () => {
    const root = started();
    skipButton(root).click();
    slide(root, 8);
    expect(bars(root, 'concept-alert')).toHaveLength(1);
    expect(bars(root, 'concept-alert')[0].classList.contains('infobar-error')).toBe(true);
    expect(root.querySelector('.infobar-warning')).toBeNull();
    expect(varsels(root)).toHaveLength(1);
    expect(varsels(root)[0].dataset.severity).toBe('blocking');
    expect(count(root)).toBe('1 varsel');
    expect(q(root, '[data-action="conceptNext"]').getAttribute('aria-disabled')).toBe('true');
  });

  it('leaving Tidsplan with R9 open logs R9:frame once; leaving again does not log it again', () => {
    const root = tidsplan(7, 'steel');
    fillSchedule(root, { ...WEEKS, frame: 3 });
    q(root, '[data-action="scheduleNext"]').click();
    const left = current().log.filter(e => e.kind === 'stepLeft' && e.step === 'tidsplan');
    expect(left).toHaveLength(1);
    expect(left[0].warnings).toEqual(['R9:frame']);
    stepButton(root, 'tidsplan').click();
    q(root, '[data-action="scheduleNext"]').click();
    const again = current().log.filter(e => e.kind === 'stepLeft' && e.step === 'tidsplan');
    expect(again).toHaveLength(2);
    expect(again[1].warnings).toEqual([]);
    expect(
      current()
        .log.flatMap(e => e.warnings)
        .filter(k => k === 'R9:frame'),
    ).toHaveLength(1);
  });

  it('Legg frem with exactly R9 and FR-13 open: Vurdering count 2 = top bar, the dialog lists both, approval logs both', () => {
    // 7 floors steel, reference durations but frame 12 (reference 8) and a 6-week reserve: the plan
    // finishes after the week target and stays within the cost target.
    const root = risiko(7, 'steel', { ...WEEKS, frame: 12 });
    for (const input of root.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
      fire(input);
    fire(q<HTMLInputElement>(root, '#reserve-weeks'), '6');
    fire(q<HTMLInputElement>(root, '#reserve-cost'), '1');
    q(root, '[data-action="riskNext"]').click();
    expect(keys()).toEqual(['R9:frame', 'FR-13:week']);
    const vurdering = items(root).filter(li => li.dataset.kind === 'vurdering');
    expect(vurdering).toHaveLength(1);
    const d = derive(current());
    const said = vurdering[0].querySelector('.adviser-message-text')!.textContent;
    expect(said).toBe(vurderingText(d.bands!.cost, d.bands!.week, 2).text);
    expect(said).toContain('Du har 2 åpne varsler');
    expect(count(root)).toBe('2 varsler');
    q(root, '[data-action="approve"]').click();
    const listed = [...root.querySelectorAll('.dialog-warnings li')].map(li => li.textContent);
    const [r9, fr13] = warn(current());
    expect(listed).toEqual([warningText(r9), warningText(fr13)]);
    expect(listed[0]).toBe('Råbygg er langt fra referansen: 12 uker mot 8 uker.');
    expect(listed[1]).toMatch(/^Ferdigstillelsen er etter målet: uke \d+ mot uke \d+\.$/);
    q(root, '[data-action="confirmApprove"]').click();
    const entry = current().log.at(-1);
    expect(entry?.kind === 'planApproved' && entry.openWarnings).toEqual(['R9:frame', 'FR-13:week']);
  });

  it('two R9 records open: two yellow InfoBars, in warn() order', () => {
    const root = tidsplan(7, 'steel');
    fillSchedule(root, { ...WEEKS, frame: 3, interior: 30 });
    expect(keys()).toEqual(['R9:frame', 'R9:interior']);
    const shown = bars(root, 'schedule-alert');
    expect(shown).toHaveLength(2);
    expect(shown[0].textContent).toContain(`${PART_NAME.frame}: du har 3 uker`);
    expect(shown[1].textContent).toContain(`${PART_NAME.interior}: du har 30 uker`);
  });

  it('reopening Tidsplan with R9 open does not rewrite its InfoBar on an unrelated input', () => {
    const root = tidsplan(7, 'steel');
    fillSchedule(root, { ...WEEKS, frame: 3 });
    stepButton(root, 'konsept').click();
    stepButton(root, 'tidsplan').click();
    const bar = q(root, '[data-region="schedule-alert"] .infobar-warning');
    fire(q<HTMLInputElement>(root, '#duration-permit'), '11');
    expect(keys()).toEqual(['R9:frame']);
    expect(q(root, '[data-region="schedule-alert"] .infobar-warning')).toBe(bar);
  });

  it('reopening Risiko og reserve with a zero reserve does not rewrite its InfoBar on an unrelated input', () => {
    const root = risiko(7, 'steel');
    fire(q<HTMLInputElement>(root, '#reserve-weeks'), '0');
    fire(q<HTMLInputElement>(root, '#reserve-cost'), '2');
    stepButton(root, 'tidsplan').click();
    stepButton(root, 'risiko').click();
    const bar = q(root, '[data-region="risk-alert"] .infobar-warning');
    fire(q<HTMLInputElement>(root, 'input[data-risk="E2"][value="accept"]'));
    expect(keys()).toContain('FR-36:reserve');
    expect(q(root, '[data-region="risk-alert"] .infobar-warning')).toBe(bar);
  });
});

describe('chips and prepared answers (story 3.5)', () => {
  function fire(el: HTMLInputElement, value?: string) {
    el.focus();
    if (value !== undefined) el.value = value;
    else el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function slide(root: HTMLElement, floors: number) {
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = String(floors);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  }

  const chipRegion = (root: HTMLElement) => q(root, '[data-region="adviser-chips"]');
  const chips = (root: HTMLElement) => [...chipRegion(root).querySelectorAll<HTMLButtonElement>('button.adviser-chip')];
  const chip = (root: HTMLElement, question: string) => chips(root).find(c => c.textContent === question)!;
  const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-region="adviser-messages"] > li')];
  const svars = (root: HTMLElement) => items(root).filter(li => li.dataset.kind === 'svar');
  const svarText = (li: HTMLElement) => li.querySelector('.adviser-message-text')!.textContent!;

  /** Presses a chip with focus on it, as a keyboard or mouse user would. */
  function press(button: HTMLButtonElement) {
    button.focus();
    button.click();
  }

  /** Fills Tidsplan with the suggested durations and moves on. */
  function fillSchedule(root: HTMLElement) {
    for (const r of suggest(current(), 'tidsplan'))
      fire(q<HTMLInputElement>(root, `#duration-${r.subject}`), String(r.values.weeks));
  }

  /** Fills Risiko og reserve with the suggested responses and reserve. */
  function fillRisk(root: HTMLElement) {
    for (const r of suggest(current(), 'risiko')) {
      if (r.subject === 'reserve') {
        fire(q<HTMLInputElement>(root, '#reserve-weeks'), String(r.values.weeks));
        fire(q<HTMLInputElement>(root, '#reserve-cost'), String(Number(r.values.cost) / 1_000_000));
      } else fire(q<HTMLInputElement>(root, `input[data-risk="${r.subject}"][value="${r.values.response}"]`));
    }
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('each step opens with its own 3–5 chips, in a labelled group after the log and after the primary action', () => {
    const root = started();
    const region = chipRegion(root);
    expect(region.getAttribute('role')).toBe('group');
    expect(region.getAttribute('aria-label')).toBe(CHIPS_LABEL);
    // After the log, with only the "Rådgiver skriver …" line (story 3.9) between them.
    const log = q(root, '[data-region="adviser-messages"]').parentElement!;
    expect(log.getAttribute('role')).toBe('log');
    expect(log.nextElementSibling).toBe(q(root, '[data-region="adviser-typing"]'));
    expect(log.nextElementSibling?.nextElementSibling).toBe(region);
    const labels = () => chips(root).map(c => c.textContent);
    expect(labels()).toEqual(chipsFor('oppdrag').map(a => a.question));
    skipButton(root).click();
    expect(labels()).toEqual(chipsFor('konsept').map(a => a.question));
    const next = q(root, '[data-action="conceptNext"]');
    expect(next.compareDocumentPosition(chips(root)[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    next.click();
    expect(labels()).toEqual(chipsFor('tidsplan').map(a => a.question));
    fillSchedule(root);
    q(root, '[data-action="scheduleNext"]').click();
    expect(labels()).toEqual(chipsFor('risiko').map(a => a.question));
    fillRisk(root);
    q(root, '[data-action="riskNext"]').click();
    expect(labels()).toEqual(chipsFor('leggFrem').map(a => a.question));
    for (const step of STEP_ORDER) {
      expect(chipsFor(step).length).toBeGreaterThanOrEqual(3);
      expect(chipsFor(step).length).toBeLessThanOrEqual(5);
    }
    for (const c of chips(root)) {
      expect(c.getAttribute('type')).toBe('button');
      expect(c.dataset.action).toBe('chip');
    }
  });

  it("no network: Tidsplan's reference chip answers with the six reference weeks and a Grunnlag; fetch is never called", () => {
    const fetch = vi.fn(() => Promise.reject(new TypeError('offline')));
    vi.stubGlobal('fetch', fetch);
    const root = started();
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    const question = 'Hvor kommer referansevarighetene fra?';
    const before = items(root).length;
    const button = chip(root, question);
    press(button);
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'svar']);
    // The student's line is read as theirs: a visually hidden prefix, then the question.
    expect(added[0].textContent).toBe(`${QUESTION_PREFIX} ${question}`);
    expect(added[0].querySelector('.visually-hidden')?.textContent).toBe(`${QUESTION_PREFIX} `);
    expect(added[1].querySelector('.adviser-message-label')?.textContent).toBe(MESSAGE_LABEL.svar);
    const text = svarText(added[1]);
    for (const weeks of Object.values(referenceDurations(current().draft.concept)))
      expect(text).toMatch(new RegExp(`\\b${weeks} uker?\\b`));
    expect(added[1].lastElementChild?.textContent).toMatch(/^Grunnlag: .+\.$/);
    expect(added[1].textContent).not.toMatch(/\b(R\d+|FR-\d+|S\d+)\b/);
    expect(fetch).not.toHaveBeenCalled();
    // Focus stays on the chip; the polite log announces the new messages.
    expect(document.activeElement).toBe(button);
    expect(q(root, '[data-region="adviser-messages"]').parentElement!.getAttribute('aria-live')).toBe('polite');
  });

  it("a term chip (Konsept, CLT) answers with the term's popover text", () => {
    const root = started();
    skipButton(root).click();
    press(chip(root, 'Hva er CLT?'));
    expect(svarText(svars(root).at(-1)!)).toBe(TERMS.clt.explanation);
  });

  it.each([3, 7])('%i floors: every chip on every step passes the guard with its facts', floors => {
    const root = started();
    const pressAll = (step: Step) => {
      expect(chips(root).map(c => c.textContent)).toEqual(chipsFor(step).map(a => a.question));
      for (const c of chips(root)) {
        press(c);
        const li = svars(root).at(-1)!;
        const facts = factsFor(current(), step);
        const basis = li.querySelector('.adviser-message-basis')!.textContent!;
        expect(guard([svarText(li), basis], facts), svarText(li)).toBe(true);
        expect(li.lastElementChild?.textContent).toMatch(/^Grunnlag: [^.]+\.$/);
      }
    };
    pressAll('oppdrag');
    skipButton(root).click();
    slide(root, floors);
    pressAll('konsept');
    q(root, '[data-action="conceptNext"]').click();
    fillSchedule(root);
    pressAll('tidsplan');
    q(root, '[data-action="scheduleNext"]').click();
    fillRisk(root);
    pressAll('risiko');
    q(root, '[data-action="riskNext"]').click();
    pressAll('leggFrem');
    expect(svars(root)).toHaveLength(PREPARED.length);
  });

  it('an old answer never changes: ask, change floors, ask again', () => {
    const root = started();
    skipButton(root).click();
    slide(root, 3);
    press(chip(root, 'Hva skiller bæresystemene?'));
    const first = svars(root)[0];
    const firstText = svarText(first);
    expect(firstText).toContain('Ved 3 etasjer');
    slide(root, 6);
    press(chip(root, 'Hva skiller bæresystemene?'));
    expect(svars(root)).toHaveLength(2);
    expect(svars(root)[0]).toBe(first);
    expect(svarText(first)).toBe(firstText);
    expect(svarText(svars(root)[1])).toContain('Ved 6 etasjer');
    expect(svarText(svars(root)[1])).not.toBe(firstText);
  });

  it('a slider tick on Konsept does not rewrite the chips region', () => {
    const root = started();
    skipButton(root).click();
    const before = chips(root);
    for (const n of [4, 5, 6, 7, 8, 7]) slide(root, n);
    const after = chips(root);
    expect(after).toHaveLength(before.length);
    for (const [i, c] of after.entries()) expect(c).toBe(before[i]);
  });

  it('after approval, «Hvilke varsler er åpne?» answers with the open count and dispatches no command', () => {
    const root = started();
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    fillSchedule(root);
    fire(q<HTMLInputElement>(root, '#duration-interior'), '30');
    q(root, '[data-action="scheduleNext"]').click();
    fillRisk(root);
    q(root, '[data-action="riskNext"]').click();
    q(root, '[data-action="approve"]').click();
    q(root, '[data-action="confirmApprove"]').click();
    expect(current().approved).toBeTruthy();
    const open = warn(current()).length;
    expect(open).toBeGreaterThan(1);
    vi.mocked(reduce).mockClear();
    press(chip(root, 'Hvilke varsler er åpne?'));
    expect(reduce).not.toHaveBeenCalled();
    expect(svarText(svars(root).at(-1)!)).toContain(`Du har ${open} åpne varsler.`);
  });
});

describe('free text without a server (story 3.6)', () => {
  const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-region="adviser-messages"] > li')];
  const field = (root: HTMLElement) => q<HTMLInputElement>(root, '#adviser-question');
  const send = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="ask"]');
  const chipLabels = (root: HTMLElement) =>
    [...root.querySelectorAll('[data-region="adviser-chips"] button.adviser-chip')].map(c => c.textContent);
  const text = (li: HTMLElement) => li.querySelector('.adviser-message-text')!.textContent!;

  /** Types a question and presses Send, as a mouse user would. */
  function ask(root: HTMLElement, question: string) {
    field(root).focus();
    field(root).value = question;
    send(root).click();
  }

  /** Types a question and presses Enter in the field. */
  function askWithEnter(root: HTMLElement, question: string) {
    const el = field(root);
    el.focus();
    el.value = question;
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  }

  function toTidsplan(root: HTMLElement) {
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
  }

  let fetch: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fetch = vi.fn(() => Promise.reject(new TypeError('offline')));
    vi.stubGlobal('fetch', fetch);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('the window has a labelled field and a Send button under the chips, and the header says "Forberedte svar"', () => {
    const root = started();
    const zone = q(root, '[data-region="adviser"]');
    expect(zone.querySelector('.adviser-status')?.textContent).toBe(ADVISER.status);
    const input = field(root);
    expect(root.querySelector(`label[for="${input.id}"]`)?.textContent).toBe(ASK.label);
    expect(input.maxLength).toBe(CLIENT_LIMITS.questionChars);
    expect(input.disabled).toBe(false);
    expect(send(root).textContent).toBe(ASK.send);
    expect(send(root).getAttribute('type')).toBe('button');
    const chips = q(root, '[data-region="adviser-chips"]');
    expect(chips.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('on-topic (Tidsplan): Du spurte + the nearest prepared answer, captioned "Forberedt svar", with a Grunnlag', () => {
    const root = started();
    toTidsplan(root);
    const question = 'hvor lang tid tar råbygget?';
    const before = items(root).length;
    ask(root, question);
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'svar']);
    expect(added[0].textContent).toBe(`${QUESTION_PREFIX} ${question}`);
    const facts = factsFor(current(), 'tidsplan');
    const expected = preparedAnswer({ step: 'tidsplan', question, facts }, PREPARED, 'offline');
    expect(expected.preparedId).not.toBeNull();
    expect(text(added[1])).toBe(expected.text);
    expect(added[1].querySelector('.adviser-message-label')?.textContent).toBe(PREPARED_LABEL);
    expect(added[1].textContent).toContain(PREPARED_CAPTION);
    const basis = added[1].lastElementChild!.textContent!;
    expect(basis).toMatch(/^Grunnlag: .+\.$/);
    // No figure leak: the answer and its basis pass the guard with the step's facts.
    expect(guard([text(added[1]), basis], facts)).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('off-topic (Konsept): a steer back to Konsept, captioned, and the chips stay as they were', () => {
    const root = started();
    skipButton(root).click();
    const chipsBefore = [...root.querySelectorAll('[data-region="adviser-chips"] button')];
    const before = items(root).length;
    ask(root, 'hvem vant fotballkampen?');
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'steer']);
    expect(text(added[1])).toBe(steerText('konsept').text);
    expect(text(added[1])).toContain(STEPS.konsept);
    expect(text(added[1])).toMatch(/^Det kan jeg ikke svare på her\. I dette steget/);
    expect(added[1].querySelector('.adviser-message-label')?.textContent).toBe(PREPARED_LABEL);
    expect(added[1].lastElementChild?.textContent).toMatch(/^Grunnlag: .+\.$/);
    expect(chipLabels(root)).toEqual(chipsFor('konsept').map(a => a.question));
    const chipsAfter = [...root.querySelectorAll('[data-region="adviser-chips"] button')];
    for (const [i, c] of chipsAfter.entries()) expect(c).toBe(chipsBefore[i]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(['Hva er klokka?', 'Hvordan blir været i morgen?', 'Hvor ligger Paris?'])(
    'off-topic with a question word (Konsept): «%s» gets the steer',
    question => {
      const root = started();
      skipButton(root).click();
      const before = items(root).length;
      ask(root, question);
      const added = items(root).slice(before);
      expect(added.map(li => li.dataset.kind)).toEqual(['question', 'steer']);
      expect(text(added[1])).toBe(steerText('konsept').text);
    },
  );

  it('a real question starting with «Hva» is still answered (Risiko og reserve, «Hva er rigg og drift?»)', () => {
    const root = started();
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    const before = items(root).length;
    ask(root, 'Hva er rigg og drift?');
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'svar']);
    expect(text(added[1])).toBe(TERMS.riggOgDrift.explanation);
  });

  it("a question that only matches another step's answer, which cannot render here, gets the steer, not an unrelated chip", () => {
    const root = started();
    toTidsplan(root);
    const question = 'Hvor stor reserve?';
    const facts = factsFor(current(), 'tidsplan');
    // The nearest answer is Risiko og reserve's, which needs facts Tidsplan lacks; the step-only fallback
    // shares no word with the question.
    expect(preparedAnswer({ step: 'tidsplan', question, facts }, PREPARED, 'offline').preparedId).not.toBeNull();
    const before = items(root).length;
    ask(root, question);
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'steer']);
    expect(text(added[1])).toBe(steerText('tidsplan').text);
  });

  it('empty or whitespace only: nothing is posted', () => {
    const root = started();
    const before = items(root).length;
    ask(root, '   ');
    askWithEnter(root, '');
    expect(items(root)).toHaveLength(before);
  });

  it('a long question is cut to 500 characters and answered', () => {
    const root = started();
    toTidsplan(root);
    const long = `hvor lang tid tar råbygget ${'x'.repeat(800)}`;
    const before = items(root).length;
    ask(root, long);
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'svar']);
    expect(text(added[0])).toBe(`${QUESTION_PREFIX} ${long.slice(0, CLIENT_LIMITS.questionChars)}`);
    expect(text(added[1])).not.toBe(NO_PREPARED_ANSWER);
  });

  it('Enter sends like Send; the field is cleared and keeps focus', () => {
    const root = started();
    toTidsplan(root);
    const before = items(root).length;
    askWithEnter(root, 'Hva koster en uke ekstra?');
    expect(
      items(root)
        .slice(before)
        .map(li => li.dataset.kind),
    ).toEqual(['question', 'svar']);
    expect(field(root).value).toBe('');
    expect(document.activeElement).toBe(field(root));
    ask(root, 'Hva koster en uke ekstra?');
    expect(items(root).slice(before)).toHaveLength(4);
    expect(field(root).value).toBe('');
    expect(document.activeElement).toBe(field(root));
  });

  it('the playthrough is untouched: no command, the same state object and log, no fetch', () => {
    const root = started();
    toTidsplan(root);
    const state = current();
    const log = state.log;
    const calls = vi.mocked(reduce).mock.calls.length;
    ask(root, 'hvor lang tid tar råbygget?');
    ask(root, 'hvem vant fotballkampen?');
    askWithEnter(root, 'Hva er kritisk linje?');
    expect(vi.mocked(reduce).mock.calls).toHaveLength(calls);
    expect(current()).toBe(state);
    expect(current().log).toBe(log);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('after approval the field still answers, from a prepared answer', () => {
    const root = started();
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    const change = (el: HTMLInputElement, value?: string) => {
      if (value !== undefined) el.value = value;
      else el.checked = true;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    for (const r of suggest(current(), 'tidsplan'))
      change(q<HTMLInputElement>(root, `#duration-${r.subject}`), String(r.values.weeks));
    q(root, '[data-action="scheduleNext"]').click();
    for (const r of suggest(current(), 'risiko')) {
      if (r.subject === 'reserve') {
        change(q<HTMLInputElement>(root, '#reserve-weeks'), String(r.values.weeks));
        change(q<HTMLInputElement>(root, '#reserve-cost'), String(Number(r.values.cost) / 1_000_000));
      } else change(q<HTMLInputElement>(root, `input[data-risk="${r.subject}"][value="${r.values.response}"]`));
    }
    q(root, '[data-action="riskNext"]').click();
    q(root, '[data-action="approve"]').click();
    q(root, '[data-action="confirmApprove"]').click();
    expect(current().approved).toBeTruthy();
    expect(field(root).disabled).toBe(false);
    const before = items(root).length;
    askWithEnter(root, 'Hvilke varsler er åpne?');
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'svar']);
    expect(added[1].dataset.prepared).toBe('true');
  });
});

describe('live adviser client (story 3.9)', () => {
  const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-region="adviser-messages"] > li')];
  const field = (root: HTMLElement) => q<HTMLInputElement>(root, '#adviser-question');
  const text = (li: HTMLElement) => li.querySelector('.adviser-message-text')!.textContent!;
  const caption = (root: HTMLElement) => q(root, '[data-region="adviser-status"]');
  const typing = (root: HTMLElement) => q(root, '[data-region="adviser-typing"]');

  function ask(root: HTMLElement, question: string) {
    field(root).focus();
    field(root).value = question;
    q(root, '[data-action="ask"]').click();
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  type Post = (body: { step: string; facts: unknown[]; history: unknown[] }, signal?: AbortSignal) => Promise<Response>;

  /** A fake fetch for createAdviser: the status route says `live`, POST /api/adviser answers with `post`. */
  function fakeFetch(live: boolean | Promise<boolean>, post: Post) {
    return vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url) === '/api/adviser/status') return json({ live: await live });
      return post(JSON.parse(String(init?.body)), init?.signal ?? undefined);
    });
  }

  /** Starts a playthrough with the real createAdviser over the fake fetch, and lets the status call settle. */
  async function startedLive(f: ReturnType<typeof fakeFetch>, extra: { timeoutMs?: number; maxCalls?: number } = {}) {
    setUrl('?ramme');
    const root = newRoot();
    const adviser = vi.fn(() =>
      createAdviser({ fetch: f as unknown as typeof fetch, prepared: PREPARED, playthroughId: 't', ...extra }),
    );
    mountApp(root, { ...flowDeps, adviser });
    startPlaythrough(root);
    await new Promise(r => setTimeout(r, 0));
    return { root, adviser };
  }

  const settle = () => new Promise(r => setTimeout(r, 0));

  /** The reply the window gives without the model (story 3.6), for a question on a step. */
  function offlineKinds(root: HTMLElement, before: number) {
    return items(root)
      .slice(before)
      .map(li => li.dataset.kind);
  }

  it('no key: the status route is asked once at Start, questions answer at once, and nothing is posted', async () => {
    const post = vi.fn<Post>(() => Promise.resolve(json({})));
    const f = fakeFetch(false, post);
    const { root } = await startedLive(f);
    expect(f.mock.calls.map(c => String(c[0]))).toEqual(['/api/adviser/status']);
    skipButton(root).click();
    const before = items(root).length;
    ask(root, 'Hvilket bæresystem er billigst?');
    // Answered in the same update, no waiting.
    expect(offlineKinds(root, before)).toHaveLength(2);
    ask(root, 'hvem vant fotballkampen?');
    await settle();
    expect(post).not.toHaveBeenCalled();
    expect(f).toHaveBeenCalledTimes(1);
    expect(caption(root).hidden).toBe(false);
    expect(caption(root).textContent).toBe(ADVISER.status);
    expect(typing(root).hidden).toBe(true);
  });

  it('while the status call is still out, a question is answered at once from prepared answers', async () => {
    let answer: (live: boolean) => void = () => {};
    const status = new Promise<boolean>(r => {
      answer = r;
    });
    const post = vi.fn<Post>(() => Promise.resolve(json({})));
    const f = fakeFetch(status, post);
    const { root } = await startedLive(f);
    skipButton(root).click();
    const before = items(root).length;
    ask(root, 'hvem vant fotballkampen?');
    expect(offlineKinds(root, before)).toEqual(['question', 'steer']);
    answer(true);
    await settle();
    expect(post).not.toHaveBeenCalled();
  });

  it('live 200: Du spurte at once, "Rådgiver skriver …" while waiting, then the Svar with its Grunnlag', async () => {
    let reply: (r: Response) => void = () => {};
    const post = vi.fn<Post>(
      () =>
        new Promise<Response>(r => {
          reply = r;
        }),
    );
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f);
    expect(caption(root).hidden).toBe(true);
    skipButton(root).click();
    const facts = factsFor(current(), 'konsept');
    const before = items(root).length;
    ask(root, 'Hvorfor er stål dyrere enn tre?');
    expect(offlineKinds(root, before)).toEqual(['question']);
    expect(typing(root).hidden).toBe(false);
    expect(typing(root).textContent).toBe(ADVISER.typing);
    expect(typing(root).getAttribute('role')).toBe('status');
    expect(field(root).disabled).toBe(false);
    expect(document.activeElement).toBe(field(root));
    await settle();
    // The step's facts from derive go with the question, and nothing about the reply is streamed.
    expect(post.mock.calls[0][0]).toMatchObject({ step: 'konsept', facts, history: [] });
    reply(json({ answer: `Det handler om ${facts[0].value} <b>her</b>.`, basis: `${facts[0].label}.`, onTopic: true }));
    await vi.waitFor(() => expect(typing(root).hidden).toBe(true));
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'modelSvar']);
    expect(text(added[1])).toBe(`Det handler om ${facts[0].value} <b>her</b>.`);
    expect(added[1].querySelector('b')).toBeNull();
    expect(added[1].querySelector('.adviser-message-label')?.textContent).toBe(MESSAGE_LABEL.svar);
    expect(added[1].dataset.prepared).toBeUndefined();
    expect(added[1].lastElementChild!.textContent).toBe(`Grunnlag: ${facts[0].label}.`);
  });

  it('the next question carries the last exchange as history', async () => {
    const post = vi.fn<Post>(() =>
      Promise.resolve(json({ answer: 'Det velger du selv.', basis: 'Konsept', onTopic: true })),
    );
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f);
    skipButton(root).click();
    ask(root, 'Hva bør jeg velge?');
    await vi.waitFor(() => expect(typing(root).hidden).toBe(true));
    ask(root, 'Hvorfor det?');
    await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(2));
    expect(post.mock.calls[1][0].history).toEqual([
      { role: 'user', text: 'Hva bør jeg velge?' },
      { role: 'adviser', text: 'Det velger du selv.' },
    ]);
  });

  const fallbacks: [string, Post][] = [
    ['a guard miss', () => Promise.resolve(json({ answer: 'Det tar 98765 uker.', basis: 'x', onTopic: true }))],
    ['a 503', () => Promise.resolve(json({ error: 'x' }, 503))],
    ['a 429', () => Promise.resolve(json({ error: 'x' }, 429))],
    ['a network error', () => Promise.reject(new TypeError('offline'))],
    ['a reply that is not JSON', () => Promise.resolve(new Response('<html>', { status: 200 }))],
  ];

  it.each(fallbacks)('%s: the same prepared answer as without a server, captioned, with no error', async (_, post) => {
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f);
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    const question = 'hvor lang tid tar råbygget?';
    const before = items(root).length;
    ask(root, question);
    await vi.waitFor(() => expect(items(root).length).toBe(before + 2));
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'svar']);
    const facts = factsFor(current(), 'tidsplan');
    expect(text(added[1])).toBe(preparedAnswer({ step: 'tidsplan', question, facts }, PREPARED, 'offline').text);
    expect(added[1].querySelector('.adviser-message-label')?.textContent).toBe(PREPARED_LABEL);
    expect(root.textContent).not.toMatch(/feil|error|svarer ikke/i);
    expect(typing(root).hidden).toBe(true);
  });

  it('timeout: no reply within the limit gives the prepared answer and the indicator goes away', async () => {
    const post: Post = (_, signal) =>
      new Promise((_resolve, reject) => {
        signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      });
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f, { timeoutMs: 20 });
    skipButton(root).click();
    const before = items(root).length;
    ask(root, 'hvem vant fotballkampen?');
    expect(typing(root).hidden).toBe(false);
    await vi.waitFor(() => expect(items(root).length).toBe(before + 2));
    expect(offlineKinds(root, before)).toEqual(['question', 'steer']);
    expect(text(items(root)[before + 1])).toBe(steerText('konsept').text);
    expect(typing(root).hidden).toBe(true);
  });

  it('limit: after the calls are used, the next question is prepared at once with no POST, and the header says so', async () => {
    const post = vi.fn<Post>(() =>
      Promise.resolve(json({ answer: 'Det velger du selv.', basis: 'Konsept', onTopic: true })),
    );
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f, { maxCalls: 1 });
    skipButton(root).click();
    ask(root, 'Hva bør jeg velge?');
    await vi.waitFor(() => expect(typing(root).hidden).toBe(true));
    expect(caption(root).hidden).toBe(false);
    const before = items(root).length;
    ask(root, 'hvem vant fotballkampen?');
    expect(offlineKinds(root, before)).toEqual(['question', 'steer']);
    await settle();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('a step change while waiting: the answer uses the step it was asked on and is appended to the log', async () => {
    let reply: (r: Response) => void = () => {};
    const post = vi.fn<Post>(
      () =>
        new Promise<Response>(r => {
          reply = r;
        }),
    );
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f);
    skipButton(root).click();
    const konseptFacts = factsFor(current(), 'konsept');
    const before = items(root).length;
    ask(root, 'hvem vant fotballkampen?');
    await settle();
    q(root, '[data-action="conceptNext"]').click();
    expect(post.mock.calls[0][0]).toMatchObject({ step: 'konsept', facts: konseptFacts });
    reply(json({ error: 'x' }, 503));
    await vi.waitFor(() => expect(typing(root).hidden).toBe(true));
    const last = items(root).at(-1)!;
    expect(last.dataset.kind).toBe('steer');
    expect(text(last)).toBe(steerText('konsept').text);
    expect(items(root).length).toBeGreaterThan(before + 1);
  });

  it('a new playthrough gets a new session and its own status call', async () => {
    const f = fakeFetch(false, () => Promise.resolve(json({})));
    const first = await startedLive(f);
    const second = await startedLive(f);
    expect(first.adviser).toHaveBeenCalledTimes(1);
    expect(second.adviser).toHaveBeenCalledTimes(1);
    expect(f.mock.calls.map(c => String(c[0]))).toEqual(['/api/adviser/status', '/api/adviser/status']);
  });

  it('the playthrough is untouched by a model answer: no command, the same state object', async () => {
    const post = vi.fn<Post>(() =>
      Promise.resolve(json({ answer: 'Det velger du selv.', basis: 'Konsept', onTopic: true })),
    );
    const { root } = await startedLive(fakeFetch(true, post));
    skipButton(root).click();
    const state = current();
    const reduces = vi.mocked(reduce).mock.calls.length;
    ask(root, 'Hva bør jeg velge?');
    await vi.waitFor(() => expect(items(root).at(-1)?.dataset.kind).toBe('modelSvar'));
    expect(current()).toBe(state);
    expect(vi.mocked(reduce).mock.calls.length).toBe(reduces);
  });
});
