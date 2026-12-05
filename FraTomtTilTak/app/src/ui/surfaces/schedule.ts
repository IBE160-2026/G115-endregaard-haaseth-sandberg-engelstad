// The steps after Konsept (stories 2.6 and 2.8–2.9 fill them). Until then only the step's heading, so
// "Neste: Tidsplan" on Konsept has somewhere to land and focus has a target.
import { STEPS } from '../../content/frame';
import type { Step } from '../../engine/playthrough';

export function placeholderHtml(step: Exclude<Step, 'oppdrag' | 'konsept'>): string {
  return `
<h2 class="step-title" tabindex="-1">${STEPS[step]}</h2>`;
}
