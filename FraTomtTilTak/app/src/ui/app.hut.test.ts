// @vitest-environment jsdom
// Story 4.12: the meetings are held in the site hut. The 3D card is given `place: 'hut'` in Oppdrag, Legg frem
// and stage 3, and not on the other steps or in stage 2 (the student may walk the site there).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { change, fakeClock, mount, q, settle, slide } from '../../test/flowHarness';
import { PARTS } from '../engine/concept';
import { knownRisks } from '../engine/risks';
import type { SceneState, View3d } from './scene/sceneState';

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('story 4.12 the meetings in the hut', () => {
  it('the card shows the hut in Oppdrag, Legg frem and stage 3, and the site elsewhere', async () => {
    // jsdom has no WebGL: pretend it does, so the card asks the fake view for every state.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      getExtension: () => null,
    } as unknown as RenderingContext);
    const view: View3d = { update: vi.fn(), setActive: vi.fn(), dispose: vi.fn() };
    const clock = fakeClock();
    const root = mount({ now: () => 0, seed: () => 115, clock, view3d: () => Promise.resolve(view) }, 115);
    const place = () => (vi.mocked(view.update).mock.calls.at(-1)?.[0] as SceneState | undefined)?.place;

    q(root, '[data-action="start"]').click();
    await settle();
    expect(place()).toBe('hut');
    q(root, '[data-action="meetingSkip"]').click();
    slide(root, 7);
    change(q<HTMLInputElement>(root, 'input[data-input="system"][value="steel"]'));
    expect(place()).toBeUndefined();
    q(root, '[data-action="conceptNext"]').click();
    // The permit estimate is at least 12 weeks (simulation rules §1.1); 8 for the rest.
    for (const part of PARTS) change(q<HTMLInputElement>(root, `#duration-${part}`), part === 'permit' ? '12' : '8');
    expect(place()).toBeUndefined();
    q(root, '[data-action="scheduleNext"]').click();
    expect(place()).toBeUndefined();
    for (const cr of knownRisks({ floors: 7, system: 'steel' }))
      change(q<HTMLInputElement>(root, `input[data-risk="${cr.risk.id}"][value="accept"]`));
    change(q<HTMLInputElement>(root, '#reserve-weeks'), '4');
    change(q<HTMLInputElement>(root, '#reserve-cost'), '3');
    q(root, '[data-action="riskNext"]').click();
    expect(place()).toBe('hut');
    // Back from Legg frem to Risiko by the rail: the card leaves the hut, and comes back to it with Legg frem.
    q(root, '[data-action="step"][data-step="risiko"]').click();
    expect(root.querySelector('[data-action="riskNext"]')).not.toBeNull();
    expect(place()).toBeUndefined();
    q(root, '[data-action="riskNext"]').click();
    expect(place()).toBe('hut');
    q(root, '[data-action="approve"]').click();
    q(root, '[data-action="confirmApprove"]').click();
    q(root, '[data-action="startRun"]').click();
    expect(place()).toBeUndefined();
    // Play to stage 3, deciding each event with its first option.
    for (let i = 0; i < 30 && !root.querySelector('.debrief-section'); i++) {
      if (!root.querySelector('.event-card')) root.querySelector<HTMLElement>('[data-action="skipToEvent"]')?.click();
      const option = root.querySelector<HTMLInputElement>('input[data-input="eventOption"]');
      if (option) {
        change(option);
        q(root, '[data-action="confirmChoice"]').click();
        root.querySelector<HTMLElement>('[data-action="continueRun"]')?.click();
      }
      clock.tick(400);
    }
    expect(root.querySelector('.debrief-section')).not.toBeNull();
    expect(place()).toBe('hut');
  });
});
