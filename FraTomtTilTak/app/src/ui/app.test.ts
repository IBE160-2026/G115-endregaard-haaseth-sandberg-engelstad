// @vitest-environment jsdom
// The mountApp smoke test with fake deps (story 2.2): the base for later DOM flow tests.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The landing page has its own scroll and 3D code; here we only check that mountApp hands it the root.
vi.mock('../landing', () => ({ mountLanding: vi.fn() }));

import { DECISION_LOG, DESKTOP_NOTICE, EMPTY_VALUE, SKIP_TO_ADVISER, STEPS } from '../content/frame';
import { mountLanding } from '../landing';
import { mountApp, mountFrame, type AppDeps } from './app';
import { setLeaveGuard } from './leaveGuard';

const deps: AppDeps = { now: () => 0, seed: () => 115 };

function setUrl(search: string) {
  window.history.replaceState(null, '', `/${search}`);
}

function newRoot(): HTMLElement {
  document.body.innerHTML = '<div id="app"></div>';
  return document.querySelector<HTMLElement>('#app')!;
}

beforeEach(() => vi.mocked(mountLanding).mockClear());
afterEach(() => setUrl(''));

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
    expect(mountLanding).not.toHaveBeenCalled();
    for (const region of ['top-bar', 'warnings', 'step-rail', 'main', 'form', 'view3d', 'consequence', 'adviser']) {
      expect(root.querySelector(`[data-region="${region}"]`), region).not.toBeNull();
    }
  });

  it('puts form, 3D card and consequence card in the main grid', () => {
    const root = newRoot();
    mountApp(root, deps);
    const main = root.querySelector('[data-region="main"]')!;
    for (const region of ['form', 'view3d', 'consequence']) {
      expect(main.querySelector(`[data-region="${region}"]`), region).not.toBeNull();
    }
  });

  it('lists the five stage 1 steps in order, each with a data-action', () => {
    const root = newRoot();
    mountApp(root, deps);
    const steps = [...root.querySelectorAll<HTMLElement>('[data-region="step-rail"] [data-action="step"]')];
    expect(steps.map(s => s.querySelector('.step-label')!.textContent)).toEqual(Object.values(STEPS));
  });

  it('marks Oppdrag as the current step and the four later steps as disabled but focusable', () => {
    const root = newRoot();
    mountApp(root, deps);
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
    const meters = [...root.querySelectorAll('.key-figure-meter')];
    expect(meters).toHaveLength(3);
    for (const meter of meters) expect(meter.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows the empty-value dash for every key figure', () => {
    const root = newRoot();
    mountApp(root, deps);
    const values = [...root.querySelectorAll('.key-figure-value')].map(v => v.textContent);
    expect(values).toEqual([EMPTY_VALUE, EMPTY_VALUE, EMPTY_VALUE]);
  });

  it('makes the skip link to the adviser the first focusable element', () => {
    const root = newRoot();
    mountApp(root, deps);
    const first = root.querySelector<HTMLAnchorElement>('a[href], button, input, select, textarea, [tabindex]')!;
    expect(first.textContent).toBe(SKIP_TO_ADVISER);
    const target = root.querySelector(first.getAttribute('href')!);
    expect(target?.getAttribute('data-region')).toBe('adviser');
  });

  it('has the desktop notice for windows under 1280 px', () => {
    const root = newRoot();
    mountApp(root, deps);
    expect(root.querySelector('.desktop-notice')?.textContent?.trim()).toBe(DESKTOP_NOTICE);
  });

  it('leaves the leave guard off: beforeunload is not prevented', () => {
    const root = newRoot();
    mountApp(root, deps);
    const e = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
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
    expect(factory).toHaveBeenCalledWith(root.querySelector('[data-region="view3d-host"]'));
    await new Promise(r => setTimeout(r, 0));
    expect(root.querySelector('.view-stage')?.getAttribute('data-mode')).toBe('3d');
    getContext.mockRestore();
  });
});
