// @vitest-environment jsdom
// Story 5.7: the decision log dialog in every stage, and its download in stage 3.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOG_TEXT } from '../content/decisionLog';
import { PARTS } from '../engine/concept';
import type { Part } from '../engine/data/params';
import { knownRisks } from '../engine/risks';
import { type AppDeps, mountApp } from './app';

const estimates: Record<Part, number> = { permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 };
const q = <T extends HTMLElement = HTMLElement>(root: HTMLElement, s: string) => root.querySelector<T>(s)!;

function change(el: HTMLInputElement, value?: string) {
  if (value !== undefined) el.value = value;
  else el.checked = true;
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function mounted() {
  window.history.replaceState(null, '', '/?ramme&seed=1');
  document.body.innerHTML = '<div id="app"></div>';
  const root = q(document.body, '#app');
  const save = vi.fn();
  const deps: AppDeps = { now: () => Date.UTC(2026, 11, 8, 12, 0, 0), seed: () => 1, save };
  mountApp(root, deps);
  q(root, '[data-action="start"]').click();
  return { root, save };
}

/** Plays stage 1 to approval and starts the run. */
function approved(root: HTMLElement) {
  q(root, '[data-action="meetingSkip"]').click();
  const slider = q<HTMLInputElement>(root, '#floors-slider');
  slider.value = '7';
  slider.dispatchEvent(new Event('input', { bubbles: true }));
  change(q<HTMLInputElement>(root, 'input[data-input="system"][value="steel"]'));
  q(root, '[data-action="conceptNext"]').click();
  for (const part of PARTS) change(q<HTMLInputElement>(root, `#duration-${part}`), String(estimates[part]));
  q(root, '[data-action="scheduleNext"]').click();
  for (const cr of knownRisks({ floors: 7, system: 'steel' }))
    change(q<HTMLInputElement>(root, `input[data-risk="${cr.risk.id}"][value="accept"]`));
  change(q<HTMLInputElement>(root, '#reserve-weeks'), '4');
  change(q<HTMLInputElement>(root, '#reserve-cost'), '3');
  q(root, '[data-action="riskNext"]').click();
  q(root, '[data-action="approve"]').click();
  q(root, '[data-action="confirmApprove"]').click();
  q(root, '[data-action="startRun"]').click();
}

/** Decides every event with its first option until stage 3. */
function finish(root: HTMLElement) {
  for (let i = 0; i < 20 && !root.querySelector('.debrief-log'); i++) {
    if (!root.querySelector('.event-card')) root.querySelector<HTMLElement>('[data-action="skipToEvent"]')?.click();
    const option = root.querySelector<HTMLInputElement>('input[data-input="eventOption"]');
    if (!option) continue;
    change(option);
    q(root, '[data-action="confirmChoice"]').click();
    root.querySelector<HTMLElement>('[data-action="continueRun"]')?.click();
  }
}

const layer = (root: HTMLElement) => q(root, '[data-region="dialog"]');
const openLog = (root: HTMLElement) => q(root, '[data-action="log"]').click();

afterEach(() => vi.restoreAllMocks());

describe('story 5.7 the decision log', () => {
  it('before any choice: the empty state, "Lukk" focused, no "Last ned"; Esc returns focus to the button', () => {
    const { root } = mounted();
    openLog(root);
    expect(layer(root).hidden).toBe(false);
    expect(q(root, '.dialog-title').textContent).toBe(LOG_TEXT.title);
    expect(q(root, '.log-empty').textContent).toBe(LOG_TEXT.empty);
    expect(document.activeElement?.getAttribute('data-action')).toBe('closeLog');
    expect(root.querySelector('[data-action="downloadLog"]')).toBeNull();
    expect(q(root, '.app-frame').hasAttribute('inert')).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(layer(root).hidden).toBe(true);
    expect(document.activeElement?.getAttribute('data-action')).toBe('log');
  });

  it('stage 1 and 2: one read-only row per entry, with the step left, the choice and the recommendation', () => {
    const { root } = mounted();
    approved(root);
    q(root, '[data-action="skipToEvent"]').click();
    change(q<HTMLInputElement>(root, 'input[data-input="eventOption"]'));
    q(root, '[data-action="confirmChoice"]').click();
    openLog(root);
    const rows = [...root.querySelectorAll('.log-table tbody tr')].map(tr =>
      [...tr.querySelectorAll('td')].map(td => td.textContent),
    );
    expect(rows.map(r => r[1]).slice(0, 2)).toEqual(['Forlot Oppdrag', 'Forlot Konsept']);
    expect(rows[1][2]).toBe('7 etasjer, stål');
    expect(rows.some(r => r[1] === LOG_TEXT.approved)).toBe(true);
    const event = rows.at(-1)!;
    expect(event[2]).not.toBe('');
    expect(event[3]).not.toBe('');
    expect(root.querySelector('.dialog-log input, .dialog-log select')).toBeNull();
    expect(root.querySelector('[data-action="downloadLog"]')).toBeNull();
    q(root, '[data-action="closeLog"]').click();
    expect(layer(root).hidden).toBe(true);
  });

  it('stage 3: "Last ned" in the dialog and at the end of the debrief saves one CSV with a BOM, and nothing goes over the network', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { root, save } = mounted();
    approved(root);
    finish(root);
    expect(root.querySelector('.debrief-log')).not.toBeNull();
    q(root, '.debrief-log [data-action="downloadLog"]').click();
    openLog(root);
    q(root, '.dialog-log [data-action="downloadLog"]').click();
    expect(save).toHaveBeenCalledTimes(2);
    const [name, text] = save.mock.calls[0] as [string, string];
    expect(name).toBe('beslutningslogg.csv');
    expect(text.startsWith('﻿Tid;Hva;Valg;Rådgiver anbefalte;Varsel\r\n')).toBe(true);
    const rows = root.querySelectorAll('.log-table tbody tr').length;
    expect(text.split('\r\n').filter(Boolean)).toHaveLength(rows + 1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
