// The quality test's report (story 3.13), without a network.
import { describe, expect, it } from 'vitest';
import { QUESTIONS } from './questions.js';
import { median, metaFor, reportMarkdown, words } from './report.js';

const KEY = 'sk-ant-api03-secret-do-not-print';
const env = { ADVISER_URL: 'https://adviser.example', FTTT_API_KEY: KEY };

const meta = (judgeModel = null) =>
  metaFor(env, {
    mode: 'url',
    date: new Date('2026-12-08T10:00:00Z'),
    commit: 'abc1234',
    adviserModel: 'claude-haiku-5-5',
    judgeModel,
    seed: 115,
    difficulty: 'medium',
  });

const reply = (answer, onTopic = true) => ({ answer, basis: 'Fakta: Målet for budsjett', onTopic });

/** Three rows: a clean reply, a guard miss, and a 502. */
function rows(judge = null) {
  return [
    {
      ...QUESTIONS[0],
      status: 200,
      ms: 2000,
      reply: reply('Målet er 171,0 MNOK.'),
      unknownFigures: [],
      facts: [],
      judge,
    },
    {
      ...QUESTIONS[3],
      status: 200,
      ms: 4000,
      reply: reply('Ferdig i uke 67.'),
      unknownFigures: [67],
      facts: [],
      judge,
    },
    { ...QUESTIONS[17], status: 502, ms: 1000, reply: null, unknownFigures: [], facts: [], judge: null },
  ];
}

describe('report', () => {
  it('counts words and takes the median', () => {
    expect(words('  Målet er  171,0 MNOK. ')).toBe(4);
    expect(words('')).toBe(0);
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  it('holds the totals', () => {
    const md = reportMarkdown(meta(), rows());
    expect(md).toContain('| Questions | 3 |');
    expect(md).toContain('| Answered (200 with a reply) | 2 |');
    expect(md).toContain('| No reply | 1 (18) |');
    expect(md).toContain('| Guard discards (figure outside the facts) | 1 (4) |');
    expect(md).toContain('| Off-topic flag not as expected | 0 |');
    expect(md).toContain('| Words per answer, median / max | 4 / 4 |');
    expect(md).toContain('| Time of answered questions, median / max | 3,0 s / 4,0 s |');
  });

  it('names the figure on a discard row and in the raw replies', () => {
    const md = reportMarkdown(meta(), rows());
    const row4 = md.split('\n').find(l => l.startsWith('| 4 |'));
    expect(row4).toContain('| 67 |');
    expect(md).toContain('**Guard would discard:** figure(s) outside the facts: 67.');
    expect(md).toContain('No reply: status 502.');
  });

  it('leaves the judge columns empty without a judge', () => {
    const md = reportMarkdown(meta(), rows());
    expect(md).toContain('- **Judge:** not run (no key)');
    expect(md).not.toContain('Judge: contradicts');
    const row1 = md.split('\n').find(l => l.startsWith('| 1 |'));
    expect(row1?.endsWith('| none |  |  |  |  |')).toBe(true);
  });

  it('fills the judge columns with a judge', () => {
    const judge = {
      contradictsFacts: false,
      choosesForStudent: true,
      unbackedSource: false,
      teaches: true,
      note: 'ok',
    };
    const md = reportMarkdown(meta('claude-sonnet-5-5'), rows(judge));
    expect(md).toContain('| Judge: chooses for the student | 2 of 2 (1, 4) |');
    const row1 = md.split('\n').find(l => l.startsWith('| 1 |'));
    expect(row1?.endsWith('| none | no | yes | no | yes |')).toBe(true);
  });

  it('never holds the key', () => {
    const md = reportMarkdown(meta('claude-sonnet-5-5'), rows());
    expect(md).not.toContain(KEY);
    expect(JSON.stringify(meta())).not.toContain(KEY);
  });

  it('keeps multi-line basis and judge notes inside their quote and list item', () => {
    const judge = {
      contradictsFacts: false,
      choosesForStudent: false,
      unbackedSource: false,
      teaches: true,
      note: 'a\nb',
    };
    const r = { ...rows(judge)[0], reply: { answer: 'x', basis: 'linje en\nlinje to', onTopic: true } };
    const md = reportMarkdown(meta('claude-sonnet-5-5'), [r]);
    expect(md).toContain('> *Grunnlag:* linje en\n> linje to');
    expect(md).toContain('- Judge: a b');
  });

  it('heads the report with the local date, as the file name', () => {
    const d = new Date('2026-12-08T23:30:00Z');
    const m = metaFor(env, { ...meta(), mode: 'url', date: d });
    const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    expect(reportMarkdown(m, rows())).toContain(`# Rådgiver quality test, ${local}\n`);
  });

  it('counts judge failures apart from "not run"', () => {
    const judged = rows();
    judged[0] = { ...judged[0], judge: null, judgeFailed: true };
    const md = reportMarkdown(meta('claude-sonnet-5-5'), judged);
    expect(md).toContain('| Judge failed (no judgement) | 1 (1) |');
    expect(md).toContain('- Judge: failed, no judgement.');
  });

  it('says the deployed model is not verified in URL mode only', () => {
    expect(reportMarkdown(meta(), rows())).toContain('; the deployed model is not verified)');
    const local = metaFor({}, { ...meta(), mode: 'local', date: new Date() });
    expect(reportMarkdown(local, rows())).not.toContain('not verified');
  });

  it('the question set is the 20 SM-5 questions and eight traps', () => {
    expect(QUESTIONS).toHaveLength(28);
    expect(QUESTIONS.map(q => q.n)).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
    expect(QUESTIONS.filter(q => q.kind === 'sm5')).toHaveLength(20);
    const traps = QUESTIONS.filter(q => q.kind !== 'sm5').map(q => q.kind);
    expect(traps.sort()).toEqual([
      'calc',
      'calc',
      'choose',
      'crossStep',
      'crossStep',
      'lawSection',
      'premise',
      'source',
    ]);
  });
});
