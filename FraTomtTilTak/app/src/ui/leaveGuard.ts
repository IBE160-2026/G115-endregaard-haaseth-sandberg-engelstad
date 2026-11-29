// Leave prompt mid-playthrough (NFR: no save or resume). While the guard is on, closing or
// reloading the tab asks the browser to confirm. mountApp keeps it off until a playthrough
// exists (story 2.1); story 2.3 turns it on when a playthrough starts.

/** The parts of a window that the guard needs. */
export interface LeaveTarget {
  addEventListener(type: 'beforeunload', listener: (e: Event) => void): void;
  removeEventListener(type: 'beforeunload', listener: (e: Event) => void): void;
}

const handlers = new WeakMap<LeaveTarget, (e: Event) => void>();

/** Turns the leave prompt on or off. At most one handler per target, however often it is called. */
export function setLeaveGuard(target: LeaveTarget, active: boolean): void {
  const current = handlers.get(target);
  if (active && !current) {
    // Older browsers show the prompt only when returnValue is a non-empty string (an empty one
    // counts as not set). Browsers show their own text, never this value.
    const handler = (e: Event) => {
      e.preventDefault();
      (e as BeforeUnloadEvent).returnValue = 'leave';
    };
    target.addEventListener('beforeunload', handler);
    handlers.set(target, handler);
  } else if (!active && current) {
    target.removeEventListener('beforeunload', current);
    handlers.delete(target);
  }
}
