// @vitest-environment jsdom
// Story 5.6: the debrief's sections 5–8 over example (d), one test per row of the I/O matrix.
import { describe, expect, it } from 'vitest';
import { DEBRIEF_SECTIONS, EVENT_NAME } from '../../content/debrief';
import {
  AI_PATH,
  CONCLUSION,
  conclusionSentences,
  GOAL_TEXT,
  PLAN_NEXT,
  planAgainstActual,
  RISKS,
  TRUST,
} from '../../content/debriefClose';
import { OPTION_NAME } from '../../content/events';
import { BAND_NAME } from '../../content/frame';
import { RESPONSE_NAME, RISK_NAME } from '../../content/risk';
import { params } from '../../engine/data/params';
import type { Goal } from '../../engine/debrief/goals';
import type { DebriefView } from '../../engine/debrief/types';
import { debriefCloseHtml } from './debriefClose';
import { DEBRIEF_FIXTURE } from './debrief.fixture';

const nbsp = (s: string | null | undefined) => (s ?? '').replaceAll(' ', ' ').replace(/\s+/g, ' ').trim();

function render(view: DebriefView): HTMLElement {
  document.body.innerHTML = `<div id="app">${debriefCloseHtml(view)}</div>`;
  return document.querySelector<HTMLElement>('#app')!;
}

const q = (root: ParentNode, sel: string) => root.querySelector<HTMLElement>(sel)!;
const texts = (root: ParentNode, sel: string) => [...root.querySelectorAll(sel)].map(el => nbsp(el.textContent));
const cells = (row: Element) => [...row.querySelectorAll('th, td')].map(c => nbsp(c.textContent));

const goal = (id: Goal['id'], missed: boolean, ranOut?: boolean): Goal => ({
  id,
  missed,
  evidence: [],
  ...(ranOut === undefined ? {} : { ranOut }),
});
const goals = (missed: readonly Goal['id'][], ranOut = false): Goal[] =>
  (['time', 'resources', 'risk', 'ai'] as const).map(id =>
    id === 'risk' ? goal(id, missed.includes(id), ranOut) : goal(id, missed.includes(id)),
  );

describe('the four sections', () => {
  it('come in order, each a section with a named heading', () => {
    const root = render(DEBRIEF_FIXTURE);
    const sections = [...root.querySelectorAll<HTMLElement>('section.debrief-section')];
    expect(sections.map(s => s.dataset.section)).toEqual(['risikoer', 'ai', 'tillit', 'konklusjon']);
    expect(sections.map(s => nbsp(s.querySelector('h2')?.textContent))).toEqual([
      'Risikoer',
      'Din vei mot AI-veien',
      'AI-tillit',
      'Konklusjon',
    ]);
    expect(sections.map(s => s.id)).toEqual(['debrief-risikoer', 'debrief-ai', 'debrief-tillit', 'debrief-konklusjon']);
    expect(Object.values(DEBRIEF_SECTIONS).slice(-4)).toEqual(
      sections.map(s => nbsp(s.querySelector('h2')?.textContent)),
    );
  });

  it('use no exclamation marks, and only band names as badges in the path cards', () => {
    const root = render(DEBRIEF_FIXTURE);
    expect(root.textContent).not.toContain('!');
    expect(texts(root, '[data-section="ai"] .badge').every(b => Object.values(BAND_NAME).includes(b))).toBe(true);
  });
});

describe('Risikoer (FR-25)', () => {
  it('one row per known risk in R10 order: name, response, whether it occurred; one row per event', () => {
    const root = render(DEBRIEF_FIXTURE);
    const risks = [...root.querySelectorAll('tr[data-risk]')].map(cells);
    expect(risks).toEqual([
      [RISK_NAME.E4, RESPONSE_NAME.accept, RISKS.notOccurred],
      [RISK_NAME.E5, RESPONSE_NAME.accept, RISKS.occurred],
      [RISK_NAME.E2, RESPONSE_NAME.accept, RISKS.notOccurred],
      [RISK_NAME.E3, RESPONSE_NAME.accept, RISKS.notOccurred],
    ]);
    expect(RISKS.occurred).toBe('Inntraff');
    expect(RISKS.notOccurred).toBe('Inntraff ikke');
    const events = [...root.querySelectorAll('tr[data-event]')].map(cells);
    expect(events).toEqual([
      [EVENT_NAME.E1, OPTION_NAME.delay],
      [EVENT_NAME.E5, OPTION_NAME.impact],
      [EVENT_NAME.E8, OPTION_NAME.later],
    ]);
    expect(root.querySelector('[data-empty="risks"]')).toBeNull();
  });

  it('a hire shows its workers, a different response its name', () => {
    const root = render({
      ...DEBRIEF_FIXTURE,
      risks: [{ id: 'E4', response: 'reduce', occurred: true }],
      events: [{ id: 'E1', option: 'hire', h: 8 }],
    });
    expect(cells(q(root, 'tr[data-risk="E4"]'))[1]).toBe(RESPONSE_NAME.reduce);
    expect(cells(q(root, 'tr[data-event="E1"]'))[1]).toBe(`${OPTION_NAME.hire} (8 arbeidere)`);
  });

  it('«Inntraff» is a warning only when the risk was accepted; handled is neutral, not occurred is ok', () => {
    const root = render({
      ...DEBRIEF_FIXTURE,
      risks: [
        { id: 'E4', response: 'accept', occurred: true },
        { id: 'E5', response: 'reduce', occurred: true },
        { id: 'E2', response: 'reduce', occurred: false },
      ],
    });
    const badge = (id: string) => q(root, `tr[data-risk="${id}"] .badge`).className;
    expect(badge('E4')).toBe('badge badge-warn');
    expect(badge('E5')).toBe('badge badge-neutral');
    expect(badge('E2')).toBe('badge badge-ok');
  });

  it('no risk occurred: «Ingen av risikoene inntraff.» above the rows', () => {
    const root = render({ ...DEBRIEF_FIXTURE, risks: DEBRIEF_FIXTURE.risks.map(r => ({ ...r, occurred: false })) });
    const empty = q(root, '[data-empty="risks"]');
    expect(nbsp(empty.textContent)).toBe('Ingen av risikoene inntraff.');
    expect(
      empty.compareDocumentPosition(q(root, 'table.debrief-risks')) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(root.querySelectorAll('tr[data-risk]')).toHaveLength(4);
  });

  it('no events: no events heading and no events table; the risks still show', () => {
    const root = render({ ...DEBRIEF_FIXTURE, events: [] });
    expect(root.querySelector('table.debrief-events')).toBeNull();
    expect(root.querySelector('[data-section="risikoer"] .debrief-subtitle')).toBeNull();
    expect(root.textContent).not.toContain(RISKS.eventsTitle);
    expect(root.querySelectorAll('tr[data-risk]')).toHaveLength(4);
  });

  it('both tables have an accessible name: the section heading and the events heading', () => {
    const root = render(DEBRIEF_FIXTURE);
    const name = (sel: string) =>
      nbsp(document.getElementById(q(root, sel).getAttribute('aria-labelledby')!)?.textContent);
    expect(name('table.debrief-risks')).toBe(DEBRIEF_SECTIONS.risikoer);
    expect(name('table.debrief-events')).toBe(RISKS.eventsTitle);
  });
});

describe('Din vei mot AI-veien (FR-26)', () => {
  it('both paths show final week and cost with their bands against the targets (examples (d) and (l))', () => {
    const root = render(DEBRIEF_FIXTURE);
    const mine = q(root, '[data-path="mine"]');
    const ai = q(root, '[data-path="ai"]');
    expect(nbsp(q(mine, '.path-title').textContent)).toBe('Din vei');
    expect(nbsp(q(ai, '.path-title').textContent)).toBe('AI-veien');
    expect(nbsp(q(mine, '[data-cell="week"]').textContent)).toBe('uke 69 Litt over mål uke 67');
    expect(nbsp(q(mine, '[data-cell="cost"]').textContent)).toBe('174,4 MNOK Litt over mål 171,0 MNOK');
    expect(nbsp(q(ai, '[data-cell="week"]').textContent)).toBe('uke 65 På mål mål uke 67');
    expect(nbsp(q(ai, '[data-cell="cost"]').textContent)).toBe('172,8 MNOK Litt over mål 171,0 MNOK');
    expect(q(ai, '[data-cell="week"] .badge').dataset.band).toBe('on');
    expect(q(ai, '[data-cell="cost"] .badge').dataset.band).toBe('slightly');
  });

  it('F7: the intro says AI-veien is the AI’s own plan on the same plot and draws; no Rådgivers egen plan line', () => {
    const root = render(DEBRIEF_FIXTURE);
    expect(root.textContent).toContain(AI_PATH.intro);
    expect(AI_PATH.intro).toContain('samme tomt og samme trekning');
    expect(AI_PATH.intro).not.toContain('samme planen');
    expect(root.querySelector('[data-path="adviser"]')).toBeNull();
  });

  it('round 2: shows the AI’s plan in one line and its choice at each of its events', () => {
    const root = render(DEBRIEF_FIXTURE);
    const box = q(root, '[data-ai-decisions]');
    expect(nbsp(q(box, '.debrief-ai-plan').textContent)).toMatch(/^AI-ens plan: ferdig uke 67 til 1\d\d,\d MNOK\.$/);
    expect(texts(box, '.debrief-ai-choices li')).toEqual(['Overskridelse av anslaget: Overtid']);
    const none = render({ ...DEBRIEF_FIXTURE, aiEvents: [] });
    expect(nbsp(q(none, '[data-empty="ai-events"]').textContent)).toBe(AI_PATH.noEvents);
  });
});

describe('AI-tillit (FR-28)', () => {
  const figures = (root: HTMLElement) =>
    (['recommendations', 'followed', 'right', 'rightNotFollowed'] as const).map(id => [
      nbsp(q(root, `[data-trust="${id}"] dt`).textContent),
      nbsp(q(root, `[data-trust="${id}"] dd`).textContent),
    ]);

  it('example (d): Anbefalinger 9 · Fulgt 1 · Riktige 7 · Riktige, men ikke fulgt 6', () => {
    expect(figures(render(DEBRIEF_FIXTURE))).toEqual([
      ['Anbefalinger', '9'],
      ['Fulgt', '1'],
      ['Riktige', '7'],
      ['Riktige, men ikke fulgt', '6'],
    ]);
  });

  it('no recommendations: the four figures show 0, no division', () => {
    const trust = { recommendations: 0, followed: 0, right: 0, rightNotFollowed: 0, records: [] };
    const root = render({ ...DEBRIEF_FIXTURE, trust });
    expect(figures(root).map(([, v]) => v)).toEqual(['0', '0', '0', '0']);
    expect(root.textContent).not.toMatch(/NaN|Infinity/);
  });

  it('says what "riktig" means, with S25 from params', () => {
    const note = nbsp(q(render(DEBRIEF_FIXTURE), '[data-section="tillit"] .debrief-note').textContent);
    expect(note).toBe(nbsp(TRUST.note));
    expect(note).toContain(`avvek høyst ${params.S25.value} % fra forslaget`);
  });
});

describe('Konklusjon (FR-27)', () => {
  const conclusion = (root: HTMLElement) => nbsp(q(root, '.debrief-conclusion').textContent);
  const nextLines = (root: HTMLElement) => texts(root, '.debrief-next li');
  // The fixture's approved plan says week 53 (incl. 4 reserve weeks), the building was finished in week 69: a gap of
  // 16 weeks, large (≥ 3), so the plan sentence leads and the estimating advice is added (round 2, exp).
  const WEEKS = {
    plan: DEBRIEF_FIXTURE.planResult.plan.week,
    final: DEBRIEF_FIXTURE.final.week,
    reserveWeeks: 4,
    reserveCost: 3_000_000,
  };
  const PLAN_LINE = 'Planen din sa ferdig uke 53 med tidsreserven, bygget ble ferdig uke 69.';

  it('two of four goals missed: one sentence names exactly those two; one «Neste gang:» line each, in order', () => {
    const view = {
      ...DEBRIEF_FIXTURE,
      bands: { cost: 'slightly', week: 'on' },
      goals: goals(['time', 'risk']),
    } as const;
    const root = render(view);
    expect(conclusion(root)).toBe(
      `${PLAN_LINE} Du endte litt over på kostnad og innenfor målet på tid. Du bommet på to læringsmål: tid koster penger og risiko kan styres.`,
    );
    expect(nextLines(root)).toEqual([
      `Tid koster penger. Neste gang: En uke forsinkelse koster 0,3 MNOK i rigg og drift. Sammenlign det med prisen for å hente den inn. ${PLAN_NEXT}`,
      'Risiko kan styres. Neste gang: Se på forventet kostnad når du velger tiltak, og sett av nok reserve.',
    ]);
    expect([...root.querySelectorAll<HTMLElement>('.debrief-next li')].map(li => li.dataset.goal)).toEqual([
      'time',
      'risk',
    ]);
  });

  it('the reserve ran out: the conclusion says so, as its fourth sentence', () => {
    const root = render({ ...DEBRIEF_FIXTURE, goals: goals(['risk'], true) });
    const s = conclusionSentences(DEBRIEF_FIXTURE.bands, goals(['risk'], true), WEEKS);
    expect(s).toHaveLength(4);
    expect(s[3]).toBe('Reserven tok slutt før bygget var ferdig.');
    expect(conclusion(root)).toContain('Reserven tok slutt før bygget var ferdig.');
    expect(conclusion(root)).toContain('Du bommet på ett læringsmål: risiko kan styres.');
  });

  it('round 2: with no reserve set aside, the conclusion says so instead of "ran out"', () => {
    const s = conclusionSentences(DEBRIEF_FIXTURE.bands, goals(['risk'], true), { ...WEEKS, reserveCost: 0 });
    expect(s[3]).toBe('Du satte ikke av reserve.');
  });

  it('no missed goals: «Du bommet ikke på noen læringsmål.»; only the plan advice when the plan gap is large', () => {
    const root = render({ ...DEBRIEF_FIXTURE, goals: goals([]) });
    expect(conclusion(root)).toBe(
      `${PLAN_LINE} Du endte litt over både på kostnad og tid. Du bommet ikke på noen læringsmål.`,
    );
    expect(nextLines(root)).toEqual([`Anslag. Neste gang: ${PLAN_NEXT}`]);
    expect(q(root, '.debrief-next li').dataset.next).toBe('plan');
    // On the plan's week: no "Neste gang" at all.
    const onPlan = render({ ...DEBRIEF_FIXTURE, final: { ...DEBRIEF_FIXTURE.final, week: 53 }, goals: goals([]) });
    expect(onPlan.querySelector('.debrief-next')).toBeNull();
    expect(onPlan.textContent).not.toContain(CONCLUSION.next);
  });

  it('round 3: a large plan gap gives the estimating advice only when an estimate was well below its reference', () => {
    // Used every suggestion and still finished 16 weeks after the plan: no advice to compare with the references.
    const suggested = { ...DEBRIEF_FIXTURE, estimateBelowReference: false };
    expect(render({ ...suggested, goals: goals([]) }).querySelector('.debrief-next')).toBeNull();
    const timeMissed = render({ ...suggested, goals: goals(['time']) });
    expect(nextLines(timeMissed)).toEqual([
      'Tid koster penger. Neste gang: En uke forsinkelse koster 0,3 MNOK i rigg og drift. Sammenlign det med prisen for å hente den inn.',
    ]);
    expect(timeMissed.textContent).not.toContain(PLAN_NEXT);
    // An estimate well below its reference: the advice, with its own lead-in when time was not missed.
    expect(nextLines(render({ ...DEBRIEF_FIXTURE, goals: goals([]) }))).toEqual([`Anslag. Neste gang: ${PLAN_NEXT}`]);
    expect(PLAN_NEXT).not.toContain('Sammenlign');
  });

  it('R1 F9: the plan week against the finish week; it leads when the gap is large (round 2)', () => {
    // Test round 1: a plan of about 5 weeks finished within week 67 and read as good. 17 weeks is the shortest plan the
    // fields now accept (permit 12, the rest 1); finished in week 67 it is on target, so this sentence carries the gap.
    const s = conclusionSentences({ cost: 'on', week: 'on' }, goals([]), { plan: 17, final: 67 });
    expect(s).toEqual([
      'Planen din sa ferdig uke 17, bygget ble ferdig uke 67.',
      'Du endte innenfor målet både på kostnad og tid.',
      CONCLUSION.none,
    ]);
    expect(planAgainstActual(17, 67)).toBe(s[0]);
    // Playtest of 97cc61f: the same band on both is said once; different bands keep both.
    expect(conclusionSentences({ cost: 'clearly', week: 'clearly' }, goals([]), { plan: 65, final: 67 })[0]).toBe(
      'Du endte klart over både på kostnad og tid.',
    );
    expect(conclusionSentences({ cost: 'clearly', week: 'on' }, goals([]), { plan: 65, final: 67 })[0]).toBe(
      'Du endte klart over på kostnad og innenfor målet på tid.',
    );
    // A gap under 3 weeks stays after the band sentence.
    expect(conclusionSentences({ cost: 'on', week: 'on' }, goals([]), { plan: 65, final: 67 })[1]).toBe(
      'Planen din sa ferdig uke 65, bygget ble ferdig uke 67.',
    );
    // Finished in the week the plan said, and earlier than planned.
    expect(planAgainstActual(53, 53)).toBe('Bygget ble ferdig uke 53, som planen din sa.');
    expect(planAgainstActual(60, 55)).toBe('Planen din sa ferdig uke 60, bygget ble ferdig uke 55.');
    // The rendered conclusion reads its weeks from the view: the approved plan (Resultat's "planlagt") and the final week.
    const root = render({ ...DEBRIEF_FIXTURE, final: { ...DEBRIEF_FIXTURE.final, week: 53 }, goals: goals([]) });
    expect(conclusion(root)).toContain('Bygget ble ferdig uke 53, som planen din sa.');
  });

  it('example (d): 4 sentences naming plan against actual, time, risk and AI advice; three «Neste gang» lines in §4.10 order', () => {
    const root = render(DEBRIEF_FIXTURE);
    const s = conclusionSentences(DEBRIEF_FIXTURE.bands, DEBRIEF_FIXTURE.goals, WEEKS);
    expect(s).toEqual([
      PLAN_LINE,
      'Du endte litt over både på kostnad og tid.',
      'Du bommet på tre læringsmål: tid koster penger, risiko kan styres og AI-råd bør veies.',
      'Reserven tok slutt før bygget var ferdig.',
    ]);
    expect(conclusion(root)).toBe(s.join(' '));
    expect(nextLines(root).map(l => l.split('.')[0])).toEqual([
      'Tid koster penger',
      'Risiko kan styres',
      'AI-råd bør veies',
    ]);
  });

  it('every goal has a name, an inline name and advice; all four missed names all four', () => {
    const s = conclusionSentences(DEBRIEF_FIXTURE.bands, goals(['time', 'resources', 'risk', 'ai']), WEEKS);
    expect(s[2]).toBe(
      `Du bommet på fire læringsmål: ${GOAL_TEXT.time.inline}, ${GOAL_TEXT.resources.inline}, ${GOAL_TEXT.risk.inline} og ${GOAL_TEXT.ai.inline}.`,
    );
    expect(s).toHaveLength(3);
  });
});
