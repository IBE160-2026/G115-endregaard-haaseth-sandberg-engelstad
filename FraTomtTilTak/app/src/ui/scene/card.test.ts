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
    const factory: View3dFactory = host => {
      host.append(document.createElement('canvas'));
      return Promise.resolve(fakeView());
    };
    const card = mountViewCard(el, steel7, factory, true);
    await flush();
    const host = el.querySelector('[data-region="view3d-host"]');
    card.update(cast8);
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
    expect(el.querySelector('.view-text')?.textContent).toMatch(/^Tom tomt på 2.000 m²\. Høydegrense 28 m\.$/);
  });
});
