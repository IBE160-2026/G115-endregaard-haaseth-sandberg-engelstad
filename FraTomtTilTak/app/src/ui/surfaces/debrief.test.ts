// @vitest-environment jsdom
// Story 5.4: the debrief's first three sections over examples (d) and (k), one test per I/O row.
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../landing', () => ({ mountLanding: vi.fn() }));

import { BAND_NAME } from '../../content/frame';
import { BRIDGE, DEBRIEF_SECTIONS, IMPACT, planGapCost } from '../../content/debrief';
import { shownNokDifference } from '../../content/format';
import { params } from '../../engine/data/params';
import type { DebriefView, ImpactRow } from '../../engine/debrief/types';
import { costBand, weekBand } from '../../engine/targets';
import { mountApp } from '../app';
import { debriefFiguresHtml, debriefRailHtml } from '../frame';
import { bridgeBars, debriefHtml, shownCauseTenths } from './debrief';
import { debriefCloseHtml } from './debriefClose';
import { DEBRIEF_FIXTURE } from './debrief.fixture';

const nbsp = (s: string | null | undefined) => (s ?? '').replaceAll(' ', ' ').replace(/\s+/g, ' ').trim();

function render(html: string): HTMLElement {
  document.body.innerHTML = `<div id="app">${html}</div>`;
  return document.querySelector<HTMLElement>('#app')!;
}

/** Stage 3's parts as the app shows them: top bar, rail, a stand-in for section 4 (5.5), then 5–8 (5.6). */
const stage3Html = (view: DebriefView) => `
<header class="top-bar"><div class="key-figures">${debriefFiguresHtml(view)}</div></header>
<nav class="step-rail"><ol class="steps">${debriefRailHtml()}</ol></nav>
${debriefHtml(view, `<section class="card debrief-section" id="debrief-plan" aria-labelledby="debrief-plan-title"><h2 id="debrief-plan-title">${DEBRIEF_SECTIONS.plan}</h2></section>${debriefCloseHtml(view)}`)}`;

const q = (root: ParentNode, sel: string) => root.querySelector<HTMLElement>(sel)!;
const texts = (root: ParentNode, sel: string) => [...root.querySelectorAll(sel)].map(el => nbsp(el.textContent));

describe('the fixture (examples (d) and (k))', () => {
  it('copies (d): target 171.000, final 174.354 at week 69 against 67, reserve 3.000 of 3.000', () => {
    const v = DEBRIEF_FIXTURE;
    expect(v.targets).toEqual({ cost: 171_000_000, week: 67 });
    expect(v.final).toEqual({ cost: 174_354_000, week: 69 });
    expect(v.bridge.causes.map(c => [c.cause, c.nok])).toEqual([
      ['plan', -7_646_000],
      ['estimate', 4_800_000],
      ['events', 5_536_000],
      ['decisions', 664_000],
    ]);
    expect(v.bridge.reserve).toEqual({ budget: 3_000_000, used: 3_000_000 });
  });

  it('the causes sum to final − target', () => {
    const sum = DEBRIEF_FIXTURE.bridge.causes.reduce((s, c) => s + c.nok, 0);
    expect(sum).toBe(DEBRIEF_FIXTURE.final.cost - DEBRIEF_FIXTURE.targets.cost);
    expect(sum).toBe(3_354_000);
  });

  it('the bands come from costBand and weekBand: both slightly over', () => {
    const { final, targets, bands } = DEBRIEF_FIXTURE;
    expect(bands).toEqual({ cost: costBand(final.cost, targets), week: weekBand(final.week, targets) });
    expect(bands).toEqual({ cost: 'slightly', week: 'slightly' });
  });

  it('copies (k): ten rows ranked by absolute cost, rows 4–10 small, estimate rows sum to cause 2', () => {
    const rows = DEBRIEF_FIXTURE.impact;
    expect(rows).toHaveLength(10);
    expect(rows.map(r => r.small)).toEqual([false, false, false, true, true, true, true, true, true, true]);
    const abs = rows.map(r => Math.abs(r.nok));
    expect(abs).toEqual([...abs].sort((a, b) => b - a));
    const estimates = rows.filter(r => r.basis === 'estimate');
    expect(estimates.reduce((s, r) => s + r.nok, 0)).toBe(DEBRIEF_FIXTURE.bridge.causes[1].nok);
    expect(estimates.reduce((s, r) => s + r.weeks, 0)).toBe(16);
  });
});

describe('Resultat (example (d))', () => {
  it('shows "174,4 MNOK" Litt over and "uke 69" Litt over; the top bar the same', () => {
    const root = render(stage3Html(DEBRIEF_FIXTURE));
    const cost = q(root, '[data-section="resultat"] [data-result="cost"]');
    const week = q(root, '[data-section="resultat"] [data-result="week"]');
    expect(nbsp(q(cost, '.debrief-figure').textContent)).toBe('174,4 MNOK');
    expect(nbsp(q(cost, '.badge').textContent)).toBe(BAND_NAME.slightly);
    expect(nbsp(q(week, '.debrief-figure').textContent)).toBe('uke 69');
    expect(nbsp(q(week, '.badge').textContent)).toBe(BAND_NAME.slightly);

    const topCost = q(root, '.top-bar [data-figure="cost"]');
    const topWeek = q(root, '.top-bar [data-figure="week"]');
    expect(nbsp(topCost.textContent)).toContain('174,4 MNOK / 171,0 MNOK');
    expect(q(topCost, '.badge').dataset.band).toBe('slightly');
    expect(nbsp(topWeek.textContent)).toContain('uke 69 / uke 67');
    expect(q(topWeek, '.badge').dataset.band).toBe('slightly');
  });

  it('uses only the band names as result wording', () => {
    const root = render(debriefHtml(DEBRIEF_FIXTURE));
    const badges = texts(root, '.badge');
    expect(badges.every(b => Object.values(BAND_NAME).includes(b))).toBe(true);
    expect(root.textContent).not.toContain('!');
  });
});

describe('R1 follow-ups F9 and F10: against the plan, in colour with words and glyphs', () => {
  /** Trond's R1 playthrough in shape: a 5-week plan, the result on the client's targets. */
  const r1: DebriefView = {
    ...DEBRIEF_FIXTURE,
    final: { cost: 170_000_000, week: 66 },
    bands: { cost: 'on', week: 'on' },
    planResult: {
      plan: { week: 5, cost: 150_000_000 },
      reserve: { weeks: 0, cost: 0 },
      gap: { weeks: 61, nok: 20_000_000 },
      bands: { cost: 'clearly', week: 'clearly' },
    },
    outcome: 'bad',
  };

  it('shows both comparisons side by side, the plan block with planned figures and the gap', () => {
    const root = render(debriefHtml(r1));
    expect(texts(root, '.debrief-compare-block h3')).toEqual(['Mot byggherrens mål', 'Mot din egen plan']);
    const plan = q(root, '[data-compare="plan"]');
    expect(texts(plan, '.debrief-figure')).toEqual(['170,0 MNOK', 'uke 66']);
    expect(texts(plan, '.debrief-target')).toEqual(['plan 150,0 MNOK', 'plan uke 5']);
    expect(texts(plan, '.debrief-gap')).toEqual(['20,0 MNOK mer enn planen', '61 uker senere enn planen']);
    expect(texts(plan, '.badge')).toEqual([BAND_NAME.clearly, BAND_NAME.clearly]);
    expect(texts(root, '[data-compare="targets"] .badge')).toEqual([BAND_NAME.on, BAND_NAME.on]);
  });

  it('targets met but the plan badly missed does not read as a plain success', () => {
    const root = render(debriefHtml(r1));
    const verdict = q(root, '.debrief-verdict');
    expect(verdict.dataset.outcome).toBe('bad');
    expect(verdict.dataset.tone).toBe('clearly');
    expect(nbsp(verdict.textContent)).toBe(
      '✗Prosjektet nådde byggherrens mål, men bygget ble ferdig 61 uker senere og kostet 20,0 MNOK mer enn planen din.',
    );
  });

  it('round 2: over the target on cost only, late on the plan, names each dimension', () => {
    const view: DebriefView = {
      ...r1,
      bands: { cost: 'slightly', week: 'on' },
      planResult: { ...r1.planResult, gap: { weeks: 47, nok: 0 } },
    };
    expect(nbsp(q(render(debriefHtml(view)), '.debrief-verdict').textContent)).toBe(
      '✗Sluttkostnaden endte over byggherrens mål, og bygget ble ferdig 47 uker senere enn planen din.',
    );
  });

  it('round 2: the plan figures say they include the reserve when there is one', () => {
    const plan = q(render(debriefHtml(DEBRIEF_FIXTURE)), '[data-compare="plan"]');
    expect(texts(plan, '.debrief-target')).toEqual(['plan 166,4 MNOK med reserve', 'plan uke 53 med reserve']);
  });

  it('round 2: no reserve reads as none set aside, not as 0,0 of 0,0 used', () => {
    const view: DebriefView = {
      ...DEBRIEF_FIXTURE,
      bridge: { ...DEBRIEF_FIXTURE.bridge, reserve: { budget: 0, used: 0 } },
    };
    expect(nbsp(q(render(debriefHtml(view)), '[data-reserve]').textContent)).toBe('Du satte ikke av reserve.');
    expect(render(debriefHtml(view)).querySelector('[data-plan-costs]')).toBeNull();
  });

  it('round 3: the bridge gives the plan without and with the reserve; gaps come from the shown figures', () => {
    const root = render(debriefHtml(DEBRIEF_FIXTURE));
    expect(nbsp(q(root, '[data-plan-costs]').textContent)).toBe(
      'Planen uten reserve: 163,4 MNOK; med reserve: 166,4 MNOK.',
    );
    // Run 1 of the playtest: 196,849 against a plan of 193,860 is shown 196,8 and 193,9, so the gap reads 2,9.
    expect(shownNokDifference(196_849_000, 193_860_000)).toBe(2_900_000);
    expect(nbsp(planGapCost(shownNokDifference(196_849_000, 193_860_000)))).toBe('2,9 MNOK mer enn planen');
  });

  it('all on reads as within both, with a tick; ahead of the plan reads as earlier', () => {
    const view: DebriefView = {
      ...r1,
      planResult: {
        plan: { week: 68, cost: 170_000_000 },
        reserve: { weeks: 0, cost: 0 },
        gap: { weeks: -2, nok: 0 },
        bands: { cost: 'on', week: 'on' },
      },
      outcome: 'good',
    };
    const root = render(debriefHtml(view));
    expect(nbsp(q(root, '.debrief-verdict').textContent)).toBe(
      '✓Prosjektet endte innenfor både byggherrens mål og din egen plan.',
    );
    expect(texts(root, '[data-compare="plan"] .debrief-gap')).toEqual([
      'Samme kostnad som planen',
      '2 uker tidligere enn planen',
    ]);
  });

  it('every tinted result item carries its band in a word and a decorative glyph', () => {
    const root = render(debriefHtml(DEBRIEF_FIXTURE));
    const items = [...root.querySelectorAll<HTMLElement>('.debrief-result-item')];
    expect(items).toHaveLength(4);
    for (const item of items) {
      const band = item.dataset.tone as keyof typeof BAND_NAME;
      expect(nbsp(q(item, '.badge').textContent)).toBe(BAND_NAME[band]);
      expect(q(item, '.tone-icon').getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('the bridge table marks increases and decreases, with the sign on each value', () => {
    const root = render(debriefHtml(DEBRIEF_FIXTURE));
    expect(q(root, 'tr[data-step="plan"]').dataset.tone).toBe('down');
    expect(nbsp(q(root, 'tr[data-step="plan"] td').textContent)).toMatch(/^−/);
    expect(q(root, 'tr[data-step="estimate"]').dataset.tone).toBe('up');
    expect(nbsp(q(root, 'tr[data-step="estimate"] td').textContent)).toMatch(/^\+/);
    expect(q(root, 'tr[data-step="target"]').hasAttribute('data-tone')).toBe(false);
  });
});

describe('Budsjettbroen (example (d))', () => {
  it('draws target, the four causes in order and final, each labelled in MNOK; reserve as a line', () => {
    const root = render(debriefHtml(DEBRIEF_FIXTURE));
    const svg = q(root, '[data-section="bro"] svg');
    expect([...svg.querySelectorAll('rect')].map(r => r.getAttribute('data-step'))).toEqual([
      'target',
      'plan',
      'estimate',
      'events',
      'decisions',
      'final',
    ]);
    expect(texts(svg, '.wf-value')).toEqual([
      '171,0 MNOK',
      '−7,6 MNOK',
      '+4,8 MNOK',
      '+5,5 MNOK',
      '+0,7 MNOK',
      '174,4 MNOK',
    ]);
    expect(nbsp(q(root, '[data-reserve]').textContent)).toContain('3,0 av 3,0 MNOK brukt');
    // The reserve is not a bar.
    expect(svg.querySelectorAll('rect')).toHaveLength(6);
  });

  it('colours increases bad, decreases good and totals secondary', () => {
    const root = render(debriefHtml(DEBRIEF_FIXTURE));
    const cls = (id: string) => q(root, `rect[data-step="${id}"]`).getAttribute('class');
    expect(cls('target')).toContain('wf-total');
    expect(cls('plan')).toContain('wf-down');
    expect(cls('estimate')).toContain('wf-up');
    expect(cls('events')).toContain('wf-up');
    expect(cls('decisions')).toContain('wf-up');
    expect(cls('final')).toContain('wf-total');
  });

  it('the chart has role="img" and an aria-label naming every bar', () => {
    const root = render(debriefHtml(DEBRIEF_FIXTURE));
    const svg = q(root, '.waterfall');
    expect(svg.getAttribute('role')).toBe('img');
    const label = nbsp(svg.getAttribute('aria-label'));
    for (const v of ['171,0 MNOK', '−7,6 MNOK', '+4,8 MNOK', '+5,5 MNOK', '+0,7 MNOK', '174,4 MNOK']) {
      expect(label).toContain(v);
    }
  });
});

describe('Vis som tabell', () => {
  it('is a native details whose rows equal the bar labels, plus the sum +3,4', () => {
    const root = render(debriefHtml(DEBRIEF_FIXTURE));
    const details = q(root, '[data-section="bro"] details');
    expect(nbsp(q(details, 'summary').textContent)).toBe(BRIDGE.showTable);
    details.setAttribute('open', '');
    const rows = [...details.querySelectorAll('tbody tr')].map(tr => [
      tr.getAttribute('data-step'),
      nbsp(tr.querySelector('th')?.textContent),
      nbsp(tr.querySelector('td')?.textContent),
    ]);
    const bars = bridgeBars(DEBRIEF_FIXTURE).map(b => [b.id, nbsp(b.label), nbsp(b.value)]);
    expect(rows.filter(r => r[0] !== 'sum')).toEqual(bars);
    expect(rows.find(r => r[0] === 'sum')?.[2]).toBe('+3,4 MNOK');
  });
});

describe('Det som betydde mest (example (k))', () => {
  it('shows the top three: two estimates and the E5 response', () => {
    const root = render(debriefHtml(DEBRIEF_FIXTURE));
    const items = root.querySelectorAll('[data-section="viktigst"] li');
    expect(items).toHaveLength(3);
    const wording = texts(root, '[data-section="viktigst"] .impact-wording');
    expect(wording[0]).toBe('Planen skjulte 6 uker og 1,8 MNOK (faktisk varighet mot anslaget)');
    expect(wording[1]).toBe('Planen skjulte 5 uker og 1,5 MNOK (faktisk varighet mot anslaget)');
    expect(wording[2]).toBe('Med Redusere i stedet: 1,0 MNOK og 2 uker mindre');
    expect(texts(root, '.impact-name')).toEqual([
      'Grunnarbeid, anslag',
      'Teknikk og innredning, anslag',
      'Forurenset grunn, tiltak',
    ]);
  });

  it('a small row at rank 3 reads "liten betydning" instead of figures', () => {
    const impact: ImpactRow[] = [...DEBRIEF_FIXTURE.impact];
    impact.splice(2, 1);
    const view: DebriefView = { ...DEBRIEF_FIXTURE, impact };
    const root = render(debriefHtml(view));
    const third = q(root, '[data-rank="3"]');
    expect(nbsp(q(third, '.impact-wording').textContent)).toBe('liten betydning');
    expect(nbsp(third.textContent)).not.toMatch(/MNOK|uke/);
  });
});

describe('On target', () => {
  it('a final at or under target reads På mål, and decreases render green', () => {
    const { targets } = DEBRIEF_FIXTURE;
    const final = { cost: 169_000_000, week: 66 };
    const view: DebriefView = {
      ...DEBRIEF_FIXTURE,
      final,
      bands: { cost: costBand(final.cost, targets), week: weekBand(final.week, targets) },
      bridge: {
        ...DEBRIEF_FIXTURE.bridge,
        causes: [
          { cause: 'plan', nok: -4_000_000 },
          { cause: 'estimate', nok: 1_500_000 },
          { cause: 'events', nok: 1_000_000 },
          { cause: 'decisions', nok: -500_000 },
        ],
      },
    };
    const root = render(stage3Html(view));
    expect(texts(root, '[data-compare="targets"] .badge')).toEqual([BAND_NAME.on, BAND_NAME.on]);
    expect(texts(root, '.top-bar .badge')).toEqual([BAND_NAME.on, BAND_NAME.on]);
    expect(q(root, 'rect[data-step="plan"]').getAttribute('class')).toContain('wf-down');
    expect(q(root, 'rect[data-step="decisions"]').getAttribute('class')).toContain('wf-down');
  });
});

describe('accessibility', () => {
  it('each section has a heading that names it, and the rail links to every section', () => {
    const root = render(stage3Html(DEBRIEF_FIXTURE));
    const sections = [...root.querySelectorAll<HTMLElement>('section.debrief-section')];
    expect(sections.map(s => nbsp(s.querySelector('h2')?.textContent))).toEqual(Object.values(DEBRIEF_SECTIONS));
    for (const s of sections) {
      expect(document.getElementById(s.getAttribute('aria-labelledby')!)?.tagName).toBe('H2');
    }
    const links = [...root.querySelectorAll<HTMLAnchorElement>('.step-rail a')].map(a => a.getAttribute('href'));
    expect(links).toEqual(sections.map(s => `#${s.id}`));
  });

  it('the table toggle is a summary, reachable by keyboard', () => {
    const root = render(debriefHtml(DEBRIEF_FIXTURE));
    const summary = q(root, 'details > summary');
    summary.focus();
    expect(document.activeElement).toBe(summary);
  });
});

describe('the retired ?ramme&debrief switch', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('opens the start screen like ?ramme: the debrief needs a finished playthrough', () => {
    window.history.replaceState(null, '', '/?ramme&debrief');
    const root = render('');
    mountApp(root, { now: () => 0, seed: () => 115 });
    expect(root.querySelector('.debrief')).toBeNull();
    expect(root.querySelector('[data-action="start"]')).not.toBeNull();
  });
});

describe('waterfall running totals (example (d))', () => {
  it('each cause runs from the previous total; totals start at the axis', () => {
    expect(bridgeBars(DEBRIEF_FIXTURE).map(b => [b.id, b.from, b.to])).toEqual([
      ['target', null, 171_000_000],
      ['plan', 171_000_000, 163_354_000],
      ['estimate', 163_354_000, 168_154_000],
      ['events', 168_154_000, 173_690_000],
      ['decisions', 173_690_000, 174_354_000],
      ['final', null, 174_354_000],
    ]);
  });

  it('the final bar tops out where the decisions bar does', () => {
    const root = render(debriefHtml(DEBRIEF_FIXTURE));
    const y = (id: string) => q(root, `rect[data-step="${id}"]`).getAttribute('y');
    expect(y('final')).toBe(y('decisions'));
  });

  it('a cause that rounds to 0,0 MNOK is neutral, neither up nor down', () => {
    // R26: the final cost is the target plus the causes, so the shown steps can add up to it.
    const view: DebriefView = {
      ...DEBRIEF_FIXTURE,
      final: { ...DEBRIEF_FIXTURE.final, cost: DEBRIEF_FIXTURE.targets.cost - 7_646_000 + 4_800_000 + 40_000 },
      bridge: {
        ...DEBRIEF_FIXTURE.bridge,
        causes: [
          { cause: 'plan', nok: -7_646_000 },
          { cause: 'estimate', nok: 4_800_000 },
          { cause: 'events', nok: 40_000 },
          { cause: 'decisions', nok: 0 },
        ],
      },
    };
    const bars = bridgeBars(view);
    expect(bars.find(b => b.id === 'events')?.kind).toBe('zero');
    expect(bars.find(b => b.id === 'decisions')?.kind).toBe('zero');
    const root = render(debriefHtml(view));
    const cls = q(root, 'rect[data-step="decisions"]').getAttribute('class') ?? '';
    expect(cls).toContain('wf-zero');
    expect(cls).not.toMatch(/wf-up|wf-down/);
  });
});

describe('Det som betydde mest: empty and small', () => {
  it('with no ranked decisions it shows the empty state and no list', () => {
    const root = render(debriefHtml({ ...DEBRIEF_FIXTURE, impact: [] }));
    const section = q(root, '[data-section="viktigst"]');
    expect(nbsp(q(section, '.debrief-empty').textContent)).toBe(IMPACT.empty);
    expect(section.querySelectorAll('li')).toHaveLength(0);
  });

  it('each fixture row is small exactly when under S43 (cost and weeks)', () => {
    const { overheadWeeks, delay } = params.S43.value;
    const costLimit = overheadWeeks * params.S14.value;
    for (const r of DEBRIEF_FIXTURE.impact) {
      expect(r.small).toBe(Math.abs(r.nok) < costLimit && Math.abs(r.weeks) * 10 < delay);
    }
  });
});

describe('Budsjettbroen: shown steps add up (playtest of 97cc61f)', () => {
  it('rounds the causes by largest remainder so Mål + steps = Resultat as shown', () => {
    // Exact steps −4,94 + 1,83 + 5,45 + 0 = 2,34 MNOK: rounded one by one they read −4,9 + 1,8 + 5,5 + 0,0 = 2,4,
    // but Resultat reads 173,3. Largest remainder takes the tenth from the step with the smallest remainder.
    const view: DebriefView = {
      ...DEBRIEF_FIXTURE,
      targets: { ...DEBRIEF_FIXTURE.targets, cost: 171_000_000 },
      final: { ...DEBRIEF_FIXTURE.final, cost: 173_340_000 },
      bridge: {
        ...DEBRIEF_FIXTURE.bridge,
        causes: [
          { cause: 'plan', nok: -4_940_000 },
          { cause: 'estimate', nok: 1_830_000 },
          { cause: 'events', nok: 5_450_000 },
          { cause: 'decisions', nok: 0 },
        ],
      },
    };
    const bars = bridgeBars(view);
    expect(bars.map(b => nbsp(b.value))).toEqual([
      '171,0 MNOK',
      '−4,9 MNOK',
      '+1,8 MNOK',
      '+5,4 MNOK',
      '0,0 MNOK',
      '173,3 MNOK',
    ]);
    // Display only: the bars still run on the engine's exact NOK.
    expect(bars.find(b => b.id === 'events')?.nok).toBe(5_450_000);
  });

  it('gives missing tenths to the largest remainders and takes extra ones from the smallest', () => {
    expect(shownCauseTenths([-4_940_000, 1_830_000, 5_450_000, 0], 23)).toEqual([-49, 18, 54, 0]);
    expect(shownCauseTenths([140_000, 140_000, 140_000, 0], 5)).toEqual([2, 2, 1, 0]);
    expect(shownCauseTenths([1_000_000, -500_000, 0, 0], 5)).toEqual([10, -5, 0, 0]);
  });
});
