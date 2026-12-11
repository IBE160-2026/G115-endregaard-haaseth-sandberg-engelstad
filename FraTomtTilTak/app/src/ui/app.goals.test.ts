// @vitest-environment jsdom
// R1 follow-up F11: the four learning goals at the start (the site-office meeting) and on demand from the top
// bar, by the same names the debrief's conclusion uses (one source, content/goals.ts).
import { afterEach, describe, expect, it } from 'vitest';
import { conclusionSentences, GOAL_TEXT } from '../content/debriefClose';
import { formatNokAsMnok } from '../content/format';
import { GOAL_ORDER, GOALS, LEARNING_GOALS } from '../content/goals';
import { MEETING } from '../content/meeting';
import { params } from '../engine/data/params';
import type { GoalId } from '../engine/debrief/goals';
import type { Difficulty } from '../engine/playthrough';
import { type AppDeps, mountApp } from './app';

const q = <T extends HTMLElement = HTMLElement>(root: HTMLElement, s: string) => root.querySelector<T>(s)!;
const deps: AppDeps = { now: () => Date.UTC(2026, 11, 11, 12, 0, 0), seed: () => 1 };

function started(difficulty: Difficulty = 'medium') {
  window.history.replaceState(null, '', '/?ramme&seed=1');
  document.body.innerHTML = '<div id="app"></div>';
  const root = q(document.body, '#app');
  mountApp(root, deps);
  q<HTMLInputElement>(root, `input[name="difficulty"][value="${difficulty}"]`).click();
  q(root, '[data-action="start"]').click();
  return root;
}

const goalsIn = (root: HTMLElement, scope: string) =>
  [...root.querySelectorAll<HTMLElement>(`${scope} .goals-list li`)].map(li => ({
    id: li.dataset.goal,
    text: li.textContent,
  }));

const expected = GOAL_ORDER.map(id => ({ id, text: `${LEARNING_GOALS[id].name}. ${LEARNING_GOALS[id].practise}` }));
const layer = (root: HTMLElement) => q(root, '[data-region="dialog"]');

afterEach(() => {
  window.history.replaceState(null, '', '/');
  document.body.innerHTML = '';
});

describe('R1 F11 the learning goals: one source for start and end', () => {
  it('names the four goals in R28 order with the debrief names, and no exclamation marks', () => {
    expect(GOAL_ORDER).toEqual(['time', 'resources', 'risk', 'ai']);
    const names = ['Tid koster penger', 'Ressurser har grenser', 'Risiko kan styres', 'AI-råd bør veies'];
    expect(GOAL_ORDER.map(id => LEARNING_GOALS[id].name)).toEqual(names);
    expect(GOAL_ORDER.map(id => GOAL_TEXT[id].name)).toEqual(names);
    expect(Object.keys(LEARNING_GOALS).sort()).toEqual([...GOAL_ORDER].sort());
    expect(Object.keys(GOAL_TEXT).sort()).toEqual([...GOAL_ORDER].sort());
    for (const id of GOAL_ORDER as GoalId[]) expect(GOAL_TEXT[id].inline).toBe(LEARNING_GOALS[id].inline);
    // The time goal quotes the same weekly figure as the debrief's advice for it.
    expect(LEARNING_GOALS.time.practise).toContain(formatNokAsMnok(params.S14.value));
    expect(GOAL_TEXT.time.next).toContain(formatNokAsMnok(params.S14.value));
    const all = [...Object.values(GOALS), ...Object.values(LEARNING_GOALS).flatMap(g => Object.values(g))];
    expect(all.join(' ')).not.toContain('!');
  });

  it('leaves the goal sentence word for word as before, now after the plan-against-actual sentence (R1 F9)', () => {
    const goals = GOAL_ORDER.map(id => ({ id, missed: true, evidence: [] }));
    const s = conclusionSentences({ cost: 'on', week: 'slightly' }, goals, { plan: 17, final: 67 });
    // A 50-week gap is large, so the plan sentence leads (round 2, exp).
    expect(s[0]).toBe('Planen din sa ferdig uke 17, bygget ble ferdig uke 67.');
    expect(s[2]).toBe(
      'Du bommet på fire læringsmål: tid koster penger, ressurser har grenser, risiko kan styres og AI-råd bør veies.',
    );
  });
});

describe('R1 F11 the learning goals in the game', () => {
  it.each(['easy', 'medium', 'hard'] as const)(
    'the meeting shows the four goals from line 1 on %s, and the meeting still runs line by line',
    difficulty => {
      const root = started(difficulty);
      expect(root.querySelectorAll('.meeting-line')).toHaveLength(1);
      expect(q(root, '.meeting-goals-title').textContent).toBe(GOALS.title);
      expect(goalsIn(root, '.meeting-goals')).toEqual(expected);
      expect(q(root, '.goals-later').textContent).toBe(GOALS.later);
      q(root, '[data-action="meetingNext"]').click();
      expect(root.querySelectorAll('.meeting-line')).toHaveLength(2);
      expect(q(root, '[data-action="meetingNext"]').textContent).toBe(MEETING.next);
      expect(root.querySelectorAll('.meeting-goals')).toHaveLength(1);
    },
  );

  it('"Hopp over" still opens Konsept, and the top bar opens the goals; Esc closes and returns focus', () => {
    const root = started();
    q(root, '[data-action="meetingSkip"]').click();
    expect(root.querySelector('[data-action="conceptNext"]')).not.toBeNull();
    expect(root.querySelector('.meeting-goals')).toBeNull();
    const button = q(root, '.top-bar [data-action="goals"]');
    expect(button.textContent).toBe(GOALS.button);
    button.click();
    expect(layer(root).hidden).toBe(false);
    expect(q(root, '.dialog-goals .dialog-title').textContent).toBe(GOALS.title);
    expect(goalsIn(root, '.dialog-goals')).toEqual(expected);
    expect(document.activeElement?.getAttribute('data-action')).toBe('closeGoals');
    expect(q(root, '.app-frame').hasAttribute('inert')).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(layer(root).hidden).toBe(true);
    expect(q(root, '.app-frame').hasAttribute('inert')).toBe(false);
    expect(document.activeElement?.getAttribute('data-action')).toBe('goals');
    expect(root.querySelector('[data-action="conceptNext"]')).not.toBeNull();
  });

  it('opens from the top bar during the meeting too, and "Lukk" leaves the meeting where it was', () => {
    const root = started();
    q(root, '[data-action="meetingNext"]').click();
    q(root, '[data-action="goals"]').click();
    q(root, '[data-action="closeGoals"]').click();
    expect(layer(root).hidden).toBe(true);
    expect(document.activeElement?.getAttribute('data-action')).toBe('goals');
    expect(root.querySelectorAll('.meeting-line')).toHaveLength(2);
  });
});
