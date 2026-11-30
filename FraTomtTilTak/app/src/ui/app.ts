// The app's single entry point (AD-17). main.ts passes the real dependencies;
// tests pass fakes. The published site still shows the landing page; the new frame shows only
// with `?ramme` in the URL. That switch is temporary and goes when the start screen arrives (story 2.3).
import { mountLanding } from '../landing';
import { type ActionHandlers, onAction, setHtml } from './dom';
import { frameHtml } from './frame';
import { canUseWebGL, mountViewCard, type View3dFactory } from './scene/card';
import { sceneState } from './scene/sceneState';

/** Everything with an effect that the app needs from outside. Grows with the stories. */
export interface AppDeps {
  /** Wall-clock time in ms, only for the decision log's `at`. */
  now(): number;
  /** The seed for a new playthrough: an unsigned 32-bit integer (0 to 2^32 − 1), as mulberry32 takes. */
  seed(): number;
  /**
   * Makes the 3D view (story 2.4). main.ts loads `three` lazily here; without it (tests, or no
   * WebGL) the 3D card shows its static drawing and text instead.
   */
  view3d?: View3dFactory;
}

/** True when the URL asks for the new frame (`?ramme`) instead of the landing page. */
function wantsFrame(): boolean {
  const search = globalThis.location?.search ?? '';
  return new URLSearchParams(search).has('ramme');
}

/** Renders the frame into root, attaches the one delegated click listener, and mounts the 3D card. */
export function mountFrame(root: HTMLElement, handlers: ActionHandlers, view3d?: View3dFactory): void {
  setHtml(root, frameHtml());
  onAction(root, handlers);
  // The 3D card shows the empty site until story 2.5 feeds it the chosen concept (2.4, decision 5).
  const card = root.querySelector<HTMLElement>('[data-region="view3d"]');
  if (card) mountViewCard(card, sceneState(null), view3d, view3d ? canUseWebGL() : false);
}

export function mountApp(root: HTMLElement, deps: AppDeps): void {
  if (!wantsFrame()) {
    mountLanding(root);
    return;
  }
  // Steps get their behaviour with the surfaces (2.3 onwards). The leave guard stays off
  // until a playthrough exists (setLeaveGuard in leaveGuard.ts, switched on in 2.3).
  mountFrame(root, { step: () => {} }, deps.view3d);
}
