// Story 4.12: the meetings in the site hut (Oppdrag, Legg frem and stage 3). The 3D card shows the hut's meeting
// room from inside, by the door: the prototype's hut (ui/walk/world.ts) with the client and Rådgiver seated at
// the table. Presentation only (AD-15); the meeting texts stay in the form column.

import * as THREE from 'three';
import type { Concept } from '../../engine/concept';
import { buildHut, createFigure, disposeGeometry, Palette } from '../walk/world';
import { cardLayout } from './siteState';
import { type Pose, poseLookingAt } from './walkMode';

/** Stage 0 has no concept yet: the hut stands where it would for a mid-sized building. */
export const MEETING_CONCEPT: Concept = { floors: 5, system: 'cast' };

export interface HutRoom {
  readonly group: THREE.Group;
  /** Where the camera stands: at the door end of the table, looking at the client and Rådgiver. */
  readonly pose: Pose;
  /** Poses the seated people again (after the CC0 bodies arrive, which come in their T-pose). */
  seat(): void;
  dispose(): void;
}

export function createHutRoom(concept: Concept): HutRoom {
  const l = cardLayout(concept);
  const pal = new Palette();
  const group = new THREE.Group();
  group.name = 'hut-room';
  buildHut(group, l, pal);
  // The client and Rådgiver on two of the chairs on the far side of the table (buildHut's), facing it.
  const h = l.hut;
  const mid = (h.z0 + h.z1) / 2 - 2;
  const people = (['client', 'lead'] as const).map((kind, i) => {
    const fig = createFigure(pal, kind);
    fig.sit();
    fig.group.position.set(h.x0 + 0.65, 0.05, mid - 1.1 + i * 1.1);
    fig.group.rotation.y = Math.PI / 2;
    group.add(fig.group);
    return fig;
  });
  const seat = () => {
    for (const fig of people) fig.animate(0, 0, false);
  };
  seat();
  return {
    group,
    // Down the length of the table, aimed between the two seated people at head height.
    pose: poseLookingAt(h.x1 - 0.5, mid + 2.4, h.x0 + 0.65, 1.0, mid - 0.55),
    seat,
    dispose() {
      disposeGeometry(group);
      pal.dispose();
    },
  };
}
