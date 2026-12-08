import { describe, expect, it, vi } from 'vitest';
import { start } from '../engine/playthrough';
import { createStore, INITIAL_UI } from './store';

const at = 0;

describe('createStore', () => {
  it('holds the initial state and replaces it on an accepted command', () => {
    const initial = start({ seed: 3, difficulty: 'hard' });
    const store = createStore(initial);
    expect(store.get()).toBe(initial);
    store.dispatch({ type: 'setFloors', at, floors: 7 });
    expect(store.get()).not.toBe(initial);
    expect(store.get().draft.concept.floors).toBe(7);
  });

  it('notifies only when the state reference changes', () => {
    const store = createStore(start({ seed: 3, difficulty: 'hard' }));
    const listener = vi.fn();
    store.subscribe(listener);
    store.dispatch({ type: 'setFloors', at, floors: 99 }); // refused
    store.dispatch({ type: 'approvePlan', at }); // refused: incomplete
    expect(listener).not.toHaveBeenCalled();
    store.dispatch({ type: 'setFloors', at, floors: 6 });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith();
  });

  it('stops notifying after unsubscribe', () => {
    const store = createStore(start({ seed: 3, difficulty: 'hard' }));
    const a = vi.fn();
    const b = vi.fn();
    const stopA = store.subscribe(a);
    store.subscribe(b);
    stopA();
    store.dispatch({ type: 'setFloors', at, floors: 4 });
    expect(a).not.toHaveBeenCalled();
    expect(b).toHaveBeenCalledTimes(1);
  });

  it('skips a listener that an earlier listener unsubscribed during the same dispatch', () => {
    const store = createStore(start({ seed: 3, difficulty: 'hard' }));
    const later = vi.fn();
    let stopLater = () => {};
    store.subscribe(() => stopLater());
    stopLater = store.subscribe(later);
    store.dispatch({ type: 'setFloors', at, floors: 4 });
    expect(later).not.toHaveBeenCalled();
  });

  it('calls a function subscribed twice twice, and one unsubscribe removes only one', () => {
    const store = createStore(start({ seed: 3, difficulty: 'hard' }));
    const listener = vi.fn();
    const stopFirst = store.subscribe(listener);
    store.subscribe(listener);
    store.dispatch({ type: 'setFloors', at, floors: 4 });
    expect(listener).toHaveBeenCalledTimes(2);
    stopFirst();
    store.dispatch({ type: 'setFloors', at, floors: 6 });
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('starts the UI state on the first meeting line of Oppdrag', () => {
    const store = createStore(start({ seed: 3, difficulty: 'hard' }));
    expect(store.getUi()).toEqual({
      step: 'oppdrag',
      meetingLine: 0,
      seenLines: 1,
      messages: [],
      openWarnings: [],
      week: 0,
      playing: false,
      reserveNoted: false,
      cardFor: null,
      calledOut: null,
      chosen: null,
      hire: 12,
      cardNotes: [],
      comparing: null,
      systemChosen: false,
    });
    expect(store.getUi()).toBe(INITIAL_UI);
  });

  it('merges a UI patch and notifies once, without touching the playthrough', () => {
    const initial = start({ seed: 3, difficulty: 'hard' });
    const store = createStore(initial);
    const listener = vi.fn();
    store.subscribe(listener);
    store.setUi({ meetingLine: 1, seenLines: 2 });
    expect(store.getUi()).toMatchObject({
      step: 'oppdrag',
      meetingLine: 1,
      seenLines: 2,
      messages: [],
      openWarnings: [],
    });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith();
    expect(store.get()).toBe(initial);
  });

  it('does not notify on a same-value or empty UI patch', () => {
    const store = createStore(start({ seed: 3, difficulty: 'hard' }));
    const listener = vi.fn();
    store.subscribe(listener);
    const before = store.getUi();
    store.setUi({ step: 'oppdrag', meetingLine: 0 });
    store.setUi({});
    store.setUi({ step: undefined });
    expect(listener).not.toHaveBeenCalled();
    expect(store.getUi()).toBe(before);
  });

  it('keeps the UI state frozen', () => {
    const store = createStore(start({ seed: 3, difficulty: 'hard' }));
    store.setUi({ step: 'konsept' });
    expect(Object.isFrozen(store.getUi())).toBe(true);
  });
});
