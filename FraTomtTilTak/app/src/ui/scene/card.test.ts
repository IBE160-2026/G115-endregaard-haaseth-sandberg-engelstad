// @vitest-environment jsdom
// The 3D card with a fake view factory (story 2.4): skeleton, 3D, fallback and update while loading.
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { FALLBACK_NOTE, LOADING, OVER_LIMIT_BADGE } from '../../content/scene';
import { elevationSvg, mountViewCard, type View3dFactory } from './card';
import { type SceneState, sceneState, type View3d } from './sceneState';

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
  it('View3d is exactly update, setActive and dispose (AD-15)', () => {
    expectTypeOf<keyof View3d>().toEqualTypeOf<'update' | 'setActive' | 'dispose'>();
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
