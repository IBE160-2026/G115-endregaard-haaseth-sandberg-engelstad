// The four learning goals (R1 follow-up F11): a block in the site-office meeting, and a dialog the top
// bar's "Læringsmål" opens in every stage. The dialog shares the decision log's layer, scrim and key
// handling (ui/app.ts). Pure HTML; text from content/goals.ts, the debrief's source for the goal names.

import { GOAL_ORDER, GOALS, LEARNING_GOALS } from '../../content/goals';

export const GOALS_IDS = { meeting: 'meeting-goals-title', dialog: 'goals-dialog-title' } as const;

/** The four goals in R28 order: the name, then what the student practises. */
export const goalsListHtml = () =>
  `<ul class="goals-list">${GOAL_ORDER.map(
    id =>
      `<li data-goal="${id}"><strong class="goals-name">${LEARNING_GOALS[id].name}.</strong> ${LEARNING_GOALS[id].practise}</li>`,
  ).join('')}</ul>`;

/** The block under the meeting's lines, shown from line 1. */
export const meetingGoalsHtml = () => `
  <section class="meeting-goals" data-region="meeting-goals" aria-labelledby="${GOALS_IDS.meeting}">
    <h3 class="meeting-goals-title" id="${GOALS_IDS.meeting}">${GOALS.title}</h3>
    <p class="goals-intro">${GOALS.intro}</p>
    ${goalsListHtml()}
    <p class="goals-later">${GOALS.later}</p>
  </section>`;

/** The dialog the top bar's "Læringsmål" opens. */
export const goalsDialogHtml = () => `
<div class="scrim"></div>
<div class="dialog dialog-goals" role="dialog" aria-modal="true" aria-labelledby="${GOALS_IDS.dialog}">
  <h2 class="dialog-title" id="${GOALS_IDS.dialog}">${GOALS.title}</h2>
  <p class="goals-intro">${GOALS.intro}</p>
  ${goalsListHtml()}
  <div class="action-row">
    <button type="button" class="button button-secondary" data-action="closeGoals">${GOALS.close}</button>
  </div>
</div>`;
