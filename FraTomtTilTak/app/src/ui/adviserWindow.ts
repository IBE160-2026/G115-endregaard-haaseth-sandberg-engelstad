// The adviser window (story 3.3): the shell in the frame's adviser zone and one message at a time.
// Pure HTML; all text comes from content. The shell is written once with the frame; after that the app
// only appends messages to the list, so the polite log announces just the new one and focus stays put.
// Story 3.5: the chips region after the log, written only when a step opens.
// Story 3.6: a free-text field and "Send" under the chips, always enabled; the header says "Forberedte svar".
// Story 3.9: the header caption hides while the language model answers, and "Rådgiver skriver …" shows
// under the log while an answer is on its way.
import {
  ADVISER,
  type AdviserText,
  ASK,
  BASIS,
  CHIPS_LABEL,
  fallbackLine,
  QUESTION_PREFIX,
  forslagText,
  greetingText,
  modelBasis,
  MESSAGE_LABEL,
  NO_PREPARED_ANSWER,
  reserveUsedUpText,
  recommendationText,
  capacityText,
  overtimeCapText,
  PREPARED_LABEL,
  steerText,
  varselText,
  vurderingText,
} from '../content/adviser';
import { CLIENT_LIMITS } from '../ai/contract';
import { type AdviserTopic, chipsFor, preparedById } from '../content/prepared';
import type { AdviserMessage } from './store';

/** The `data-region` of the message list. */
export const ADVISER_MESSAGES = 'adviser-messages';
/** The `data-region` of the chips. */
export const ADVISER_CHIPS = 'adviser-chips';
/** The `data-region` of the header's status caption. */
export const ADVISER_STATUS = 'adviser-status';
/** The `data-region` of the "Rådgiver skriver …" line. */
export const ADVISER_TYPING = 'adviser-typing';
/** The id of the free-text field. */
export const ADVISER_QUESTION_ID = 'adviser-question';

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The inside of the adviser zone: the header with the face, an empty message log and an empty chips region. */
export function adviserWindowHtml(): string {
  return `
      <div class="adviser-header">
        <span class="adviser-avatar" aria-hidden="true">${ADVISER.avatar}</span>
        <div class="adviser-heading">
          <h2 class="adviser-title">${ADVISER.header}</h2>
          <p class="adviser-status" data-region="${ADVISER_STATUS}">${ADVISER.status}</p>
        </div>
      </div>
      <div class="adviser-log" role="log" aria-live="polite" aria-label="${ADVISER.messages}"><ol class="adviser-messages" data-region="${ADVISER_MESSAGES}" tabindex="0"></ol></div>
      <p class="adviser-typing" data-region="${ADVISER_TYPING}" role="status" hidden>${ADVISER.typing}</p>
      <div class="adviser-chips" data-region="${ADVISER_CHIPS}" role="group" aria-label="${CHIPS_LABEL}"></div>
      <div class="adviser-ask">
        <label class="visually-hidden" for="${ADVISER_QUESTION_ID}">${ASK.label}</label>
        <input class="adviser-input" id="${ADVISER_QUESTION_ID}" type="text" maxlength="${CLIENT_LIMITS.questionChars}" placeholder="${ASK.placeholder}" autocomplete="off" />
        <button type="button" class="button button-primary adviser-send" data-action="ask">${ASK.send}</button>
      </div>`;
}

/** The chips of a step: one button per prepared answer, its question as the label. */
export function chipsHtml(step: AdviserTopic): string {
  return chipsFor(step)
    .map(
      a =>
        `<button type="button" class="adviser-chip" data-action="chip" data-answer="${a.id}">${escapeHtml(a.question)}</button>`,
    )
    .join('');
}

/** The message's text and basis, or null when it has none (a step without a Forslag, or a question). */
function textOf(m: AdviserMessage): AdviserText | null {
  switch (m.kind) {
    case 'greeting':
      return greetingText();
    case 'forslag':
      return forslagText(m.step, m.records);
    case 'varsel':
      return varselText(m.record, m.concept);
    case 'vurdering':
      return vurderingText(m.cost, m.week, m.openWarnings);
    case 'svar': {
      if (m.answerId === null) return { text: NO_PREPARED_ANSWER, basis: BASIS.prepared };
      const answer = preparedById(m.answerId);
      return answer ? { text: answer.render(m.facts), basis: answer.basis } : null;
    }
    case 'steer':
      return steerText(m.step);
    case 'modelSvar':
      return { text: m.text, basis: modelBasis(m.basis) };
    case 'reserveUsedUp':
      return reserveUsedUpText();
    case 'recommendation':
      return recommendationText(m.record);
    case 'capacity':
      return capacityText(m.record);
    case 'overtimeCap':
      return overtimeCapText(m.record);
    case 'question':
      return null;
  }
}

/**
 * Story 3.9: a message's text as plain words, for the history sent with the next question; markup is
 * dropped. Null for a message without text.
 */
export function messageText(m: AdviserMessage): string | null {
  if (m.kind === 'question') return m.text;
  const said = textOf(m);
  if (!said) return null;
  return m.kind === 'svar' || m.kind === 'modelSvar' ? said.text : said.text.replace(/<[^>]*>/g, '');
}

/** One message as a list item: its caption (none for the greeting), its text, and the basis line last. */
export function adviserMessageHtml(m: AdviserMessage): string {
  // The student's own line: just the question, no caption and no basis.
  if (m.kind === 'question') {
    return `<li class="adviser-message" data-kind="question"><p class="adviser-message-text"><span class="visually-hidden">${QUESTION_PREFIX} </span>${escapeHtml(m.text)}</p></li>`;
  }
  const said = textOf(m);
  if (!said) return '';
  // A zoning breach blocks Neste; a missed target does not (EXPERIENCE.md State Patterns).
  const severity =
    m.kind === 'varsel' ? ` data-severity="${m.record.ruleId === 'R4' ? 'blocking' : 'non-blocking'}"` : '';
  // Free text without a server (story 3.6): the answer and the steer are both captioned "Forberedt svar".
  const caption =
    m.kind === 'steer' || (m.kind === 'svar' && m.prepared)
      ? PREPARED_LABEL
      : m.kind === 'greeting'
        ? ''
        : m.kind === 'modelSvar'
          ? MESSAGE_LABEL.svar
          : m.kind === 'reserveUsedUp' || m.kind === 'capacity' || m.kind === 'overtimeCap'
            ? MESSAGE_LABEL.varsel
            : m.kind === 'recommendation'
              ? MESSAGE_LABEL.forslag
              : MESSAGE_LABEL[m.kind];
  const label = caption ? `<p class="adviser-message-label">${caption}</p>` : '';
  // Text the student or the model wrote is escaped; the model's basis too.
  const text = m.kind === 'svar' || m.kind === 'modelSvar' ? escapeHtml(said.text) : said.text;
  const basis = m.kind === 'modelSvar' ? escapeHtml(said.basis) : said.basis;
  const prepared = m.kind === 'steer' || (m.kind === 'svar' && m.prepared) ? ' data-prepared="true"' : '';
  // FR-17: why the live path fell back, in one line under the answer; the basis stays last.
  const reason = (m.kind === 'steer' || m.kind === 'svar') && m.why ? fallbackLine[m.why] : '';
  const why = reason ? `<p class="adviser-message-why">${reason}</p>` : '';
  return `<li class="adviser-message" data-kind="${m.kind}"${prepared}${severity}>${label}<p class="adviser-message-text">${text}</p>${why}<p class="adviser-message-basis">${basis}</p></li>`;
}
