// Holds the current playthrough (AD-7/AD-8) and the view-only UI state. `reduce` is the only writer
// of the playthrough; the store keeps its latest value and tells listeners when it changes. A refused
// command returns the same state, so no one is told. UiState (which step is open, how far the meeting
// has come) never feeds a calculation.

import { type Command, type Playthrough, reduce, type Step } from '../engine/playthrough';

export interface UiState {
  /** The step that is open in stage 1. */
  readonly step: Step;
  /** The meeting line (0-based) the client is on. */
  readonly meetingLine: number;
  /** How many meeting lines have been shown at least once in this playthrough. */
  readonly seenLines: number;
}

/** A new playthrough opens on the first meeting line. */
export const INITIAL_UI: UiState = Object.freeze({ step: 'oppdrag', meetingLine: 0, seenLines: 1 });

export interface Store {
  get(): Playthrough;
  dispatch(command: Command): void;
  getUi(): UiState;
  /** Merges `patch` into the UI state; a patch that changes nothing tells no one. */
  setUi(patch: Partial<UiState>): void;
  /**
   * Calls `listener` after each change to the playthrough or the UI state; listeners read `get()`
   * and `getUi()`. Returns a function that stops it.
   */
  subscribe(listener: () => void): () => void;
}

export function createStore(initial: Playthrough, initialUi: UiState = INITIAL_UI): Store {
  let state = initial;
  let ui = initialUi;
  const listeners = new Set<() => void>();
  const notify = () => {
    // Skip a listener that an earlier one unsubscribed during this change.
    for (const listener of [...listeners]) if (listeners.has(listener)) listener();
  };
  return {
    get: () => state,
    dispatch(command) {
      const next = reduce(state, command);
      if (next === state) return;
      state = next;
      notify();
    },
    getUi: () => ui,
    setUi(patch) {
      const changes = Object.entries(patch).filter(
        ([key, value]) => value !== undefined && value !== ui[key as keyof UiState],
      );
      if (changes.length === 0) return;
      ui = Object.freeze({ ...ui, ...Object.fromEntries(changes) });
      notify();
    },
    subscribe(listener) {
      // A wrapper per call, so the same function subscribed twice is called twice and unsubscribed once.
      const wrapped = () => listener();
      listeners.add(wrapped);
      return () => {
        listeners.delete(wrapped);
      };
    },
  };
}
