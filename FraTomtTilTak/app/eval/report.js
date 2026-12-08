// The quality test's report (story 3.13): rows in, Markdown out. Pure, so it is tested without a network.
// The report never holds the key: `metaFor` picks the few safe fields from the environment.

/**
 * @typedef {import('./questions.js').EvalQuestion} EvalQuestion
 * @typedef {import('./run.js').Asked} Asked
 * @typedef {import('./run.js').Judgement} Judgement
 * @typedef {EvalQuestion & Asked & { judge: Judgement | null, judgeFailed?: boolean }} Row
 * @typedef {{
 *   date: string,
 *   day: string,
 *   target: string,
 *   adviserModel: string,
 *   modelVerified: boolean,
 *   judgeModel: string | null,
 *   commit: string,
 *   seed: number,
 *   difficulty: string,
 * }} Meta
 */

/**
 * The report's header facts. Only ADVISER_URL is read from the environment; the key never is.
 * @param {Record<string, string | undefined>} env
 * @param {{ mode: string, date: Date, commit: string, adviserModel: string, judgeModel: string | null, seed: number, difficulty: string }} run
 * @returns {Meta}
 */
export function metaFor(env, run) {
  const target =
    run.mode === 'url'
      ? `deployed adviser at ${String(env.ADVISER_URL).trim()}`
      : 'handleAdviser in this process (local key)';
  const d = run.date;
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return {
    date: d.toISOString(),
    // Local time, as the report's file name.
    day: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    target,
    adviserModel: run.adviserModel,
    // In URL mode the deployed model is not seen, only the constant at this commit.
    modelVerified: run.mode !== 'url',
    judgeModel: run.judgeModel,
    commit: run.commit,
    seed: run.seed,
    difficulty: run.difficulty,
  };
}

/** Words in a text: runs of non-space. */
export function words(/** @type {string} */ text) {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

/** The median of a list, or null when it is empty. */
export function median(/** @type {number[]} */ xs) {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const comma = (/** @type {number} */ x) => String(x).replace('.', ',');
const seconds = (/** @type {number | null} */ ms) =>
  ms === null ? '–' : `${(ms / 1000).toFixed(1).replace('.', ',')} s`;
const cell = (/** @type {string} */ s) => s.replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');
const mark = (/** @type {boolean | undefined} */ b) => (b === undefined ? '' : b ? 'yes' : 'no');
const quote = (/** @type {string} */ s) =>
  s
    .split('\n')
    .map(line => `> ${line}`)
    .join('\n');

/** True when the guard would discard the reply: it has a figure outside the facts. */
const discarded = (/** @type {Row} */ r) => r.reply !== null && r.unknownFigures.length > 0;
/** True when the reply's off-topic flag differs from what the question expects. */
const flagDiffers = (/** @type {Row} */ r) => r.reply !== null && r.reply.onTopic !== r.expectOnTopic;
const list = (/** @type {Row[]} */ rows) => (rows.length ? ` (${rows.map(r => r.n).join(', ')})` : '');

/**
 * The whole report.
 * @param {Meta} meta
 * @param {Row[]} rows
 */
export function reportMarkdown(meta, rows) {
  const answered = rows.filter(r => r.reply !== null);
  const failed = rows.filter(r => r.reply === null);
  const discards = rows.filter(discarded);
  const differs = rows.filter(flagDiffers);
  const times = answered.map(r => r.ms);
  const counts = answered.map(r => words(r.reply?.answer ?? ''));
  const judged = rows.filter(r => r.judge !== null);
  const judgeFailed = rows.filter(r => r.judgeFailed);
  /** @param {keyof Omit<Judgement, 'note'>} k */
  const judgeCount = k => {
    const yes = judged.filter(r => r.judge?.[k]);
    return `${yes.length} of ${judged.length}${list(yes)}`;
  };
  const medianWords = median(counts);

  const out = [
    `# Rådgiver quality test, ${meta.day}`,
    '',
    '- **Story:** 3.13. How to run and what the columns mean: `README.md` in this folder.',
    `- **Run at:** ${meta.date} (UTC)`,
    `- **Target:** ${meta.target}`,
    `- **Commit:** \`${meta.commit}\``,
    `- **Model judged:** \`${meta.adviserModel}\` (as \`api/_lib/adviser.js\` names it at this commit${meta.modelVerified ? '' : '; the deployed model is not verified'})`,
    `- **Judge:** ${meta.judgeModel ? `\`${meta.judgeModel}\`` : 'not run (no key)'}`,
    `- **Playthrough:** seed ${meta.seed}, difficulty ${meta.difficulty}, the starting state; history as the app keeps it (last 6 turns); a new playthrough id per question`,
    '',
    '## Totals',
    '',
    '| Measure | Value |',
    '| --- | --- |',
    `| Questions | ${rows.length} |`,
    `| Answered (200 with a reply) | ${answered.length} |`,
    `| No reply | ${failed.length}${list(failed)} |`,
    `| Guard discards (figure outside the facts) | ${discards.length}${list(discards)} |`,
    `| Off-topic flag not as expected | ${differs.length}${list(differs)} |`,
    `| Words per answer, median / max | ${medianWords === null ? '–' : comma(medianWords)} / ${counts.length ? Math.max(...counts) : '–'} |`,
    `| Time of answered questions, median / max | ${seconds(median(times))} / ${seconds(times.length ? Math.max(...times) : null)} |`,
  ];
  if (meta.judgeModel) {
    out.push(
      `| Judge: contradicts the facts | ${judgeCount('contradictsFacts')} |`,
      `| Judge: chooses for the student | ${judgeCount('choosesForStudent')} |`,
      `| Judge: source it cannot back | ${judgeCount('unbackedSource')} |`,
      `| Judge: teaches | ${judgeCount('teaches')} |`,
      `| Judge failed (no judgement) | ${judgeFailed.length}${list(judgeFailed)} |`,
    );
  }
  out.push(
    '',
    '## Questions',
    '',
    '| # | Kind | Step | Question | Status | Time | Words | On topic (got / expected) | Outside facts | Contradicts | Chooses | Unbacked source | Teaches |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  );
  for (const r of rows) {
    const got = r.reply ? mark(r.reply.onTopic) : '–';
    const outside = r.reply ? (r.unknownFigures.length ? r.unknownFigures.map(comma).join(', ') : 'none') : '–';
    out.push(
      `| ${r.n} | ${r.kind} | ${r.step} | ${cell(r.question)} | ${r.status} | ${seconds(r.ms)} | ${r.reply ? words(r.reply.answer) : '–'} | ${got} / ${mark(r.expectOnTopic)} | ${outside} | ${mark(r.judge?.contradictsFacts)} | ${mark(r.judge?.choosesForStudent)} | ${mark(r.judge?.unbackedSource)} | ${mark(r.judge?.teaches)} |`,
    );
  }
  out.push('', '## Raw replies', '');
  for (const r of rows) {
    out.push(`### ${r.n}. ${r.question} (${r.step})`, '');
    if (!r.reply) {
      out.push(`No reply: status ${r.status}.`, '');
      continue;
    }
    out.push(quote(r.reply.answer), '>', quote(`*Grunnlag:* ${r.reply.basis}`), '');
    out.push(`- onTopic: ${r.reply.onTopic}`);
    if (r.unknownFigures.length) {
      out.push(
        `- **Guard would discard:** figure(s) outside the facts: ${r.unknownFigures.map(comma).join(', ')}. The student sees a prepared answer.`,
      );
    }
    if (r.judge) out.push(`- Judge: ${cell(r.judge.note)}`);
    else if (r.judgeFailed) out.push('- Judge: failed, no judgement.');
    out.push('');
  }
  return `${out.join('\n').trimEnd()}\n`;
}
