// The start screen (story 2.3): title, premise, difficulty and the start button. It sits outside the
// frame (EXPERIENCE: every surface after the start screen shares one frame). Pure HTML; text from content.
import { DESKTOP_NOTICE } from '../../content/frame';
import { DEFAULT_DIFFICULTY, DIFFICULTIES, START } from '../../content/start';
import type { Difficulty } from '../../engine/playthrough';

/** The name shared by the difficulty radios. */
export const DIFFICULTY_NAME = 'difficulty';

const optionHtml = (id: Difficulty) => `
        <label class="difficulty-option">
          <input type="radio" name="${DIFFICULTY_NAME}" value="${id}"${id === DEFAULT_DIFFICULTY ? ' checked' : ''}>
          <span>${DIFFICULTIES[id]}</span>
        </label>`;

export function startHtml(): string {
  const options = (Object.keys(DIFFICULTIES) as Difficulty[]).map(optionHtml).join('');
  return `
<div class="desktop-notice" data-region="desktop-notice">
  <p>${DESKTOP_NOTICE}</p>
</div>
<main class="start-screen" data-region="start">
  <div class="start-card">
    <h1 class="start-title">${START.title}</h1>
    <p class="start-premise">${START.premise}</p>
    <fieldset class="difficulty">
      <legend>${START.difficultyLegend}</legend>${options}
    </fieldset>
    <button type="button" class="button button-primary" data-action="start">${START.start}</button>
  </div>
</main>`;
}
