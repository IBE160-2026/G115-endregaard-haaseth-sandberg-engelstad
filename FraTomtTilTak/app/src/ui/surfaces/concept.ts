// The Konsept step (story 2.5 fills it). Until then only its heading, so focus has somewhere to land.
import { STEPS } from '../../content/frame';

export function conceptHtml(): string {
  return `
<h2 class="step-title" tabindex="-1">${STEPS.konsept}</h2>`;
}
