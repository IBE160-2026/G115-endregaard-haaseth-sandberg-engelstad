// Story 4.12: the meetings in the site hut (Oppdrag, Legg frem and stage 3). The 3D card shows the hut's meeting
// room from inside, by the door: the prototype's hut (ui/walk/world.ts) with the client and Rådgiver seated at
// the table. Presentation only (AD-15); the meeting texts stay in the form column.
// R1 follow-up F12 (2026-12-11): in stage 3 the room takes the outcome. A bad one slumps the two (the client with
// a hand to the head), puts a falling chart in red on the wall behind them and bills on the table; a good one
// sits them up with a rising chart in green. Only block meshes and one small drawn canvas; static, so reduced
// motion and the quality steps are as before.

import * as THREE from 'three';
import type { Concept } from '../../engine/concept';
import { buildHut, createFigure, disposeGeometry, type FigureMood, Palette } from '../walk/world';
import type { SceneMood } from './sceneState';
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
  /** F12: the closing meeting's mood, or null for the room as at the start. */
  setMood(mood: SceneMood | null): void;
  dispose(): void;
}

/** The status colours used in 3D (DESIGN.md: `good-on-frame`, `bad-on-frame`), and the chart's ink. */
const GOOD = '#7fcf72';
const BAD = '#ff8a7a';
const INK = '#1d2433';

/** F12: the wall chart, a line over six columns: falling in red with a minus figure, or rising in green. */
function drawChart(canvas: HTMLCanvasElement, mood: SceneMood): void {
  const c = canvas.getContext('2d');
  if (!c) return;
  const { width: W, height: H } = canvas;
  c.fillStyle = '#f7f6f1';
  c.fillRect(0, 0, W, H);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(40, 30);
  c.lineTo(40, H - 40);
  c.lineTo(W - 30, H - 40);
  c.stroke();
  const colour = mood === 'bad' ? BAD : GOOD;
  // Bars for each column, then the line over them.
  const ys = mood === 'bad' ? [0.25, 0.3, 0.45, 0.55, 0.75, 0.85] : [0.8, 0.7, 0.62, 0.5, 0.38, 0.25];
  const step = (W - 100) / ys.length;
  c.fillStyle = colour;
  c.globalAlpha = 0.45;
  ys.forEach((y, i) => {
    const top = 30 + y * (H - 70);
    c.fillRect(60 + i * step, top, step * 0.6, H - 40 - top);
  });
  c.globalAlpha = 1;
  c.strokeStyle = mood === 'bad' ? '#b3261a' : '#2f6b26';
  c.lineWidth = 10;
  c.beginPath();
  ys.forEach((y, i) => {
    const x = 60 + i * step + step * 0.3;
    const yy = 30 + y * (H - 70);
    if (i === 0) c.moveTo(x, yy);
    else c.lineTo(x, yy);
  });
  c.stroke();
  // A big figure in the corner reads at a distance: the sign of the result.
  c.fillStyle = mood === 'bad' ? '#b3261a' : '#2f6b26';
  c.font = '700 96px Inter, system-ui, sans-serif';
  c.textAlign = 'right';
  c.fillText(mood === 'bad' ? '−' : '+', W - 40, 110);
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

  // F12: the props, made once on the first mood and shown or hidden after that.
  let props: { chart: THREE.Mesh; bills: THREE.Group; texture: THREE.CanvasTexture; canvas: HTMLCanvasElement } | null =
    null;
  const makeProps = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 320;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.5,
      emissive: 0xffffff,
      emissiveMap: texture,
      emissiveIntensity: 0.35,
    });
    // On the wall behind the two, above their heads, between them.
    const chart = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.94), material);
    chart.position.set(h.x0 + 0.04, 1.95, mid - 0.55);
    chart.rotation.y = Math.PI / 2;
    group.add(chart);
    // Bills on the table in front of them: loose sheets, one with a red stamp.
    const bills = new THREE.Group();
    const sheet = new THREE.BoxGeometry(0.3, 0.004, 0.21);
    const stampShape = new THREE.BoxGeometry(0.1, 0.002, 0.05);
    const sheets: [number, number, number][] = [
      [0.0, -0.9, 0.2],
      [0.12, -0.75, -0.35],
      [-0.05, -0.45, 0.6],
      [0.18, -0.2, -0.15],
      [0.05, 0.05, 0.4],
    ];
    sheets.forEach(([dx, dz, turn], i) => {
      const paper = new THREE.Mesh(sheet, pal.white);
      paper.position.set(h.x0 + 1.45 + dx, 0.802 + i * 0.004, mid + dz);
      paper.rotation.y = turn;
      bills.add(paper);
      if (i % 2 === 0) {
        const stamp = new THREE.Mesh(stampShape, pal.red);
        stamp.position.set(0.06, 0.003, -0.05);
        paper.add(stamp);
      }
    });
    group.add(bills);
    return { chart, bills, texture, canvas };
  };

  const setMood = (mood: SceneMood | null) => {
    const feeling: FigureMood | null = mood;
    // The client puts a hand to the head; Rådgiver only slumps.
    people.forEach((fig, i) => {
      fig.mood(feeling, i === 0);
    });
    seat();
    if (!mood) {
      if (props) props.chart.visible = props.bills.visible = false;
      return;
    }
    props ??= makeProps();
    drawChart(props.canvas, mood);
    props.texture.needsUpdate = true;
    props.chart.visible = true;
    props.bills.visible = mood === 'bad';
  };

  return {
    group,
    // Down the length of the table, aimed between the two seated people at head height.
    pose: poseLookingAt(h.x1 - 0.5, mid + 2.4, h.x0 + 0.65, 1.0, mid - 0.55),
    seat,
    setMood,
    dispose() {
      props?.texture.dispose();
      (props?.chart.material as THREE.Material | undefined)?.dispose();
      disposeGeometry(group);
      pal.dispose();
    },
  };
}
