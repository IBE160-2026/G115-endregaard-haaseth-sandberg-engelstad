// Rådgiver's calculator (story 3.15, FR-17, AD-12), the source copy (AD-13): the server runs it for the
// model's `calculate` tool and lists every result in the reply; the client (src/ai/calc.ts) computes each
// again and accepts only results it gets identically. Keep the two in step: calc.test.js checks parity.

export const CALC_OPS = ['sum', 'difference', 'share', 'ratio'];

/** The tool the model calls. Strict, so the input always has an op from the list and an array of ids. */
export const CALC_TOOL = {
  name: 'calculate',
  description:
    'Calculates with the approved facts and returns the result as a figure you may write. Use it for every new number: ' +
    'a sum (2 to 6 facts), a difference (the first fact minus the second), a share (the first fact as a percent of the ' +
    'second) or a ratio (the first divided by the second). Name the facts by their id. Each fact counts with the first ' +
    'figure in its value. A sum or difference needs facts in the same unit. Write the result exactly as returned.',
  strict: true,
  input_schema: {
    type: 'object',
    properties: {
      op: { type: 'string', enum: CALC_OPS },
      facts: { type: 'array', items: { type: 'string' } },
    },
    required: ['op', 'facts'],
    additionalProperties: false,
  },
};

/** "1 uke" and "6 uker" are the same unit, so they can be added and subtracted. */
const countUnit = (/** @type {string} */ unit) => (unit === '# uke' ? '# uker' : unit);

// The same figures as src/ai/guard.ts reads: "171,0", "1 234,5" (nb-NO groups), "20".
const NUMBER = /\d{1,3}(?:[   ]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/;

/**
 * @typedef {{ id: string, label: string, value: string }} Fact
 * @typedef {{ ok: true, result: string } | { ok: false, error: string }} CalcResult
 */

/** @param {Fact} f */
function operand(f) {
  const m = NUMBER.exec(f.value);
  if (!m) return null;
  const raw = m[0].replace(/[   ]/g, '').replace(',', '.');
  const dot = raw.indexOf('.');
  return {
    value: Number(raw),
    decimals: dot < 0 ? 0 : raw.length - dot - 1,
    unit: countUnit(`${f.value.slice(0, m.index)}#${f.value.slice(m.index + m[0].length)}`.trim()),
  };
}

/** nb-NO: a comma for decimals, a no-break space between thousands, "−" for minus. */
export function formatNumber(/** @type {number} */ n, /** @type {number} */ decimals) {
  const fixed = Math.abs(n).toFixed(decimals);
  const [whole, frac] = fixed.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const sign = n < 0 && Number(fixed) !== 0 ? '−' : '';
  return `${sign}${grouped}${frac ? `,${frac}` : ''}`;
}

/** A count of weeks: "1 uke", "6 uker", "5,1 uker". Also what a difference of two week numbers ("uke #") gives. */
const weeks = (/** @type {number} */ n, decimals = 0) =>
  `${formatNumber(n, decimals)} ${decimals === 0 && Math.abs(n) === 1 ? 'uke' : 'uker'}`;

/**
 * Computes `op` over the facts named by id. Errors are text the model can read.
 * @param {{ op: string, facts: readonly string[] }} input
 * @param {readonly Fact[]} facts
 * @returns {CalcResult}
 */
export function calculate(input, facts) {
  const { op, facts: ids } = input;
  if (!CALC_OPS.includes(op)) return { ok: false, error: `Unknown operation: ${op}` };
  const want = op === 'sum' ? [2, 6] : [2, 2];
  if (!Array.isArray(ids) || ids.length < want[0] || ids.length > want[1])
    return { ok: false, error: op === 'sum' ? 'sum takes 2 to 6 facts' : `${op} takes exactly 2 facts` };
  const ops = [];
  for (const id of ids) {
    const fact = facts.find(f => f.id === id);
    if (!fact) return { ok: false, error: `No fact with id ${id}` };
    const o = operand(fact);
    if (!o) return { ok: false, error: `The fact ${id} has no figure` };
    ops.push(o);
  }
  const [a, b] = ops;
  if (op === 'share' || op === 'ratio') {
    if (b.value === 0) return { ok: false, error: 'Cannot divide by 0' };
    const q = a.value / b.value;
    return { ok: true, result: op === 'share' ? `${formatNumber(q * 100, 0)} %` : formatNumber(q, 1) };
  }
  if (ops.some(o => o.unit !== a.unit)) return { ok: false, error: 'The facts have different units' };
  const decimals = Math.max(...ops.map(o => o.decimals));
  const value = op === 'sum' ? ops.reduce((s, o) => s + o.value, 0) : a.value - b.value;
  if (!a.unit.startsWith('#')) {
    if (op === 'difference' && a.unit === 'uke #') return { ok: true, result: weeks(value) };
    return { ok: false, error: 'Only facts whose value starts with a figure can be added' };
  }
  // A count of weeks takes "uke" or "uker" by the result, not by the first fact: 6 uker − 5 uker = 1 uke.
  if (a.unit === '# uker') return { ok: true, result: weeks(value, decimals) };
  return { ok: true, result: a.unit.replace('#', formatNumber(value, decimals)) };
}
