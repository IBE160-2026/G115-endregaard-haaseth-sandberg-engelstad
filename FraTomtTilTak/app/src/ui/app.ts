// The app's single entry point (AD-17). main.ts passes the real dependencies;
// tests pass fakes. The published site still shows the landing page; the new frame shows only
// with `?ramme` in the URL. That switch is temporary and goes when the start screen arrives (story 2.3).
import { mountLanding } from '../landing';
import { type ActionHandlers, onAction, setHtml } from './dom';
import { frameHtml } from './frame';

/** Everything with an effect that the app needs from outside. Grows with the stories. */
export interface AppDeps {
  /** Wall-clock time in ms, only for the decision log's `at`. */
  now(): number;
  /** The seed for a new playthrough: an unsigned 32-bit integer (0 to 2^32 − 1), as mulberry32 takes. */
  seed(): number;
}

/** True when the URL asks for the new frame (`?ramme`) instead of the landing page. */
function wantsFrame(): boolean {
  const search = globalThis.location?.search ?? '';
  return new URLSearchParams(search).has('ramme');
}

/** Renders the frame into root and attaches the one delegated click listener. */
export function mountFrame(root: HTMLElement, handlers: ActionHandlers): void {
  setHtml(root, frameHtml());
  onAction(root, handlers);
}

export function mountApp(root: HTMLElement, _deps: AppDeps): void {
  if (!wantsFrame()) {
    mountLanding(root);
    return;
  }
  // Steps get their behaviour with the surfaces (2.3 onwards). The leave guard stays off
  // until a playthrough exists (setLeaveGuard in leaveGuard.ts, switched on in 2.3).
  mountFrame(root, { step: () => {} });
}
