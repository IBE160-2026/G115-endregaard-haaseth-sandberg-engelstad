// The debrief's sections 5–8 (story 5.6, FR-25–FR-28): Risikoer, Din vei mot AI-veien, AI-tillit and
// Konklusjon. Pure HTML builders over the DebriefView: every figure comes from the engine, every word from
// content. Status is always in words; colour only repeats it.

import { EVENT_NAME, targetCost, targetWeek } from '../../content/debrief';
import {
  AI_PATH,
  CONCLUSION,
  conclusionSentences,
  eventChoice,
  GOAL_TEXT,
  PLAN_NEXT,
  planGapLarge,
  RISKS,
  TRUST,
} from '../../content/debriefClose';
import { PATHS } from '../../content/execution';
import { formatNokAsMnok, formatWeek } from '../../content/format';
import { RESPONSE_NAME, RISK_NAME } from '../../content/risk';
import type { DebriefView } from '../../engine/debrief/types';
import { bandBadge } from './concept';
import { section, sectionId } from './debrief';

const head = (cols: readonly string[]) =>
  `<thead><tr>${cols.map(c => `<th scope="col" class="debrief-col">${c}</th>`).join('')}</tr></thead>`;

/** «Inntraff» is a warning only when she accepted the risk; a handled risk that occurred is neutral. */
const occurredClass = (r: DebriefView['risks'][number]) =>
  !r.occurred ? 'badge-ok' : r.response === 'accept' ? 'badge-warn' : 'badge-neutral';

/** Risikoer: the known risks in R10 order, then the events in firing order. */
function risksHtml(view: DebriefView): string {
  const none = view.risks.some(r => r.occurred) ? '' : `<p class="debrief-empty" data-empty="risks">${RISKS.none}</p>`;
  const risks = view.risks
    .map(
      r => `
      <tr data-risk="${r.id}"${r.occurred ? ' data-occurred' : ''}><th scope="row" class="debrief-cell">${RISK_NAME[r.id]}</th><td class="debrief-cell">${RESPONSE_NAME[r.response]}</td><td class="debrief-cell"><span class="badge ${occurredClass(r)}">${r.occurred ? RISKS.occurred : RISKS.notOccurred}</span></td></tr>`,
    )
    .join('');
  const events = view.events
    .map(
      e =>
        `<tr data-event="${e.id}"><th scope="row" class="debrief-cell">${EVENT_NAME[e.id]}</th><td class="debrief-cell">${eventChoice(e)}</td></tr>`,
    )
    .join('');
  const id = sectionId('risikoer');
  // No events (every risk avoided, no overrun): no heading over an empty table.
  const eventsTable = events
    ? `
  <h3 class="debrief-subtitle" id="${id}-events">${RISKS.eventsTitle}</h3>
  <table class="debrief-rows debrief-events" aria-labelledby="${id}-events">${head(RISKS.eventsHead)}<tbody>${events}</tbody></table>`
    : '';
  return section(
    'risikoer',
    `
  <p class="debrief-intro">${RISKS.intro}</p>${none}
  <table class="debrief-rows debrief-risks" aria-labelledby="${id}-title">${head(RISKS.risksHead)}<tbody>${risks}</tbody></table>${eventsTable}`,
  );
}

/** One path: final week and cost, each with its target and band. */
function pathCardHtml(
  id: 'mine' | 'ai',
  result: DebriefView['final'],
  bands: DebriefView['bands'],
  targets: DebriefView['targets'],
): string {
  return `
    <div class="path-card" data-path="${id}">
      <h3 class="path-title">${PATHS[id]}</h3>
      <dl class="path-figures">
        <dt>${PATHS.week}</dt><dd class="debrief-path-value" data-cell="week"><span class="debrief-path-figure">${formatWeek(result.week)}</span>${bandBadge(bands.week)} <span class="debrief-target">${targetWeek(targets.week)}</span></dd>
        <dt>${PATHS.cost}</dt><dd class="debrief-path-value" data-cell="cost"><span class="debrief-path-figure">${formatNokAsMnok(result.cost)}</span>${bandBadge(bands.cost)} <span class="debrief-target">${targetCost(targets.cost)}</span></dd>
      </dl>
    </div>`;
}

function aiHtml(view: DebriefView): string {
  return section(
    'ai',
    `
  <p class="debrief-intro">${AI_PATH.intro}</p>
  <div class="path-cards">${pathCardHtml('mine', view.final, view.bands, view.targets)}${pathCardHtml('ai', view.ai, view.aiBands, view.targets)}
  </div>${aiDecisionsHtml(view)}`,
  );
}

/** Round 2 (exp): AI-veien's plan in one line and its choice at each of its events, compactly. */
function aiDecisionsHtml(view: DebriefView): string {
  const choices = view.aiEvents.length
    ? `<ul class="debrief-ai-choices">${view.aiEvents
        .map(e => `<li data-event="${e.id}">${EVENT_NAME[e.id]}: ${eventChoice(e)}</li>`)
        .join('')}</ul>`
    : `<p class="debrief-empty" data-empty="ai-events">${AI_PATH.noEvents}</p>`;
  return `
  <div class="debrief-ai-decisions" data-ai-decisions>
    <p class="debrief-ai-plan">${AI_PATH.plan(view.aiPlan.week, view.aiPlan.cost)}</p>
    <h3 class="debrief-subtitle">${AI_PATH.choicesTitle}</h3>${choices}
  </div>`;
}

/** AI-tillit: the four counts R27 gives; counts only, so no share and no division. */
function trustHtml(view: DebriefView): string {
  const t = view.trust;
  const item = (id: 'recommendations' | 'followed' | 'right' | 'rightNotFollowed') => `
    <div class="debrief-trust-item" data-trust="${id}"><dt class="debrief-trust-label">${TRUST[id]}</dt><dd class="debrief-trust-value">${t[id]}</dd></div>`;
  return section(
    'tillit',
    `
  <p class="debrief-intro">${TRUST.intro}</p>
  <dl class="debrief-trust">${item('recommendations')}${item('followed')}${item('right')}${item('rightNotFollowed')}
  </dl>
  <p class="debrief-note">${TRUST.note}</p>`,
  );
}

/** Konklusjon: 3–4 sentences, then one "Neste gang" per missed goal in §4.10 order. */
function conclusionHtml(view: DebriefView): string {
  const weeks = {
    plan: view.planResult.plan.week,
    final: view.final.week,
    reserveWeeks: view.planResult.reserve.weeks,
    reserveCost: view.bridge.reserve.budget,
  };
  // Round 2 (exp): a large plan gap adds the estimating advice under "Tid koster penger" (PLAN_NEXT says why).
  // Round 3: only when an approved estimate was well below its reference; a player who used the suggestions
  // gets no advice to compare them with the references.
  const planAdvice = planGapLarge(weeks.plan, weeks.final) && view.estimateBelowReference;
  const timeMissed = view.goals.some(g => g.id === 'time' && g.missed);
  const next = view.goals
    .filter(g => g.missed)
    .map(
      g =>
        `<li data-goal="${g.id}"><strong>${GOAL_TEXT[g.id].name}.</strong> ${CONCLUSION.next} ${GOAL_TEXT[g.id].next}${g.id === 'time' && planAdvice ? ` ${PLAN_NEXT}` : ''}</li>`,
    )
    .join('');
  const planOnly =
    planAdvice && !timeMissed
      ? `<li data-goal="time" data-next="plan"><strong>${CONCLUSION.estimates}</strong> ${CONCLUSION.next} ${PLAN_NEXT}</li>`
      : '';
  const items = planOnly + next;
  return section(
    'konklusjon',
    `
  <p class="debrief-conclusion">${conclusionSentences(view.bands, view.goals, weeks).join(' ')}</p>${items ? `<ul class="debrief-next">${items}</ul>` : ''}`,
  );
}

/** Sections 5–8 in order; the page puts them after Plan mot faktisk and before the log download. */
export function debriefCloseHtml(view: DebriefView): string {
  return `${risksHtml(view)}${aiHtml(view)}${trustHtml(view)}${conclusionHtml(view)}`;
}
