// The adviser window (story 3.3): the shell in the frame's adviser zone and one message at a time.
// Pure HTML; all text comes from content. The shell is written once with the frame; after that the app
// only appends messages to the list, so the polite log announces just the new one and focus stays put.
import {
  ADVISER,
  type AdviserText,
  forslagText,
  greetingText,
  MESSAGE_LABEL,
  varselText,
  vurderingText,
} from '../content/adviser';
import type { AdviserMessage } from './store';

/** The `data-region` of the message list. */
export const ADVISER_MESSAGES = 'adviser-messages';

/** The inside of the adviser zone: the header with the face, and an empty message log. */
export function adviserWindowHtml(): string {
  return `
      <div class="adviser-header">
        <span class="adviser-avatar" aria-hidden="true">${ADVISER.avatar}</span>
        <h2 class="adviser-title">${ADVISER.header}</h2>
      </div>
      <ol class="adviser-messages" data-region="${ADVISER_MESSAGES}" role="log" aria-live="polite" aria-label="${ADVISER.messages}"></ol>`;
}

/** The message's text and basis, or null when it has none (a step without a Forslag). */
function textOf(m: AdviserMessage): AdviserText | null {
  switch (m.kind) {
    case 'greeting':
      return greetingText();
    case 'forslag':
      return forslagText(m.step, m.records);
    case 'varsel':
      return varselText(m.record);
    case 'vurdering':
      return vurderingText(m.cost, m.week, m.openWarnings);
  }
}

/** One message as a list item: its caption (none for the greeting), its text, and the basis line last. */
export function adviserMessageHtml(m: AdviserMessage): string {
  const said = textOf(m);
  if (!said) return '';
  // A zoning breach blocks Neste; a missed target does not (EXPERIENCE.md State Patterns).
  const severity =
    m.kind === 'varsel' ? ` data-severity="${m.record.ruleId === 'R4' ? 'blocking' : 'non-blocking'}"` : '';
  const label = m.kind === 'greeting' ? '' : `<p class="adviser-message-label">${MESSAGE_LABEL[m.kind]}</p>`;
  return `<li class="adviser-message" data-kind="${m.kind}"${severity}>${label}<p class="adviser-message-text">${said.text}</p><p class="adviser-message-basis">${said.basis}</p></li>`;
}
