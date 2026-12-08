// @vitest-environment jsdom
// The prototype's palette draws its signboard on a canvas, so the site builds in jsdom (no WebGL needed).
import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createSite, SITE_PARTS, trucksFor } from './site';
import type { BuildProgress } from './sceneState';
import { siteState } from './siteState';

const progress = (step: BuildProgress['step'], skeleton = 0): BuildProgress => ({
  week: 20,
  step,
  percent: 50,
  ground: 'foundation',
  skeleton,
  closed: 0,
  lit: 0,
  event: null,
});

/** The site's groups: crane and excavator by their place in the group, the workers as the last child. */
function drawn(step: BuildProgress['step'], hired = 0, perFigure = 1, skeleton = 3) {
  const site = createSite({ floors: 7, system: 'steel' });
  const p = progress(step, skeleton);
  site.set(siteState(p, hired, false), p, perFigure);
  const part = (name: string) => site.group.getObjectByName(name) as THREE.Group;
  const [crane, excavator, people] = [part(SITE_PARTS.crane), part(SITE_PARTS.excavator), part(SITE_PARTS.workers)];
  const out = {
    open: part(SITE_PARTS.plot).visible,
    crane: crane.visible,
    excavator: excavator.visible,
    figures: people.children.length,
  };
  site.dispose();
  return out;
}

describe('the site in the 3D card, without WebGL (story 4.11)', () => {
  it('each part shows its objects: excavator in groundworks, crane in frame and envelope, none in fit-out', () => {
    expect(drawn('ground')).toMatchObject({ open: true, excavator: true, crane: false });
    expect(drawn('frame')).toMatchObject({ open: true, excavator: false, crane: true });
    expect(drawn('envelope')).toMatchObject({ crane: true });
    expect(drawn('interior')).toMatchObject({ open: true, crane: false, excavator: false });
    expect(drawn('finished').open).toBe(false);
  });

  it('one figure per worker, or one per 4 on the low steps', () => {
    expect(drawn('frame', 12).figures).toBe(36);
    expect(drawn('frame', 12, 4).figures).toBe(9);
  });

  it('a stopped run moves nothing: animate leaves every figure where it stands', () => {
    const site = createSite({ floors: 7, system: 'steel' });
    const p = progress('frame', 3);
    site.set(siteState(p, 0, false), p, 1);
    const people = site.group.getObjectByName(SITE_PARTS.workers) as THREE.Group;
    const before = people.children.map(c => c.position.clone());
    site.animate(1);
    expect(people.children.map(c => c.position.clone())).toEqual(before);
    site.dispose();
  });

  it('hired workers leave when their part is done; with no motion they go at once', () => {
    const site = createSite({ floors: 7, system: 'steel' });
    const frame = progress('frame', 3);
    site.set(siteState(frame, 12, false), frame, 1);
    const envelope = progress('envelope', 7);
    site.set(siteState(envelope, 0, false), envelope, 1);
    expect((site.group.getObjectByName(SITE_PARTS.workers) as THREE.Group).children).toHaveLength(24);
    site.dispose();
  });

  it('while playing, new workers walk in from the gate', () => {
    const site = createSite({ floors: 7, system: 'steel' });
    const p = progress('frame', 3);
    site.set(siteState(p, 0, true), p, 1);
    const people = site.group.getObjectByName(SITE_PARTS.workers) as THREE.Group;
    const gateZ = people.children[0].position.z;
    site.animate(2);
    expect(people.children[0].position.z).not.toBe(gateZ);
    site.dispose();
  });
});

describe('who calls out an event in the card (story 4.11 part B)', () => {
  const callOut = (at: 'pit' | 'crane' | 'hut' | 'gate' | 'front') => ({ who: 'X', line: 'Y.', at });

  it('a speaker stands at the spot, arm raised, and goes when the call-out does', () => {
    const site = createSite({ floors: 7, system: 'steel' });
    const p = progress('ground');
    const speaker = () => (site.group.getObjectByName(SITE_PARTS.speaker) as THREE.Group).children;
    site.set(siteState(p, 0, false), p, 1, true, callOut('pit'));
    expect(speaker()).toHaveLength(1);
    const head = site.anchor()!;
    expect(head.y).toBeGreaterThan(1.5);
    site.set(siteState(p, 0, false), p, 1);
    expect(speaker()).toHaveLength(0);
    expect(site.anchor()).toBeNull();
    site.dispose();
  });

  it('the crane driver has no figure: the bubble points at the cab', () => {
    const site = createSite({ floors: 7, system: 'steel' });
    const p = progress('frame', 3);
    site.set(siteState(p, 0, false), p, 1, true, callOut('crane'));
    expect((site.group.getObjectByName(SITE_PARTS.speaker) as THREE.Group).children).toHaveLength(0);
    expect(site.anchor()).not.toBeNull();
    site.dispose();
  });

  it('a call-out on a closed plot (Prosjektering) shows the speaker but not the plot', () => {
    const site = createSite({ floors: 7, system: 'steel' });
    const p = progress('permit');
    site.set(siteState(p, 0, false), p, 1, true, callOut('hut'));
    expect(site.group.visible).toBe(true);
    expect(site.group.getObjectByName(SITE_PARTS.plot)!.visible).toBe(false);
    site.dispose();
  });
});

describe('story 4.11 trucks, the pump and the low step (Oskar 2026-12-08)', () => {
  const shown = (step: BuildProgress['step'], ground: BuildProgress['ground'] = 'foundation') => {
    const site = createSite({ floors: 7, system: 'steel' });
    const p = { ...progress(step, 3), ground };
    site.set(siteState(p, 0, false), p, 1);
    // A truck is "there" when its group is part of the week (it may be off the plot on its loop).
    const kids = () => site.group.getObjectByName(SITE_PARTS.plot)!.children;
    const there = (name: string) => kids().some(c => c.name === name && c.visible);
    const parked = (name: string) =>
      kids()
        .filter(c => c.name === name)
        .every(c => !c.visible);
    return { site, there, parked, pump: site.group.getObjectByName(SITE_PARTS.pump)?.visible ?? false };
  };

  it('tippers while the pit is dug, then none once the foundation is cast', () => {
    expect(trucksFor({ ...progress('ground'), ground: 'pit' })).toEqual(['dump']);
    expect(trucksFor({ ...progress('ground'), ground: 'foundation' })).toEqual([]);
    expect(shown('ground', 'foundation').parked(SITE_PARTS.tipper)).toBe(true);
  });

  it('the frame has the mixer and the pump; the envelope and fit-out the flatbed; no trucks after', () => {
    expect(trucksFor(progress('frame'))).toEqual(['mixer']);
    expect(shown('frame').pump).toBe(true);
    expect(shown('frame').parked(SITE_PARTS.flatbed)).toBe(true);
    expect(trucksFor(progress('envelope'))).toEqual(['flatbed']);
    expect(trucksFor(progress('interior'))).toEqual(['flatbed']);
    expect(shown('envelope').pump).toBe(false);
    expect(shown('envelope').parked(SITE_PARTS.mixer)).toBe(true);
    expect(trucksFor(progress('handover'))).toEqual([]);
    expect(trucksFor(progress('finished'))).toEqual([]);
  });

  it('on the low step (no motion) a hire stands on its spot at once instead of waiting at the gate', () => {
    const site = createSite({ floors: 7, system: 'steel' });
    const p = progress('frame', 3);
    site.set(siteState(p, 0, true), p, 1, false);
    site.set(siteState(p, 12, true), p, 1, false);
    const people = site.group.getObjectByName(SITE_PARTS.workers) as THREE.Group;
    expect(people.children).toHaveLength(36);
    // Nobody is left at the gate: every figure stands on its spot round the building or on the slab.
    const gateZ = Math.max(...people.children.map(c => c.position.z));
    const atGate = people.children.filter(c => Math.abs(c.position.z - gateZ) < 0.01 && c.position.z > 15);
    expect(atGate).toHaveLength(0);
  });
});
