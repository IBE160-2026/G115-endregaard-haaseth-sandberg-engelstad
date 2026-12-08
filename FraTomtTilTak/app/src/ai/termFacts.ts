// Story 3.16 (F-2 of the SM-5 round): the game's term explanations as facts, so the model explains a term
// in the game's own words instead of declining or guessing. The popover terms of story 2.10 come first,
// then the words only Rådgiver explains (the risk responses and "milepæl"). Text only, no new figures.

import { ADVISER_TERMS, TERM_IDS, TERMS } from '../content/terms';
import type { Fact } from './contract';

/** The label prefix the system prompt points the model to. */
export const TERM_LABEL = 'Begrep';

/** Every term explanation, as `{ id: 'term.<id>', label: 'Begrep: <name>', value }`. */
export function termFacts(): Fact[] {
  const popover = TERM_IDS.map(id => ({ id, ...TERMS[id] }));
  const adviser = Object.entries(ADVISER_TERMS).map(([id, t]) => ({ id, ...t }));
  return [...popover, ...adviser].map(t => ({
    id: `term.${t.id}`,
    label: `${TERM_LABEL}: ${t.name}`,
    value: t.explanation,
  }));
}
