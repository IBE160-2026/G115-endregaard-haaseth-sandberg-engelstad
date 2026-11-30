// Holds the current playthrough (AD-7/AD-8). `reduce` is the only writer; the store keeps its latest
// value and tells listeners when it changes. A refused command returns the same state, so no one is told.

import { type Command, type Playthrough, reduce } from '../engine/playthrough';

export interface Store {
  get(): Playthrough;
  dispatch(command: Command): void;
  /** Calls `listener` with the new state after each change; returns a function that stops it. */
  subscribe(listener: (state: Playthrough) => void): () => void;
}

export function createStore(initial: Playthrough): Store {
  let state = initial;
  const listeners = new Set<(state: Playthrough) => void>();
  return {
    get: () => state,
    dispatch(command) {
      const next = reduce(state, command);
      if (next === state) return;
      state = next;
      // Skip a listener that an earlier one unsubscribed during this dispatch.
      for (const listener of [...listeners]) if (listeners.has(listener)) listener(state);
    },
    subscribe(listener) {
      // A wrapper per call, so the same function subscribed twice is called twice and unsubscribed once.
      const wrapped = (s: Playthrough) => listener(s);
      listeners.add(wrapped);
      return () => {
        listeners.delete(wrapped);
      };
    },
  };
}
