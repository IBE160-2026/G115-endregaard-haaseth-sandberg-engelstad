// Holds the current playthrough (AD-7/AD-8) and the view-only UI state. `reduce` is the only writer
// of the playthrough; the store keeps its latest value and tells listeners when it changes. A refused
// command returns the same state, so no one is told. UiState (which step is open, how far the meeting
// has come, the adviser's messages) never feeds a calculation.

import type { Fact } from '../ai/contract';
import type { Concept } from '../engine/concept';
import { params } from '../engine/data/params';
import type { Recommendation } from '../engine/adviser/recommend';
import type { Suggestion } from '../engine/adviser/suggest';
import type { CapacityRecord, CapWarning, OptionId } from '../engine/options';
import type { Warning, WarningKey } from '../engine/adviser/warn';
import type { FallbackReason } from '../content/adviser';
import type { AdviserTopic } from '../content/prepared';
import { type Command, type Playthrough, reduce, type Step } from '../engine/playthrough';
import type { Band } from '../engine/targets';

/**
 * One message in the adviser window (story 3.3): its kind and the record data it is worded from, never
 * text. The window words it from content when it is shown.
 */
export type AdviserMessage =
  | { readonly kind: 'greeting' }
  | { readonly kind: 'forslag'; readonly step: Step; readonly records: readonly Suggestion[] }
  // B1: the concept the warning was raised on, so an R9 Varsel keeps the floor size it cited.
  | { readonly kind: 'varsel'; readonly record: Warning; readonly concept: Concept }
  | { readonly kind: 'vurdering'; readonly cost: Band; readonly week: Band; readonly openWarnings: number }
  // Story 3.5: a chip pressed. The question as the student asked it, then the prepared answer's id and the
  // facts it was filled from, captured when pressed, so an old answer never changes.
  // Story 3.6: free text gets the same pair. Its answer carries `prepared: true` for the "Forberedt svar"
  // caption, and `answerId` null when no prepared answer fits (the fixed line). An off-topic question gets a
  // steer back to the step it was asked on. FR-17: `why` is set when the live path fell back (story 3.9), and
  // the window shows its one line under the reply; with no key there is none.
  | { readonly kind: 'question'; readonly text: string }
  | {
      readonly kind: 'svar';
      readonly answerId: string | null;
      readonly facts: readonly Fact[];
      readonly prepared?: true;
      readonly why?: FallbackReason;
    }
  | { readonly kind: 'steer'; readonly step: AdviserTopic; readonly why?: FallbackReason }
  // Story 3.9: a language-model answer to free text that passed the figure check. Like the question, it
  // holds text, since the model wrote it; `basis` names the facts it rests on.
  | { readonly kind: 'modelSvar'; readonly text: string; readonly basis: string }
  // Story 4.6: the reserve card reached 0 in stage 2; posted once per playthrough.
  | { readonly kind: 'reserveUsedUp' }
  // Story 4.7: the event card's messages, each posted once per event.
  | { readonly kind: 'recommendation'; readonly record: Recommendation }
  | { readonly kind: 'capacity'; readonly record: CapacityRecord }
  | { readonly kind: 'overtimeCap'; readonly record: CapWarning };

export interface UiState {
  /** The step that is open in stage 1. */
  readonly step: Step;
  /** The meeting line (0-based) the client is on. */
  readonly meetingLine: number;
  /** How many meeting lines have been shown at least once in this playthrough. */
  readonly seenLines: number;
  /** The adviser window's messages, oldest first; only ever appended to. */
  readonly messages: readonly AdviserMessage[];
  /** The keys of the warn() records open on the last render, so a Varsel is posted only when a warning opens. */
  readonly openWarnings: readonly WarningKey[];
  /** Story 4.6: the playback cursor in stage 2, in weeks (AD-6). Never feeds a calculation, only picks the week shown. */
  readonly week: number;
  /** Story 4.6: the run advances by itself (false while paused). */
  readonly playing: boolean;
  /** Story 4.6: Rådgiver has noted that the reserve is used up. */
  readonly reserveNoted: boolean;
  /** Story 4.7: the event index the card is open for, or null. */
  readonly cardFor: number | null;
  /** Story 4.11 part B: the event index whose call-out has had its 1.5 s, so its card may open; or null. */
  readonly calledOut: number | null;
  /** Story 4.7: the option selected on the card, not yet committed. */
  readonly chosen: OptionId | null;
  /** Story 4.7: the hire stepper's workers. */
  readonly hire: number;
  /** Story 4.7: the card notes posted for the open event ('capacity', 'overtimeCap'). */
  readonly cardNotes: readonly string[];
  /** Story 4.8: the event index whose path comparison is shown, or null. */
  readonly comparing: number | null;
  /** Story 2.14: the student chose a structural system in Konsept (the preselected one alone is not a choice). */
  readonly systemChosen: boolean;
}

/** A new playthrough opens on the first meeting line. */
export const INITIAL_UI: UiState = Object.freeze({
  step: 'oppdrag',
  meetingLine: 0,
  seenLines: 1,
  messages: Object.freeze([]),
  openWarnings: Object.freeze([]),
  week: 0,
  playing: false,
  reserveNoted: false,
  cardFor: null,
  calledOut: null,
  chosen: null,
  hire: params.S32.value.start,
  cardNotes: Object.freeze([]),
  comparing: null,
  systemChosen: false,
});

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
