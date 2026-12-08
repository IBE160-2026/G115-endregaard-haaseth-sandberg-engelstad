// The 3D card (story 2.4, UX-DR22): header, badge, the 3D view (or its skeleton while it loads),
// footer, and a text alternative. When WebGL is missing or the view fails to load, a static drawing
// from the same SceneState takes its place, with the text alternative visible. All text comes from
// content/scene.ts; the 3D view arrives through a factory, so this file never loads `three`.

import {
  describeScene,
  FALLBACK_NOTE,
  LOADING,
  OVER_LIMIT_BADGE,
  type SceneText,
  sceneFooter,
  sceneHeader,
} from '../../content/scene';
import { type CallOutLine, callOutText } from '../../content/callOut';
import type { SceneState, View3d } from './sceneState';

/** Makes the 3D view in a host element; rejects if `three` or the view cannot load. */
export type View3dFactory = (host: HTMLElement) => Promise<View3d>;

const toText = (s: SceneState): SceneText =>
  s.kind === 'empty'
    ? { kind: 'empty', plotM2: s.plotM2, heightLimitM: s.heightLimitM }
    : {
        kind: 'building',
        look: s.look,
        floors: s.floors,
        system: s.system,
        footprintM2: s.footprintM2,
        plotM2: s.plotM2,
        heightM: s.heightM,
        heightLimitM: s.heightLimitM,
        floorsOverLimit: s.floorsOverLimit,
        ...(s.progress ? { progress: s.progress } : {}),
        ...(s.site?.workers ? { workers: s.site.workers } : {}),
      };

/** A side elevation of the state as SVG: floors, ground, and the dashed limit line. Decorative. */
export function elevationSvg(s: SceneState): string {
  const W = 200;
  const H = 150;
  const ground = H - 14;
  const maxHeight = Math.max(s.heightLimitM, s.kind === 'building' ? s.heightM : 0) * 1.15;
  const scale = (ground - 8) / maxHeight;
  const limitY = ground - s.heightLimitM * scale;
  const floors =
    s.kind === 'building'
      ? Array.from({ length: s.floors }, (_, f) => {
          const y = ground - (f + 1) * s.floorHeightM * scale;
          const over = f >= s.floors - s.floorsOverLimit;
          // Story 4.10: in stage 2 only the floors closed by the facade are solid; the rest show as outline.
          const open = s.look === 'outline' || (s.progress !== undefined && f >= s.progress.closed);
          const outline = open ? ' elev-outline' : '';
          const width = Math.min(120, Math.max(50, s.widthM * 3));
          return `<rect class="elev-floor${outline}${over ? ' elev-over' : ''}" x="${(W - width) / 2}" y="${y}" width="${width}" height="${s.floorHeightM * scale - 1}"/>`;
        }).join('')
      : '';
  return `<svg class="elev" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
    <rect class="elev-ground" x="0" y="${ground}" width="${W}" height="${H - ground}"/>${floors}
    <line class="elev-limit${s.kind === 'building' && s.floorsOverLimit > 0 ? ' elev-over' : ''}" x1="8" y1="${limitY}" x2="${W - 8}" y2="${limitY}"/>
  </svg>`;
}

type Mode = 'loading' | '3d' | 'fallback';

const headerHtml = (s: SceneState) => {
  const over = s.kind === 'building' && s.floorsOverLimit > 0;
  return `<h2 class="view-title">${sceneHeader(toText(s))}</h2>${over ? `<span class="badge badge-bad">${OVER_LIMIT_BADGE}</span>` : ''}`;
};

/**
 * Story 4.11 part B: the speech bubble's inside, shared with the 3D view. Decorative (`aria-hidden`): the
 * card's status line reads the same words.
 */
export const bubbleHtml = (c: CallOutLine) => `<b class="scene-bubble-who">${c.who}</b><span>${c.line}</span>`;

/** Part B: in the drawing the bubble sits at the top left, clear of the building in the middle. */
const fallbackBubble = (s: SceneState) =>
  s.kind === 'building' && s.callOut
    ? `<div class="scene-bubble scene-bubble-fixed" aria-hidden="true">${bubbleHtml(s.callOut)}</div>`
    : '';

/** Part B: what the status line says: the call-out while the run waits at an event, else nothing. */
const callOutStatus = (s: SceneState) => (s.kind === 'building' && s.callOut ? callOutText(s.callOut) : '');

const overlayHtml = (s: SceneState, mode: Mode) =>
  mode === 'loading'
    ? `<div class="view-skeleton" role="status">${LOADING}</div>`
    : mode === 'fallback'
      ? `<figure class="view-fallback">${elevationSvg(s)}<figcaption>${FALLBACK_NOTE}</figcaption></figure>${fallbackBubble(s)}`
      : '';

/** The card's HTML for a state; `mode` says whether the 3D view, its skeleton or the drawing shows. */
export function viewCardHtml(s: SceneState, mode: Mode): string {
  return `
  <header class="view-header" data-part="header">${headerHtml(s)}</header>
  <div class="view-stage" data-mode="${mode}">
    <div class="view-host" data-region="view3d-host"></div>
    <div class="view-overlay" data-part="overlay">${overlayHtml(s, mode)}</div>
  </div>
  <p class="view-text${mode === 'fallback' ? '' : ' visually-hidden'}" data-part="text">${describeScene(toText(s))}</p>
  <p class="visually-hidden" role="status" data-part="callout">${callOutStatus(s)}</p>
  <footer class="view-footer" data-part="footer">${sceneFooter(toText(s))}</footer>`;
}

/**
 * Mounts the card into the frame's view3d region and returns `update`. With WebGL it shows the
 * skeleton and asks the factory for the view; a later state wins if it arrives while loading.
 * The host element holding the canvas is written once and never replaced, so the view's resize
 * and visibility observers keep working; only the parts around it change.
 */
export function mountViewCard(
  region: HTMLElement,
  state: SceneState,
  factory: View3dFactory | undefined,
  hasWebGL: boolean,
): { update(state: SceneState): void; dispose(): void } {
  let latest = state;
  let view: View3d | null = null;
  let disposed = false;
  let mode: Mode = factory && hasWebGL ? 'loading' : 'fallback';
  region.innerHTML = viewCardHtml(latest, mode);
  const part = (name: string) => region.querySelector<HTMLElement>(`[data-part="${name}"]`);
  const stage = region.querySelector<HTMLElement>('.view-stage');
  const host = region.querySelector<HTMLElement>('[data-region="view3d-host"]');

  const render = () => {
    const text = toText(latest);
    const header = part('header');
    const overlay = part('overlay');
    const alt = part('text');
    const footer = part('footer');
    if (header) header.innerHTML = headerHtml(latest);
    if (overlay) overlay.innerHTML = overlayHtml(latest, mode);
    if (alt) {
      alt.textContent = describeScene(text);
      alt.classList.toggle('visually-hidden', mode !== 'fallback');
    }
    if (footer) footer.textContent = sceneFooter(text);
    // Part B: written only on change, so the status line reads the call-out once.
    const status = part('callout');
    if (status && status.textContent !== callOutStatus(latest)) status.textContent = callOutStatus(latest);
    stage?.setAttribute('data-mode', mode);
  };

  if (mode === 'loading' && factory && host) {
    factory(host)
      .then(v => {
        // The card went away while loading: free the view at once.
        if (disposed) return v.dispose();
        try {
          v.update(latest);
        } catch {
          v.dispose();
          mode = 'fallback';
          return render();
        }
        view = v;
        mode = '3d';
        render();
      })
      .catch(() => {
        if (disposed) return;
        mode = 'fallback';
        render();
      });
  }

  return {
    update(next: SceneState): void {
      latest = next;
      render();
      view?.update(next);
    },
    /** Frees the 3D view (render loop, observers, WebGL context); call it before the region goes. */
    dispose(): void {
      disposed = true;
      view?.dispose();
      view = null;
    },
  };
}

/**
 * True when the browser can make a WebGL context (checked once, before loading `three`). The probe
 * context is released at once, so it does not count towards the browser's limit on live contexts.
 */
export function canUseWebGL(doc: Document = document): boolean {
  try {
    const c = doc.createElement('canvas');
    const gl = c.getContext('webgl2') ?? c.getContext('webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}
