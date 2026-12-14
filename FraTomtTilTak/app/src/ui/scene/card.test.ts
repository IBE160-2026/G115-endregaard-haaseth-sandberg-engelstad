// @vitest-environment jsdom
// The 3D card with a fake view factory (story 2.4): skeleton, 3D, fallback and update while loading.
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { FALLBACK_NOTE, LOADING, OVER_LIMIT_BADGE, type PickKind, VIEW, WALK } from '../../content/scene';
import { elevationSvg, mountViewCard, type View3dFactory } from './card';
import { inHut, type SceneState, sceneState, type View3d, WALK_END } from './sceneState';
import { siteState } from './siteState';

const steel7 = sceneState({ floors: 7, system: 'steel', footprintM2: 329, plotM2: 548 });
const cast8 = sceneState({ floors: 8, system: 'cast', footprintM2: 288, plotM2: 479 });

function region(): HTMLElement {
  document.body.innerHTML = '<section data-region="view3d"></section>';
  return document.querySelector<HTMLElement>('[data-region="view3d"]')!;
}

function fakeView() {
  const view = { update: vi.fn<(s: SceneState) => void>(), setActive: vi.fn(), dispose: vi.fn() };
  return view;
}

const flush = () => new Promise(r => setTimeout(r, 0));

describe('3D card (story 2.4)', () => {
  it('View3d is update, setActive and dispose, plus the optional walking calls (AD-15, amended for story 4.12)', () => {
    expectTypeOf<keyof View3d>().toEqualTypeOf<
      | 'update'
      | 'setActive'
      | 'dispose'
      | 'canWalk'
      // R3 follow-up F15: walking off only because of the low quality step.
      | 'walkBlocked'
      | 'walk'
      | 'key'
      | 'look'
      // R1 follow-up F4: moving the overview and naming what is clicked.
      | 'canOrbit'
      | 'orbit'
      | 'zoom'
      | 'orbitKey'
      | 'resetView'
      | 'viewMoved'
      | 'pick'
      | 'cycle'
      | 'showLabel'
    >();
  });

  it('with WebGL: skeleton first, then the 3D view gets the latest state', async () => {
    const el = region();
    const view = fakeView();
    let resolve!: (v: View3d) => void;
    const factory: View3dFactory = () => new Promise(r => (resolve = r));
    const card = mountViewCard(el, steel7, factory, true);
    expect(el.textContent).toContain(LOADING);
    card.update(cast8); // arrives while loading: the later state wins
    resolve(view);
    await flush();
    expect(view.update).toHaveBeenLastCalledWith(cast8);
    expect(el.querySelector('.view-stage')?.getAttribute('data-mode')).toBe('3d');
    expect(el.textContent).not.toContain(LOADING);
  });

  it('the host that holds the canvas survives an update', async () => {
    const el = region();
    const view = fakeView();
    const factoryWithView: View3dFactory = host => {
      host.append(document.createElement('canvas'));
      return Promise.resolve(view);
    };
    const card = mountViewCard(el, steel7, factoryWithView, true);
    await flush();
    const host = el.querySelector('[data-region="view3d-host"]');
    card.update(cast8);
    // A later state reaches the live 3D view, not only the text.
    expect(view.update).toHaveBeenLastCalledWith(cast8);
    expect(el.querySelector('[data-region="view3d-host"]')).toBe(host);
    expect(host?.querySelector('canvas')).not.toBeNull();
  });

  it('without WebGL: the drawing and the visible text, and the factory is never called', () => {
    const el = region();
    const factory = vi.fn<View3dFactory>();
    mountViewCard(el, steel7, factory, false);
    expect(factory).not.toHaveBeenCalled();
    expect(el.querySelector('.view-fallback svg')).not.toBeNull();
    expect(el.textContent).toContain(FALLBACK_NOTE);
    expect(el.querySelector('.view-text')?.classList.contains('visually-hidden')).toBe(false);
  });

  it('when three fails to load: the drawing replaces the skeleton, and the frame keeps working', async () => {
    const el = region();
    mountViewCard(el, steel7, () => Promise.reject(new Error('no three')), true);
    await flush();
    expect(el.querySelector('.view-stage')?.getAttribute('data-mode')).toBe('fallback');
    expect(el.querySelector('.view-fallback')).not.toBeNull();
    // The text becomes visible with the drawing, so the status is not left to the picture.
    expect(el.querySelector('.view-text')?.classList.contains('visually-hidden')).toBe(false);
  });

  it('over the limit: the badge and the text say so, not only the colour', () => {
    const el = region();
    mountViewCard(el, cast8, undefined, false);
    expect(el.querySelector('.badge-bad')?.textContent).toBe(OVER_LIMIT_BADGE);
    expect(el.querySelector('.view-text')?.textContent).toMatch(/1 etasje over grensen\./);
    expect(elevationSvg(cast8).match(/elev-over/g)?.length).toBe(2); // the top floor and the limit line
  });

  it('the empty site before a concept is chosen', () => {
    const el = region();
    mountViewCard(el, sceneState(null), undefined, false);
    expect(el.querySelector('.view-title')?.textContent).toBe('Tom tomt');
    // Decision 5's text, with nb-NO's no-break space as the thousands separator.
    expect(el.querySelector('.view-text')?.textContent).toBe(
      'Tom tomt på 2 000 m² i et bykvartal ved en gate. Høydegrense 28 m.',
    );
  });
});

describe('3D card teardown and failures (story 2.4)', () => {
  it('dispose frees the view; a view that arrives after dispose is freed at once', async () => {
    const el = region();
    const first = fakeView();
    const card = mountViewCard(el, steel7, () => Promise.resolve(first), true);
    await flush();
    card.dispose();
    expect(first.dispose).toHaveBeenCalled();

    const late = fakeView();
    let resolve!: (v: View3d) => void;
    const card2 = mountViewCard(region(), steel7, () => new Promise(r => (resolve = r)), true);
    card2.dispose();
    resolve(late);
    await flush();
    expect(late.dispose).toHaveBeenCalled();
    expect(late.update).not.toHaveBeenCalled();
  });

  it('a view whose first update throws is freed, and the drawing shows', async () => {
    const el = region();
    const broken = fakeView();
    broken.update.mockImplementation(() => {
      throw new Error('broken scene');
    });
    mountViewCard(el, steel7, () => Promise.resolve(broken), true);
    await flush();
    expect(broken.dispose).toHaveBeenCalled();
    expect(el.querySelector('.view-stage')?.getAttribute('data-mode')).toBe('fallback');
  });
});

describe('the drawing of the outline (story 2.14)', () => {
  it('draws outline floors without fill, and material floors as before', () => {
    const facts = { floors: 5, system: 'cast', footprintM2: 460, plotM2: 767 } as const;
    expect(elevationSvg(sceneState({ ...facts, look: 'outline' })).match(/elev-floor elev-outline/g)).toHaveLength(5);
    expect(elevationSvg(sceneState(facts))).not.toContain('elev-outline');
  });
});

describe('the call-out on the card (story 4.11 part B)', () => {
  const callOut = { who: 'Graveren', line: 'Stopp. Her ligger det gamle murrester i grunnen.', at: 'pit' as const };
  const waiting = sceneState({ floors: 7, system: 'steel', footprintM2: 329, plotM2: 548, callOut });
  const status = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-part="callout"]')!;

  it('the status line reads "who: line" while the run waits, and is empty after the decision', () => {
    const el = region();
    const card = mountViewCard(el, steel7, undefined, false);
    expect(status(el).getAttribute('role')).toBe('status');
    expect(status(el).textContent).toBe('');
    card.update(waiting);
    expect(status(el).textContent).toBe('Graveren: Stopp. Her ligger det gamle murrester i grunnen.');
    card.update(steel7);
    expect(status(el).textContent).toBe('');
  });

  it('in the drawing the bubble shows at the top left, hidden from screen readers', () => {
    const el = region();
    mountViewCard(el, waiting, undefined, false);
    const bubble = el.querySelector<HTMLElement>('.scene-bubble-fixed')!;
    expect(bubble.getAttribute('aria-hidden')).toBe('true');
    expect(bubble.textContent).toContain('murrester');
  });

  it('with the 3D view the card draws no bubble of its own (the view does)', async () => {
    const el = region();
    mountViewCard(el, waiting, () => Promise.resolve(fakeView()), true);
    await flush();
    expect(el.querySelector('.scene-bubble-fixed')).toBeNull();
    expect(status(el).textContent).toContain('Graveren');
  });
});

describe('story 4.12 walking on the site and the meetings in the hut', () => {
  /** A fake view that can walk while `allowed` says so. */
  function walkingView(allowed = true) {
    let on = false;
    return {
      ...fakeView(),
      canWalk: vi.fn(() => allowed),
      walk: vi.fn((want: boolean) => {
        on = want && allowed;
        return on;
      }),
      key: vi.fn<(code: string, down: boolean) => void>(),
      look: vi.fn<(dx: number, dy: number) => void>(),
    };
  }
  /** The card inside a frame, so the frame's walking class can be seen. */
  function framed(): HTMLElement {
    document.body.innerHTML = '<div class="app-frame"><section data-region="view3d"></section></div>';
    return document.querySelector<HTMLElement>('[data-region="view3d"]')!;
  }
  const part = (el: HTMLElement, name: string) => el.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
  const keydown = (target: HTMLElement, code: string, key = code) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true, cancelable: true }));

  it('shows the button only where the view can walk, and never in the drawing', async () => {
    const el = framed();
    const view = walkingView(false);
    const card = mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    expect(part(el, 'walk').hidden).toBe(true);
    const drawn = framed();
    mountViewCard(drawn, steel7, undefined, false);
    expect(part(drawn, 'walk').hidden).toBe(true);
    card.dispose();
  });

  it('the button starts walking: the frame gives the card the main area and the stage takes focus and keys', async () => {
    const el = framed();
    const view = walkingView();
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    const button = part(el, 'walk-toggle');
    expect(part(el, 'walk').hidden).toBe(false);
    button.click();
    expect(view.walk).toHaveBeenLastCalledWith(true);
    expect(document.querySelector('.app-frame')?.classList.contains('is-walking')).toBe(true);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(part(el, 'walk-help').hidden).toBe(false);
    const stage = el.querySelector<HTMLElement>('.view-stage')!;
    expect(document.activeElement).toBe(stage);
    // Movement keys go to the view and do not scroll; Space is left for the app's pause.
    expect(keydown(stage, 'KeyW', 'w')).toBe(false);
    expect(view.key).toHaveBeenLastCalledWith('KeyW', true);
    expect(keydown(stage, 'Space', ' ')).toBe(true);
    stage.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }));
    expect(view.key).toHaveBeenLastCalledWith('KeyW', false);
  });

  it('the large button on the view also starts walking, and hides while walking; the bar button stays', async () => {
    const el = framed();
    const view = walkingView();
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    const cta = part(el, 'walk-cta');
    expect(cta.hidden).toBe(false);
    expect(cta.textContent).toContain('Gå rundt på byggeplassen');
    // A pointer shortcut only: out of the accessibility tree and the Tab order, so assistive tech hears one
    // walk button, the bar's.
    expect(cta.getAttribute('aria-hidden')).toBe('true');
    expect(cta.tabIndex).toBe(-1);
    expect(part(el, 'walk-toggle').hidden).toBe(false);
    expect(part(el, 'walk-toggle').getAttribute('aria-hidden')).toBeNull();
    cta.click();
    expect(view.walk).toHaveBeenLastCalledWith(true);
    expect(cta.hidden).toBe(true);
    expect(part(el, 'walk-toggle').getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(el.querySelector('.view-stage'));
    keydown(el.querySelector<HTMLElement>('.view-stage')!, 'Escape');
    expect(cta.hidden).toBe(false);
  });

  it('the large button is gone where walking cannot start', async () => {
    const el = framed();
    const view = walkingView();
    view.canWalk.mockReturnValue(false);
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    expect(part(el, 'walk-cta').hidden).toBe(true);
  });

  // R3 follow-up F15 (Trond, 2026-12-14): on the low quality step the buttons vanished without a word.
  it('F15: on the low step both walk buttons show disabled, with the reason, and a click does nothing', async () => {
    const el = framed();
    const view = { ...walkingView(false), walkBlocked: vi.fn(() => true) };
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    const why = part(el, 'walk-blocked');
    expect(part(el, 'walk').hidden).toBe(false);
    expect(why.hidden).toBe(false);
    expect(why.textContent).toBe(WALK.blocked);
    for (const name of ['walk-cta', 'walk-toggle']) {
      const button = part(el, name);
      expect(button.hidden, name).toBe(false);
      expect(button.getAttribute('aria-disabled'), name).toBe('true');
      expect(button.getAttribute('aria-describedby'), name).toBe(why.id);
      // Still a real, focusable button: the reason can be reached and read.
      expect((button as HTMLButtonElement).disabled, name).toBe(false);
      button.click();
    }
    expect(view.walk).not.toHaveBeenCalled();
    expect(document.querySelector('.app-frame')?.classList.contains('is-walking')).toBe(false);
  });

  it('F15: the buttons are enabled again when walking can start, and gone where the site is closed', async () => {
    const el = framed();
    const base = walkingView();
    const view = { ...base, walkBlocked: vi.fn(() => true) };
    view.canWalk.mockReturnValue(false);
    const card = mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    expect(part(el, 'walk-cta').getAttribute('aria-disabled')).toBe('true');
    // Walking can start: no trace of the disabled state is left.
    view.canWalk.mockReturnValue(true);
    view.walkBlocked.mockReturnValue(false);
    card.update(steel7);
    for (const name of ['walk-cta', 'walk-toggle']) {
      const button = part(el, name);
      expect(button.hidden, name).toBe(false);
      for (const a of ['aria-disabled', 'aria-describedby']) expect(button.hasAttribute(a), name + a).toBe(false);
    }
    expect(part(el, 'walk-blocked').hidden).toBe(true);
    // The site closed (stage 1, the permit phase, stage 3): no button at all, as before.
    view.canWalk.mockReturnValue(false);
    card.update(steel7);
    expect(part(el, 'walk-cta').hidden).toBe(true);
    expect(part(el, 'walk-toggle').hidden).toBe(true);
    expect(part(el, 'walk').hidden).toBe(true);
  });

  it('F15: the quality drops while walking: the walk ends, and the button stays, disabled', async () => {
    const el = framed();
    const view = { ...walkingView(), walkBlocked: vi.fn(() => false) };
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    part(el, 'walk-toggle').click();
    view.canWalk.mockReturnValue(false);
    view.walkBlocked.mockReturnValue(true);
    el.querySelector('[data-region="view3d-host"]')!.dispatchEvent(new CustomEvent(WALK_END));
    expect(document.querySelector('.app-frame')?.classList.contains('is-walking')).toBe(false);
    expect(part(el, 'walk-toggle').hidden).toBe(false);
    expect(part(el, 'walk-toggle').getAttribute('aria-disabled')).toBe('true');
    expect(part(el, 'walk-cta').getAttribute('aria-disabled')).toBe('true');
    expect(part(el, 'walk-blocked').hidden).toBe(false);
  });

  it('Esc returns to the overview and focus goes back to the button', async () => {
    const el = framed();
    const view = walkingView();
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    part(el, 'walk-toggle').click();
    keydown(el.querySelector<HTMLElement>('.view-stage')!, 'Escape');
    expect(view.walk).toHaveBeenLastCalledWith(false);
    expect(document.querySelector('.app-frame')?.classList.contains('is-walking')).toBe(false);
    expect(document.activeElement).toBe(part(el, 'walk-toggle'));
    expect(part(el, 'walk-toggle').getAttribute('aria-pressed')).toBe('false');
  });

  it('when the view ends walking by itself, the card goes back without asking it again', async () => {
    const el = framed();
    const view = walkingView();
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    part(el, 'walk-toggle').click();
    view.walk.mockClear();
    view.canWalk.mockReturnValue(false);
    el.querySelector('[data-region="view3d-host"]')!.dispatchEvent(new CustomEvent(WALK_END));
    expect(view.walk).not.toHaveBeenCalled();
    expect(document.querySelector('.app-frame')?.classList.contains('is-walking')).toBe(false);
    expect(part(el, 'walk').hidden).toBe(true);
  });

  it('a drag while walking looks around', async () => {
    const el = framed();
    const view = walkingView();
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    part(el, 'walk-toggle').click();
    const stage = el.querySelector<HTMLElement>('.view-stage')!;
    const pointer = (type: string, x: number) =>
      stage.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: 10, bubbles: true }));
    pointer('pointerdown', 100);
    pointer('pointermove', 130);
    expect(view.look).toHaveBeenLastCalledWith(30, 0);
  });

  describe('a drag never gets stuck', () => {
    async function walkingStage() {
      const el = framed();
      const view = walkingView();
      mountViewCard(el, steel7, () => Promise.resolve(view), true);
      await flush();
      part(el, 'walk-toggle').click();
      const stage = el.querySelector<HTMLElement>('.view-stage')!;
      const pointer = (type: string, x: number, init: MouseEventInit = {}, pointerType?: string) => {
        const e = new MouseEvent(type, { clientX: x, clientY: 10, bubbles: true, ...init });
        if (pointerType) Object.defineProperty(e, 'pointerType', { value: pointerType });
        stage.dispatchEvent(e);
      };
      return { view, stage, pointer };
    }

    it('a right click does not start looking around', async () => {
      const { view, pointer } = await walkingStage();
      pointer('pointerdown', 100, { button: 2 });
      pointer('pointermove', 130);
      expect(view.look).not.toHaveBeenCalled();
    });

    it('a lost pointer capture ends the drag', async () => {
      const { view, stage, pointer } = await walkingStage();
      pointer('pointerdown', 100);
      stage.dispatchEvent(new Event('lostpointercapture'));
      pointer('pointermove', 130);
      expect(view.look).not.toHaveBeenCalled();
    });

    it('a mouse moving with no button held ends the drag', async () => {
      const { view, pointer } = await walkingStage();
      pointer('pointerdown', 100);
      pointer('pointermove', 130, { buttons: 0 }, 'mouse');
      pointer('pointermove', 160, { buttons: 1 }, 'mouse');
      expect(view.look).not.toHaveBeenCalled();
    });
  });

  describe('focus that falls to body while walking', () => {
    /** The app's layout: a form column with a decision button, and the card. */
    async function walkingInApp() {
      document.body.innerHTML =
        '<div class="app-frame"><section data-region="form"><button type="button">Velg</button></section><section data-region="view3d"></section></div>';
      const el = document.querySelector<HTMLElement>('[data-region="view3d"]')!;
      const card = mountViewCard(el, steel7, () => Promise.resolve(walkingView()), true);
      await flush();
      part(el, 'walk-toggle').click();
      const stage = el.querySelector<HTMLElement>('.view-stage')!;
      const form = document.querySelector<HTMLElement>('[data-region="form"]')!;
      return { card, stage, form, decide: form.querySelector('button')! };
    }

    it('goes back to the stage when the app replaces the form after updating the card', async () => {
      const { card, stage, form, decide } = await walkingInApp();
      decide.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      decide.focus();
      // The app's order: the card first, then the form (whose new title sits in the hidden column).
      card.update(cast8);
      form.innerHTML = '';
      expect(document.activeElement).toBe(document.body);
      await flush();
      expect(document.activeElement).toBe(stage);
    });

    it('stays where the student put it after a click on an empty spot', async () => {
      const { card, stage } = await walkingInApp();
      document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      stage.blur();
      card.update(cast8);
      await flush();
      expect(document.activeElement).toBe(document.body);
    });
  });

  it('in the meetings the text alternative says the card shows the hut', () => {
    const el = framed();
    mountViewCard(el, inHut(steel7), undefined, false);
    expect(part(el, 'text').textContent).toContain(WALK.hut);
    const plain = framed();
    mountViewCard(plain, steel7, undefined, false);
    expect(part(plain, 'text').textContent).not.toContain(WALK.hut);
  });

  it('the hut line follows updates: added in a meeting, gone after it', async () => {
    const el = framed();
    const card = mountViewCard(el, steel7, undefined, false);
    card.update(inHut(steel7));
    expect(part(el, 'text').textContent).toContain(WALK.hut);
    card.update(steel7);
    expect(part(el, 'text').textContent).not.toContain(WALK.hut);
  });

  it('the button shows in the same update that opens the site: the view sees the state before the card asks', async () => {
    const el = framed();
    let last: SceneState | null = null;
    const view = {
      ...walkingView(),
      update: vi.fn((s: SceneState) => {
        last = s;
      }),
      canWalk: vi.fn(() => last === cast8),
    };
    const card = mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    expect(part(el, 'walk').hidden).toBe(true);
    card.update(cast8);
    expect(part(el, 'walk').hidden).toBe(false);
  });

  it('leaving the stage lets go of every held key', async () => {
    const el = framed();
    const view = walkingView();
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    part(el, 'walk-toggle').click();
    const stage = el.querySelector<HTMLElement>('.view-stage')!;
    keydown(stage, 'KeyW', 'w');
    stage.dispatchEvent(new FocusEvent('blur'));
    expect(view.key).toHaveBeenCalledWith('KeyW', false);
  });

  it('a shortcut with Ctrl, Alt or Cmd is left to the browser and lets go of held keys', async () => {
    const el = framed();
    const view = walkingView();
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    part(el, 'walk-toggle').click();
    const stage = el.querySelector<HTMLElement>('.view-stage')!;
    const e = new KeyboardEvent('keydown', { code: 'KeyW', key: 'w', ctrlKey: true, bubbles: true, cancelable: true });
    expect(stage.dispatchEvent(e)).toBe(true);
    expect(view.key).not.toHaveBeenCalledWith('KeyW', true);
  });

  it('when walking ends by itself and the button is gone, focus goes to the open step title, and the reason is read', async () => {
    document.body.innerHTML =
      '<div class="app-frame"><section data-region="form"><h2 class="step-title" tabindex="-1">Uke 12</h2></section><section data-region="view3d"></section></div>';
    const el = document.querySelector<HTMLElement>('[data-region="view3d"]')!;
    const view = walkingView();
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    part(el, 'walk-toggle').click();
    view.canWalk.mockReturnValue(false);
    el.querySelector('[data-region="view3d-host"]')!.dispatchEvent(new CustomEvent(WALK_END));
    expect(document.activeElement?.textContent).toBe('Uke 12');
    expect(part(el, 'walk-status').textContent).toBe(WALK.ended);
  });

  it('when the run reaches stage 3 and the app then replaces the form, focus lands on the new title, not on body', async () => {
    document.body.innerHTML =
      '<div class="app-frame"><section data-region="form"><h2 class="step-title" tabindex="-1">Uke 66</h2></section><section data-region="view3d"></section></div>';
    const el = document.querySelector<HTMLElement>('[data-region="view3d"]')!;
    const form = document.querySelector<HTMLElement>('[data-region="form"]')!;
    const view = walkingView();
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    part(el, 'walk-toggle').click();
    view.canWalk.mockReturnValue(false);
    // The app's order in renderRun: the card first (the view ends walking), then the debrief replaces the form.
    el.querySelector('[data-region="view3d-host"]')!.dispatchEvent(new CustomEvent(WALK_END));
    form.innerHTML = '<h2 class="debrief-title" tabindex="-1">Resultat</h2>';
    expect(document.activeElement).toBe(document.body);
    await flush();
    expect(document.activeElement?.textContent).toBe('Resultat');
  });

  it('a focus the app has already placed after walking ends is left where it is', async () => {
    document.body.innerHTML =
      '<div class="app-frame"><section data-region="form"><h2 class="step-title" tabindex="-1">Uke 66</h2><button type="button">Neste</button></section><section data-region="view3d"></section></div>';
    const el = document.querySelector<HTMLElement>('[data-region="view3d"]')!;
    const view = walkingView();
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    part(el, 'walk-toggle').click();
    view.canWalk.mockReturnValue(false);
    el.querySelector('[data-region="view3d-host"]')!.dispatchEvent(new CustomEvent(WALK_END));
    document.querySelector<HTMLElement>('[data-region="form"] button')!.focus();
    await flush();
    expect(document.activeElement?.textContent).toBe('Neste');
  });

  it('a quality drop while not walking hides the button at once', async () => {
    const el = framed();
    const view = walkingView();
    mountViewCard(el, steel7, () => Promise.resolve(view), true);
    await flush();
    expect(part(el, 'walk').hidden).toBe(false);
    view.canWalk.mockReturnValue(false);
    el.querySelector('[data-region="view3d-host"]')!.dispatchEvent(new CustomEvent(WALK_END));
    expect(part(el, 'walk').hidden).toBe(true);
  });
});

describe('R1 follow-ups F3 and F4: following and moving the overview during the run (Trond, 2026-12-11)', () => {
  const progress = {
    week: 34,
    step: 'frame',
    percent: 60,
    ground: 'foundation',
    skeleton: 5,
    closed: 0,
    lit: 0,
    event: null,
  } as const;
  const run = sceneState({
    floors: 7,
    system: 'steel',
    footprintM2: 329,
    plotM2: 548,
    progress,
    site: siteState(progress, 0, true),
  });
  const part = (el: HTMLElement, name: string) => el.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
  /** A fake view that can move its overview and names the crane at any point. */
  function orbitView(allowed = true) {
    return {
      ...fakeView(),
      canWalk: vi.fn(() => false),
      canOrbit: vi.fn(() => allowed),
      orbit: vi.fn<(dx: number, dy: number) => void>(),
      zoom: vi.fn<(deltaY: number, factor?: number) => void>(),
      orbitKey: vi.fn((key: string) => key.startsWith('Arrow')),
      resetView: vi.fn(),
      pick: vi.fn((): PickKind | null => 'crane'),
      cycle: vi.fn((): PickKind | null => 'building'),
      showLabel: vi.fn<(html: string | null) => void>(),
    };
  }
  async function mounted(allowed = true) {
    document.body.innerHTML = '<div class="app-frame"><section data-region="view3d"></section></div>';
    const el = document.querySelector<HTMLElement>('[data-region="view3d"]')!;
    const view = orbitView(allowed);
    const card = mountViewCard(el, run, () => Promise.resolve(view), true);
    await flush();
    const stage = el.querySelector<HTMLElement>('.view-stage')!;
    const pointer = (type: string, x: number, y = 10) =>
      stage.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, bubbles: true }));
    const keydown = (key: string) =>
      stage.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    return { el, view, card, stage, pointer, keydown };
  }

  it('the caption names the week, the part, the machines and the workers; hidden from screen readers', async () => {
    const { el, card } = await mounted();
    const caption = part(el, 'caption');
    expect(caption.hidden).toBe(false);
    expect(caption.getAttribute('aria-hidden')).toBe('true');
    expect(caption.textContent).toContain('Uke 34 · Råbygg 60 %');
    expect(caption.textContent).toContain('Tårnkran og betongpumpe');
    // The same words reach screen readers through the text alternative.
    expect(part(el, 'text').textContent).toContain('Uke 34: råbygget er 60 % ferdig');
    card.update(steel7);
    expect(part(el, 'caption').hidden).toBe(true);
  });

  it('the caption also shows in the drawing, without the controls', () => {
    const el = region();
    mountViewCard(el, run, undefined, false);
    expect(part(el, 'caption').hidden).toBe(false);
    expect(part(el, 'walk').hidden).toBe(true);
    expect(el.querySelector('.view-stage')?.hasAttribute('tabindex')).toBe(false);
  });

  it('in the overview the stage is a focusable group described by the help, with a reset button', async () => {
    const { el, stage } = await mounted();
    expect(part(el, 'walk').hidden).toBe(false);
    expect(part(el, 'walk-toggle').hidden).toBe(true);
    expect(part(el, 'view-reset').hidden).toBe(false);
    expect(part(el, 'view-help').textContent).toBe(VIEW.help);
    expect(stage.tabIndex).toBe(0);
    expect(stage.getAttribute('role')).toBe('group');
    expect(stage.getAttribute('aria-label')).toBe(VIEW.stage);
    expect(stage.getAttribute('aria-describedby')).toBe(part(el, 'view-help').id);
  });

  it('a drag turns the view; a click without a drag names what is under it, in the status line', async () => {
    const { el, view, pointer } = await mounted();
    pointer('pointerdown', 100);
    pointer('pointermove', 140);
    pointer('pointerup', 140);
    expect(view.orbit).toHaveBeenLastCalledWith(40, 0);
    expect(view.pick).not.toHaveBeenCalled();
    pointer('pointerdown', 200, 30);
    pointer('pointerup', 201, 30);
    expect(view.pick).toHaveBeenCalledTimes(1);
    expect(view.showLabel).toHaveBeenLastCalledWith(expect.stringContaining('Tårnkran'));
    expect(part(el, 'pick-status').textContent).toMatch(/^Tårnkran: Løfter/);
    // A click on nothing hides it again.
    view.pick.mockReturnValue(null);
    pointer('pointerdown', 10, 10);
    pointer('pointerup', 10, 10);
    expect(view.showLabel).toHaveBeenLastCalledWith(null);
    expect(part(el, 'pick-status').textContent).toBe('');
  });

  it('the wheel zooms instead of scrolling the page', async () => {
    const { view, stage } = await mounted();
    const wheel = new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true });
    stage.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    expect(view.zoom).toHaveBeenLastCalledWith(100);
  });

  it('the keys: arrows go to the view, Enter names the next thing, Esc hides it, and Space is left to the app', async () => {
    const { el, view, keydown } = await mounted();
    expect(keydown('ArrowLeft')).toBe(false);
    expect(view.orbitKey).toHaveBeenLastCalledWith('ArrowLeft');
    expect(keydown(' ')).toBe(true);
    expect(keydown('Enter')).toBe(false);
    expect(view.cycle).toHaveBeenCalledTimes(1);
    expect(part(el, 'pick-status').textContent).toMatch(/^Bygget: 5 av 7 etasjer reist/);
    expect(keydown('Escape')).toBe(false);
    expect(part(el, 'pick-status').textContent).toBe('');
    // With no label, Esc is not the view's.
    expect(keydown('Escape')).toBe(true);
  });

  it('the reset button sends the view back to the sway and says so', async () => {
    const { el, view } = await mounted();
    part(el, 'view-reset').click();
    expect(view.resetView).toHaveBeenCalled();
    expect(part(el, 'walk-status').textContent).toBe(VIEW.wasReset);
  });

  it('a label follows the week, and goes when the overview cannot move (stage 3)', async () => {
    const { el, view, card, keydown } = await mounted();
    keydown('Enter');
    const later = sceneState({
      floors: 7,
      system: 'steel',
      footprintM2: 329,
      plotM2: 548,
      progress: { ...progress, skeleton: 6 },
      site: siteState({ ...progress, skeleton: 6 }, 0, true),
    });
    card.update(later);
    expect(view.showLabel).toHaveBeenLastCalledWith(expect.stringContaining('6 av 7'));
    view.canOrbit.mockReturnValue(false);
    card.update(steel7);
    expect(view.showLabel).toHaveBeenLastCalledWith(null);
    expect(part(el, 'view-reset').hidden).toBe(true);
    expect(el.querySelector('.view-stage')?.hasAttribute('tabindex')).toBe(false);
  });

  it('when the view cannot move the overview, the stage takes no keys and no drag', async () => {
    const { view, stage, pointer, keydown } = await mounted(false);
    expect(stage.hasAttribute('tabindex')).toBe(false);
    pointer('pointerdown', 100);
    pointer('pointermove', 140);
    keydown('ArrowLeft');
    expect(view.orbit).not.toHaveBeenCalled();
    expect(view.orbitKey).not.toHaveBeenCalled();
  });
});
