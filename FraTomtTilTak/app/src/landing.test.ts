// @vitest-environment jsdom
// The landing page's six steps take their titles from content/parts.ts, the one source of the part names.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PART_NAME } from './content/parts';
import { PARTS } from './engine/concept';
import { mountLanding } from './landing';

describe('landing page steps', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  it('titles the six steps with PART_NAME in R6 order, each with its weeks', () => {
    // Reduced motion and no WebGL: the flat drawing, no 3D import, no animation frames.
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }));
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        unobserve() {}
      },
    );
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => {
      f(0);
      return 0;
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const root = document.createElement('div');
    document.body.append(root);

    mountLanding(root);

    const steps = [...root.querySelectorAll('.steps li')].map(li => li.children[1]);
    expect(steps.map(s => s.firstChild?.textContent)).toEqual(PARTS.map(p => PART_NAME[p]));
    expect(steps.map(s => s.querySelector('small')?.textContent)).toEqual([
      '12 uker',
      '13 uker',
      '8 uker · stål',
      '10 uker',
      '10 uker',
      '5 uker',
    ]);
  });
});
