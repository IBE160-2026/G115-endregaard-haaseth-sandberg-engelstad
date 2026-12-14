// Client copy of the adviser contract. The source is api/_lib/contract.js (AD-13);
// keep the two in step. The client only ever calls these relative paths.

import type { Calculation } from './calc';

export const STATUS_PATH = '/api/adviser/status';
export const ADVISER_PATH = '/api/adviser';

/** One approved fact from the rule engine, already formatted for display ("171,0 MNOK"). */
export interface Fact {
  id: string;
  label: string;
  value: string;
}

export interface Turn {
  role: 'user' | 'adviser';
  text: string;
}

export interface AdviserRequest {
  v: 1;
  playthroughId: string;
  step: string;
  question: string; // max 500 chars
  history: Turn[]; // max 6
  facts: Fact[];
  /** Story 3.17: the figures the guard rejected in the first reply, and that reply's answer. */
  retry?: { figures: string[]; answer: string };
}

export interface AdviserReply {
  answer: string;
  basis: string;
  onTopic: boolean;
  /** Story 3.15: the calculations the server ran for the model; the client computes each again (calc.ts). */
  calculations?: Calculation[];
}

export const CLIENT_LIMITS = {
  questionChars: 500,
  historyItems: 6,
  /** One history turn's text at most; the server rejects a longer one with 400 (api/_lib/contract.js). */
  historyChars: 2000,
  /** Calls per playthrough (PRD §6, AD-14). */
  callsPerPlaythrough: 20,
  /** One call to the model never takes longer than this (FR-17); the server gives up at 30 s. */
  timeoutMs: 31_000,
  /** Story 3.17: the whole question, a retry included, takes at most this long; a retry needs this much left. */
  totalMs: 45_000,
  retryMinMs: 5000,
  /** Story 3.17: the server's limits on a retry (api/_lib/contract.js). */
  retryFigures: 10,
  retryFigureChars: 20,
  retryAnswerChars: 2000,
} as const;
