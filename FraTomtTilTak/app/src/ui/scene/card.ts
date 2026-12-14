// The 3D card (story 2.4, UX-DR22): header, badge, the 3D view (or its skeleton while it loads),
// footer, and a text alternative. When WebGL is missing or the view fails to load, a static drawing
// from the same SceneState takes its place, with the text alternative visible. All text comes from
// content/scene.ts; the 3D view arrives through a factory, so this file never loads `three`.
// Story 4.12: in stage 2 the card offers walking on the site. While walking, the stage takes the keys (only while it
// has focus, so Tab leaves it) and the drag, the frame gives the card the main area (`is-walking`), and Esc or the
// button returns to the overview. In the meetings the text alternative says the card shows the hut.

import {
  activityCaption,
  describeScene,
  FALLBACK_NOTE,
  LOADING,
  OVER_LIMIT_BADGE,
  type PickKind,
  pickText,
  type SceneText,
  sceneFooter,
  sceneHeader,
  VIEW,
  WALK,
} from '../../content/scene';
import { type CallOutLine, callOutText } from '../../content/callOut';
import { type SceneState, type View3d, WALK_END } from './sceneState';
import { WALK_KEYS } from './walkMode';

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

/** The text alternative: the scene, and in the meetings the hut (story 4.12). */
const altText = (s: SceneState) => describeScene(toText(s)) + (s.place === 'hut' ? ` ${WALK.hut}` : '');

/** Story 4.12: the help line's id, which describes the stage while walking. */
const WALK_HELP_ID = 'view-walk-help';
/** R1 follow-up F4: the help line's id, which describes the stage in stage 2's overview. */
const VIEW_HELP_ID = 'view-orbit-help';
/** R3 follow-up F15: the id of the line that says why walking is off; it describes the disabled walk buttons. */
const WALK_BLOCKED_ID = 'view-walk-blocked';

/**
 * R1 follow-up F3: the caption in stage 2 (not in the hut): the week and the part being built, what happens, the
 * machines and the workers. Decorative (`aria-hidden`): the text alternative says the same.
 */
export function captionHtml(s: SceneState): string {
  if (s.kind !== 'building' || !s.progress || !s.site || s.place === 'hut') return '';
  const machines = {
    excavator: s.site.excavator,
    crane: s.site.crane,
    pump: s.site.open && s.progress.step === 'frame',
  };
  const c = activityCaption(s.progress, s.floors, machines, s.site.workers);
  return `<b class="view-caption-title">${c.title}</b><span class="view-caption-detail">${c.detail}</span>`;
}

/** R1 follow-up F4: the label for a picked part, from the state the card shows. */
export function labelFor(kind: PickKind, s: SceneState): { name: string; does: string } | null {
  if (s.kind !== 'building' || !s.progress) return null;
  return pickText(kind, {
    progress: s.progress,
    floors: s.floors,
    workers: s.site?.workers ?? 0,
    ...(s.callOut ? { speaker: s.callOut.who } : {}),
  });
}

/** A walking figure for the large walk button; decorative, the button's text names it. */
const WALK_ICON =
  '<svg class="view-walk-cta-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
  '<circle cx="13" cy="4" r="2.2" fill="currentColor"/>' +
  '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
  'd="M12 7.5 9 10l-2.5 3.5M12 7.5l1 6 3 2.5 1.5 4.5M13 13.5l-2.5 3L8 21M12 7.5l3.5 2 2.5.5"/></svg>';

/** Story 4.12: the class on the frame while the student walks, which gives the card the main area. */
export const WALKING_CLASS = 'is-walking';

/** The card's HTML for a state; `mode` says whether the 3D view, its skeleton or the drawing shows. */
export function viewCardHtml(s: SceneState, mode: Mode): string {
  return `
  <header class="view-header" data-part="header">${headerHtml(s)}</header>
  <div class="view-stage" data-mode="${mode}">
    <div class="view-host" data-region="view3d-host"></div>
    <div class="view-overlay" data-part="overlay">${overlayHtml(s, mode)}</div>
    <div class="view-caption" data-part="caption" aria-hidden="true"${captionHtml(s) ? '' : ' hidden'}>${captionHtml(s)}</div>
    <button type="button" class="view-walk-cta" data-part="walk-cta" aria-hidden="true" tabindex="-1" hidden>${WALK_ICON}<span>${WALK.cta}</span></button>
  </div>
  <div class="view-walk" data-part="walk" hidden>
    <button type="button" class="button button-secondary" data-part="walk-toggle" aria-pressed="false">${WALK.start}</button>
    <button type="button" class="button button-secondary" data-part="view-reset" hidden>${VIEW.reset}</button>
    <p class="view-walk-help" id="${WALK_HELP_ID}" data-part="walk-help" title="${WALK.help}" hidden>${WALK.help}</p>
    <p class="view-walk-help" id="${VIEW_HELP_ID}" data-part="view-help" title="${VIEW.help}" hidden>${VIEW.help}</p>
    <p class="view-walk-blocked" id="${WALK_BLOCKED_ID}" data-part="walk-blocked" hidden>${WALK.blocked}</p>
  </div>
  <p class="visually-hidden" role="status" data-part="walk-status"></p>
  <p class="visually-hidden" role="status" data-part="pick-status"></p>
  <p class="view-text${mode === 'fallback' ? '' : ' visually-hidden'}" data-part="text">${altText(s)}</p>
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
      alt.textContent = altText(latest);
      alt.classList.toggle('visually-hidden', mode !== 'fallback');
    }
    if (footer) footer.textContent = sceneFooter(text);
    // Part B: written only on change, so the status line reads the call-out once.
    const status = part('callout');
    if (status && status.textContent !== callOutStatus(latest)) status.textContent = callOutStatus(latest);
    stage?.setAttribute('data-mode', mode);
    // F3: the caption, written only when it changes.
    const caption = part('caption');
    const captionNow = captionHtml(latest);
    if (caption && caption.innerHTML !== captionNow) {
      caption.innerHTML = captionNow;
      caption.hidden = !captionNow;
    }
    if (walking) refocusSoon();
    // Story 4.12: the walking button only where walking can start, or while walking. F4: the bar also holds the
    // overview's reset button and help while the overview can be moved.
    const canWalk = walking || !!view?.canWalk?.();
    const orbiting = mode === '3d' && !walking && !!view?.canOrbit?.();
    // F15: on the low quality step walking is off, but the buttons stay, disabled, with the reason beside them.
    const blocked = mode === '3d' && !canWalk && !!view?.walkBlocked?.();
    const walk = part('walk');
    if (walk) walk.hidden = !(mode === '3d' && (canWalk || orbiting || blocked));
    const walkToggle = toggle();
    if (walkToggle) walkToggle.hidden = !(canWalk || blocked);
    // The large button on the view: only while walking can start, and gone while walking (the bar's button ends it).
    const cta = part('walk-cta');
    if (cta) cta.hidden = !(mode === '3d' && !walking && (canWalk || blocked));
    for (const button of [walkToggle, cta]) {
      if (!button) continue;
      if (blocked) {
        button.setAttribute('aria-disabled', 'true');
        button.setAttribute('aria-describedby', WALK_BLOCKED_ID);
      } else if (button.hasAttribute('aria-disabled')) {
        for (const a of ['aria-disabled', 'aria-describedby']) button.removeAttribute(a);
      }
    }
    const why = part('walk-blocked');
    if (why) why.hidden = !blocked;
    for (const name of ['view-reset', 'view-help']) {
      const el = part(name);
      if (el) el.hidden = !orbiting;
    }
    setStage(orbiting);
    if (!orbiting) clearLabel();
    else refreshLabel();
  };

  /**
   * The stage as the keyboard sees it: while walking (story 4.12) and in the overview of stage 2 (F4) it is a
   * focusable group described by its help line; otherwise it is not focusable. If it had focus when it stops being
   * focusable (stage 3), focus goes to the open step's title, so it is never lost.
   */
  function setStage(orbiting: boolean): void {
    if (!stage) return;
    region.toggleAttribute('data-orbit', orbiting);
    const help = walking ? WALK_HELP_ID : orbiting ? VIEW_HELP_ID : null;
    if (help) {
      stage.tabIndex = 0;
      stage.setAttribute('role', 'group');
      stage.setAttribute('aria-label', walking ? WALK.stage : VIEW.stage);
      stage.setAttribute('aria-describedby', help);
      return;
    }
    if (!stage.hasAttribute('tabindex')) return;
    const hadFocus = document.activeElement === stage;
    stage.removeAttribute('tabindex');
    for (const a of ['role', 'aria-label', 'aria-describedby']) stage.removeAttribute(a);
    if (hadFocus) focusStepTitle();
  }

  /**
   * Focus to the open step's title. The app may replace the form right after it updates the card (the run reaching
   * stage 3 writes the debrief after the card has ended walking), which drops focus to body; so it is checked again
   * at the end of the task, and a focus lost by then goes to the new form's title.
   */
  function focusStepTitle(): void {
    const title = () => frame()?.querySelector<HTMLElement>('[data-region="form"] [tabindex="-1"]');
    title()?.focus();
    queueMicrotask(() => {
      if (disposed) return;
      const active = document.activeElement;
      if (active && active !== document.body && active.isConnected) return;
      title()?.focus();
    });
  }

  // ── R1 follow-up F4: the label of what the student clicked or stepped to ────────────────────────────
  let labelKind: PickKind | null = null;
  let labelShown = '';

  /** Names `kind` (or nothing, null): the label on the stage and the status line. */
  function showLabel(kind: PickKind | null): void {
    labelKind = kind;
    const text = kind ? labelFor(kind, latest) : null;
    const html = text ? `<b class="scene-label-name">${text.name}</b><span>${text.does}</span>` : '';
    labelShown = html;
    view?.showLabel?.(html || null);
    const status = part('pick-status');
    if (status) status.textContent = text ? `${text.name}: ${text.does}` : '';
  }

  function clearLabel(): void {
    if (labelKind) showLabel(null);
  }

  /** A new week can change what a label says (the building's floors, the workers): it follows, quietly. */
  function refreshLabel(): void {
    if (!labelKind) return;
    const text = labelFor(labelKind, latest);
    const html = text ? `<b class="scene-label-name">${text.name}</b><span>${text.does}</span>` : '';
    if (html === labelShown) return;
    labelShown = html;
    view?.showLabel?.(html || null);
  }

  // ── Story 4.12: walking ──────────────────────────────────────────────────────────────────────────
  let walking = false;
  let drag: { x: number; y: number; id: number } | null = null;
  const frame = () => region.closest<HTMLElement>('.app-frame');
  const toggle = () => part('walk-toggle');
  // The student clicked an empty spot of the page while walking: focus on body is then their choice, not a loss.
  let left = false;

  /**
   * A focus that fell to body while walking goes back to the stage, so the movement keys keep working. It waits for
   * the end of the current task: the app replaces the form after it updates the card, and a step title in the hidden
   * form column cannot take focus.
   */
  function refocusSoon(): void {
    queueMicrotask(() => {
      if (walking && !left && !disposed && stage && document.activeElement === document.body) stage.focus();
    });
  }

  function setWalking(on: boolean, ended = false): void {
    if (!on && drag && stage?.hasPointerCapture?.(drag.id)) stage.releasePointerCapture(drag.id);
    walking = on;
    left = false;
    frame()?.classList.toggle(WALKING_CLASS, on);
    region.toggleAttribute('data-walking', on);
    const button = toggle();
    if (button) {
      button.textContent = on ? WALK.stop : WALK.start;
      button.setAttribute('aria-pressed', String(on));
    }
    const help = part('walk-help');
    if (help) help.hidden = !on;
    const status = part('walk-status');
    if (status) status.textContent = on ? WALK.walking : ended ? WALK.ended : WALK.overview;
    drag = null;
    orbitDrag = null;
    pointers.clear();
    // The stage's role and help follow in render (setStage).
    render();
  }

  /** Starts walking: the stage takes focus, so the keys reach it at once. */
  function startWalking(): void {
    if (!view?.walk?.(true)) return;
    setWalking(true);
    stage?.focus();
  }

  /**
   * Back to the overview. Focus goes to the button if it still shows; if walking ended by itself and the button is
   * gone (low quality, stage 3), it goes to the open step's title, so it is never lost.
   */
  function stopWalking(askView: boolean): void {
    if (!walking) return;
    if (askView) view?.walk?.(false);
    const hadFocus = !!stage && (document.activeElement === stage || document.activeElement === document.body);
    setWalking(false, !askView);
    const button = toggle();
    if (button && !part('walk')?.hidden) {
      if (askView || hadFocus) button.focus();
    } else if (hadFocus) focusStepTitle();
  }

  const releaseKeys = () => {
    for (const code of WALK_KEYS) view?.key?.(code, false);
  };

  region.addEventListener('click', e => {
    const target = e.target as Element | null;
    // F4: back to the swaying overview; focus stays on the button.
    if (target?.closest?.('[data-part="view-reset"]')) {
      view?.resetView?.();
      const status = part('walk-status');
      if (status) status.textContent = VIEW.wasReset;
      return;
    }
    const walkButton = target?.closest?.('[data-part="walk-cta"], [data-part="walk-toggle"]');
    // F15: a disabled walk button stays focusable, so its reason can be read; a click on it does nothing.
    if (walkButton?.getAttribute('aria-disabled') === 'true') return;
    if (target?.closest?.('[data-part="walk-cta"]')) {
      startWalking();
      return;
    }
    if (!target?.closest?.('[data-part="walk-toggle"]')) return;
    if (walking) stopWalking(true);
    else startWalking();
  });
  stage?.addEventListener('keydown', e => {
    if (!walking) return orbitKeydown(e);
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      stopWalking(true);
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) {
      releaseKeys();
      return;
    }
    if (!(WALK_KEYS as readonly string[]).includes(e.code)) return;
    // Arrows would scroll the page; Space is left alone, so the app's pause still works.
    e.preventDefault();
    view?.key?.(e.code, true);
  });
  stage?.addEventListener('keyup', e => {
    if (walking) view?.key?.(e.code, false);
  });
  stage?.addEventListener('blur', releaseKeys);
  stage?.addEventListener('focus', () => {
    left = false;
  });
  // Only the main button (or a touch) looks around: a right click opens the context menu, which can swallow the
  // pointerup and leave the drag on.
  stage?.addEventListener('pointerdown', e => {
    if (!walking || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    stage.setPointerCapture?.(e.pointerId);
  });
  const endDrag = () => {
    drag = null;
  };
  stage?.addEventListener('pointermove', e => {
    if (!walking || !drag || e.pointerId !== drag.id) return;
    // A mouse with no button held has been released somewhere the stage never heard of.
    if (e.pointerType === 'mouse' && e.buttons === 0) return endDrag();
    view?.look?.(e.clientX - drag.x, e.clientY - drag.y);
    drag = { ...drag, x: e.clientX, y: e.clientY };
  });
  stage?.addEventListener('pointerup', endDrag);
  stage?.addEventListener('pointercancel', endDrag);
  stage?.addEventListener('lostpointercapture', endDrag);

  // ── R1 follow-up F4: moving the overview in stage 2, and naming what is clicked ──────────────────────────
  /** A press shorter than this (pixels moved in all) is a click, not a drag. */
  const CLICK_PX = 5;
  let orbitDrag: { x: number; y: number; id: number; moved: number } | null = null;
  /** Touch points on the stage, for a pinch with two fingers. */
  const pointers = new Map<number, { x: number; y: number }>();
  const orbiting = () => mode === '3d' && !walking && !!view?.canOrbit?.();
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  /** The overview's keys on the focused stage. Space is never one of them: the app's pause keeps it. */
  function orbitKeydown(e: KeyboardEvent): void {
    if (!orbiting() || e.target !== stage || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter' || e.key === 'i' || e.key === 'I') {
      e.preventDefault();
      showLabel(view?.cycle?.() ?? null);
      return;
    }
    if (e.key === 'Escape') {
      if (!labelKind) return;
      e.preventDefault();
      e.stopPropagation();
      showLabel(null);
      return;
    }
    if (view?.orbitKey?.(e.key)) e.preventDefault();
  }

  stage?.addEventListener('pointerdown', e => {
    if (!orbiting() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    // A press on a button on the stage (the walk button) is a click on it, not a drag of the view.
    if ((e.target as Element | null)?.closest?.('button')) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    stage.setPointerCapture?.(e.pointerId);
    // A second finger turns the drag into a pinch, which is never a click.
    orbitDrag =
      pointers.size === 1
        ? { x: e.clientX, y: e.clientY, id: e.pointerId, moved: 0 }
        : orbitDrag && { ...orbitDrag, moved: CLICK_PX };
  });
  stage?.addEventListener('pointermove', e => {
    if (walking || !pointers.has(e.pointerId)) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) return endOrbitDrag(e);
    const before = spread();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size >= 2) {
      const after = spread();
      if (before > 0 && after > 0) view?.zoom?.(0, before / after);
      return;
    }
    if (!orbitDrag || e.pointerId !== orbitDrag.id) return;
    const dx = e.clientX - orbitDrag.x;
    const dy = e.clientY - orbitDrag.y;
    view?.orbit?.(dx, dy);
    orbitDrag = { ...orbitDrag, x: e.clientX, y: e.clientY, moved: orbitDrag.moved + Math.abs(dx) + Math.abs(dy) };
  });
  /** A press that ends: a click names what is under it; a click on nothing hides the label. */
  function endOrbitDrag(e: PointerEvent): void {
    if (!pointers.delete(e.pointerId)) return;
    const was = orbitDrag;
    if (was?.id === e.pointerId) orbitDrag = null;
    if (e.type !== 'pointerup' || !was || was.id !== e.pointerId || was.moved >= CLICK_PX || !orbiting() || !stage) {
      return;
    }
    const box = stage.getBoundingClientRect();
    showLabel(view?.pick?.(e.clientX - box.left, e.clientY - box.top) ?? null);
  }
  stage?.addEventListener('pointerup', endOrbitDrag);
  stage?.addEventListener('pointercancel', endOrbitDrag);
  stage?.addEventListener('lostpointercapture', e => {
    pointers.delete(e.pointerId);
    if (orbitDrag?.id === e.pointerId) orbitDrag = null;
  });
  // The wheel zooms the overview instead of scrolling the page (the page does not scroll; the form column does).
  stage?.addEventListener(
    'wheel',
    e => {
      if (!orbiting()) return;
      e.preventDefault();
      view?.zoom?.(e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY);
    },
    { passive: false },
  );
  // A press on the page outside the stage: on an empty spot the student leaves on purpose; on a control
  // (a decision on the event card) focus is only passing through, and comes back to the stage.
  const doc = region.ownerDocument;
  const onPagePointer = (e: Event) => {
    if (!walking) return;
    const target = e.target instanceof Element ? e.target : null;
    left = !stage?.contains(target) && !target?.closest('button, a[href], input, select, textarea, [tabindex]');
  };
  doc.addEventListener('pointerdown', onPagePointer, true);
  // The view ended walking by itself (low quality, or the site went at stage 3).
  host?.addEventListener(WALK_END, () => {
    if (walking) stopWalking(false);
    else render();
  });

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
      // The view first, so the card asks it about walking for the new state; the text follows even if it throws.
      try {
        view?.update(next);
      } finally {
        render();
      }
    },
    /** Frees the 3D view (render loop, observers, WebGL context); call it before the region goes. */
    dispose(): void {
      disposed = true;
      doc.removeEventListener('pointerdown', onPagePointer, true);
      if (walking) {
        releaseKeys();
        setWalking(false);
      }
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
