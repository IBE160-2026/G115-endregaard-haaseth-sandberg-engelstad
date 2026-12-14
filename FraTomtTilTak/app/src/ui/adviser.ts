// The adviser window's wiring (stories 3.3–3.9), moved out of app.ts (epic 3 retro B3): appending messages,
// the chips, free text answered from prepared answers, and the live session behind the status route. The
// window's HTML is in adviserWindow.ts. None of this feeds a calculation (AD-13): replies go into UiState
// as messages, never into a command.
import { type AdviserSession, preparedAnswer } from '../ai/ask';
import { CLIENT_LIMITS, type Fact, type Turn } from '../ai/contract';
import { contextFactsFor, factsFor } from '../ai/facts';
import { isOffTopic } from '../ai/prepared';
import type { FallbackReason } from '../content/adviser';
import { type AdviserTopic, PREPARED, preparedById } from '../content/prepared';
import type { Stage, Step } from '../engine/playthrough';
import {
  ADVISER_CHIPS,
  ADVISER_MESSAGES,
  ADVISER_QUESTION_ID,
  ADVISER_STATUS,
  ADVISER_TYPING,
  adviserMessageHtml,
  chipsHtml,
  messageText,
} from './adviserWindow';
import { setHtml } from './dom';
import type { AdviserMessage, Store } from './store';

/** What the app calls on the adviser window. */
export interface AdviserControl {
  /** Appends the messages not shown yet and scrolls the list to the newest; focus never moves. */
  render(): void;
  /** Writes the chips of a step; called only when the step opens, never on input. */
  showChips(step: AdviserTopic): void;
  /** A chip pressed (story 3.5). */
  chip(el: HTMLElement): void;
  /** Send, or Enter in the field (story 3.6, 3.9). */
  ask(): void;
  /** Story 3.9 (AD-14): asks the status route once, at Start. */
  start(): void;
}

/** What Rådgiver answers about: the open planning step, "bygging" in stage 2 and "debrief" in stage 3. */
export const adviserTopic = (stage: Stage, step: Step): AdviserTopic =>
  stage === 'plan' ? step : stage === 'run' ? 'bygging' : 'debrief';

/** Wires the adviser window in `root` to the store; `session` is the live adviser, or null (story 3.9). */
export function wireAdviser(root: HTMLElement, store: Store, session: AdviserSession | null): AdviserControl {
  const region = (name: string) => root.querySelector<HTMLElement>(`[data-region="${name}"]`);
  // How many of the adviser's messages are in the window; the list is only ever appended to.
  let shownMessages = 0;
  // Story 3.9: whether the model answers, the questions on their way to it, and the recent free-text turns
  // sent as history.
  let live = false;
  let pending = 0;
  const history: Turn[] = [];

  function render(): void {
    const list = region(ADVISER_MESSAGES);
    const { messages } = store.getUi();
    if (!list || shownMessages >= messages.length) return;
    const html = messages.slice(shownMessages).map(adviserMessageHtml).join('');
    shownMessages = messages.length;
    if (html) list.insertAdjacentHTML('beforeend', html);
    list.scrollTop = list.scrollHeight;
  }

  const topic = (): AdviserTopic => adviserTopic(store.get().stage, store.getUi().step);

  /**
   * Free text without a server (story 3.6, FR-17): the question and, in the same update, the nearest
   * prepared answer for the open step, or a steer back to the step when no prepared answer shares a word
   * with it. Like a chip: no network and no command, and it works after approval too. The field is
   * cleared and keeps focus.
   */
  function ask(): void {
    const field = root.querySelector<HTMLInputElement>(`#${ADVISER_QUESTION_ID}`);
    if (!field) return;
    const question = field.value.trim().slice(0, CLIENT_LIMITS.questionChars);
    if (!question) return;
    const { messages, week, hire } = store.getUi();
    const step = topic();
    const facts = factsFor(store.get(), step, week, hire);
    field.value = '';
    field.focus();
    // Story 3.9: with the model live and calls left, the question goes to the server; otherwise (no key,
    // status not yet answered, or the limit used) it is answered at once and nothing waits on the network.
    if (session && live && !session.atLimit()) {
      store.setUi({ messages: [...messages, { kind: 'question', text: question }] });
      // Story 3.14: the model gets the whole plan; a fallback keeps the step's own facts.
      void askModel(session, question, step, facts, contextFactsFor(store.get(), step, week, hire));
      return;
    }
    // FR-17: with the model live but its calls used, the reply says so in one line; with no key it says nothing.
    const reply = preparedReply(question, step, facts, session && live ? 'limit' : undefined);
    remember(question, reply);
    store.setUi({ messages: [...messages, { kind: 'question', text: question }, reply] });
  }

  /**
   * The answer from prepared answers (story 3.6): the nearest prepared answer for the step, or a steer back
   * to the step when no prepared answer shares a word with the question. Also every fallback in story 3.9,
   * which passes `why`: the reason the live path fell back, shown in one line under the reply (FR-17).
   */
  function preparedReply(question: string, step: AdviserTopic, facts: Fact[], why?: FallbackReason): AdviserMessage {
    const reason = why ? { why } : {};
    if (isOffTopic(question, PREPARED)) return { kind: 'steer', step, ...reason };
    const answer = preparedAnswer({ step, question, facts }, PREPARED, 'offline');
    // The answer shown must share a word with the question; the step-only fallback may not (its first
    // chip), and then the steer is the honest reply.
    const chosen = preparedById(answer.preparedId ?? '');
    return chosen && !isOffTopic(question, [chosen])
      ? { kind: 'svar', answerId: answer.preparedId, facts, prepared: true, ...reason }
      : { kind: 'steer', step, ...reason };
  }

  /**
   * Keeps the free-text exchange for the next question's history, at most the contract's six turns. The
   * adviser's text is cut to the server's limit per turn, so a long answer never gets the next question rejected.
   */
  function remember(question: string, reply: AdviserMessage): void {
    // A cut through an emoji would leave a lone high surrogate; it is dropped.
    const text = messageText(reply)
      ?.slice(0, CLIENT_LIMITS.historyChars)
      .replace(/[\uD800-\uDBFF]$/, '');
    history.push({ role: 'user', text: question });
    if (text) history.push({ role: 'adviser', text });
    history.splice(0, Math.max(0, history.length - CLIENT_LIMITS.historyItems));
  }

  /**
   * Story 3.9 (FR-17, AD-12): one question to the language model. "Rådgiver skriver …" shows until the answer
   * comes; the input stays enabled. A reply that passed the figure check shows with its basis; anything else
   * gets the prepared reply, with no error but with the reason in one line (FR-17): the client's reason, or
   * "unavailable" if the session throws. "offline" gets no line. The step and facts are those the question was asked with:
   * `contextFacts` go to the model and guard its reply, `facts` render the fallback.
   */
  async function askModel(
    s: AdviserSession,
    question: string,
    step: AdviserTopic,
    facts: Fact[],
    contextFacts: Fact[],
  ): Promise<void> {
    pending += 1;
    renderStatus();
    let reply: AdviserMessage;
    try {
      const answer = await s.ask({ step, question, facts, contextFacts, history: [...history] });
      reply =
        answer.source === 'model'
          ? { kind: 'modelSvar', text: answer.text, basis: answer.basis }
          : preparedReply(question, step, facts, answer.reason === 'offline' ? undefined : answer.reason);
    } catch {
      reply = preparedReply(question, step, facts, 'unavailable');
    }
    pending -= 1;
    remember(question, reply);
    store.setUi({ messages: [...store.getUi().messages, reply] });
    renderStatus();
  }

  /** The header caption ("Forberedte svar" unless the model answers) and the "Rådgiver skriver …" line. */
  function renderStatus(): void {
    const caption = region(ADVISER_STATUS);
    if (caption) caption.hidden = Boolean(session && live && !session.atLimit());
    const typing = region(ADVISER_TYPING);
    if (typing) typing.hidden = pending === 0;
  }

  return {
    render,
    showChips(step) {
      const chips = region(ADVISER_CHIPS);
      if (chips) setHtml(chips, chipsHtml(step));
    },
    // A chip (story 3.5): the question and its prepared answer, filled from the facts as they are now. No
    // network and no command; it works after approval too, and focus stays on the chip.
    chip(el) {
      const answer = preparedById(el.dataset.answer ?? '');
      if (!answer) return;
      const facts = factsFor(store.get(), answer.step, store.getUi().week, store.getUi().hire);
      store.setUi({
        messages: [
          ...store.getUi().messages,
          { kind: 'question', text: answer.question },
          { kind: 'svar', answerId: answer.id, facts },
        ],
      });
    },
    ask,
    // Story 3.9 (AD-14): until the status route says live, questions are answered from prepared answers;
    // a failing status call counts as not live.
    start() {
      session
        ?.status()
        .then(isLive => {
          live = isLive;
          renderStatus();
        })
        .catch(() => undefined);
    },
  };
}
