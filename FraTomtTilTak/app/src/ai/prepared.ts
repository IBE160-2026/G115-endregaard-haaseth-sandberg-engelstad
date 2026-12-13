// Picks the nearest prepared answer for a free-text question (FR-16, FR-17, AD-12).
// The answers themselves and their shape come from src/content/prepared.ts (story 3.5); this file
// only chooses.
import type { PreparedAnswer } from '../content/prepared';

export type { PreparedAnswer };
export { PREPARED } from '../content/prepared';

const words = (s: string) =>
  new Set(
    s
      .toLowerCase()
      .normalize('NFC')
      .split(/[^\p{L}\p{N}]+/u)
      .filter(w => w.length > 2),
  );

/** How many of the question's words (over 2 letters) the answer's question and keywords share. */
const overlap = (q: Set<string>, a: PreparedAnswer) => {
  const own = words([a.question, ...(a.keywords ?? [])].join(' '));
  let score = 0;
  for (const w of q) if (own.has(w)) score++;
  return score;
};

/**
 * Common question and filler words (spec 3.6, amended 2026-12-06). They appear in many prepared questions,
 * so they do not count in the off-topic check; nearestPrepared still counts them.
 */
const FILLER = new Set([
  'hva',
  'hvor',
  'hvordan',
  'hvorfor',
  'hvem',
  'når',
  'hvilke',
  'hvilken',
  'hvilket',
  'jeg',
  'du',
  'det',
  'den',
  'som',
  'for',
  'skal',
  'kan',
  'med',
  'ikke',
  'har',
  'blir',
  'til',
  'meg',
  'deg',
  'min',
  'din',
  'mitt',
  'ditt',
  'egentlig',
  // 2026-12-13: every term chip asks «Hva betyr …?», so «betyr» alone pulled any «Hva betyr X?» to a term.
  'betyr',
]);

/**
 * Story 3.6: true when the question's words (over 2 letters, filler words left out) share none with any
 * prepared answer's question or keywords. Such a question is steered back to the current step.
 */
export function isOffTopic(question: string, answers: readonly PreparedAnswer[]): boolean {
  const q = new Set([...words(question)].filter(w => !FILLER.has(w)));
  return answers.every(a => overlap(q, a) === 0);
}

/**
 * The prepared answer whose words overlap most with the question. Words outside FILLER count first; filler
 * words only break ties (2026-12-13: «Hva betyr målet for kostnad?» got the MNOK term chip on «hva betyr»).
 * Answers for the current step win remaining ties and come first; with no overlap, the step's first answer.
 * Returns null only when there are no prepared answers at all.
 */
export function nearestPrepared(
  question: string,
  step: string,
  answers: readonly PreparedAnswer[],
): PreparedAnswer | null {
  if (answers.length === 0) return null;
  const q = words(question);
  const content = new Set([...q].filter(w => !FILLER.has(w)));
  const ordered = [...answers.filter(a => a.step === step), ...answers.filter(a => a.step !== step)];
  let best = ordered[0];
  let bestScore = -1;
  for (const a of ordered) {
    // Content words dominate; a question has far fewer than 1000 words.
    const score = overlap(content, a) * 1000 + overlap(q, a);
    if (score > bestScore) {
      best = a;
      bestScore = score;
    }
  }
  return best;
}
