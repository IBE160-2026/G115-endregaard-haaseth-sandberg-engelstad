// Rådgiver's calculator (story 3.15, FR-17, AD-12): sums, differences, shares and ratios of the approved facts.
// The server runs it for the model's `calculate` tool (api/_lib/calc.js is the source, AD-13); the client runs
// this copy to compute every listed calculation again, and only a result it gets identically counts as a
// figure in the guard. Keep the two in step: api/_lib/calc.test.js runs the same cases through both.

import type { Fact } from './contract';

export type CalcOp = 'sum' | 'difference' | 'share' | 'ratio';

export const CALC_OPS: readonly CalcOp[] = ['sum', 'difference', 'share', 'ratio'];

/** One calculation as the reply lists it. */
export interface Calculation {
  op: CalcOp;
  facts: string[];
  result: string;
}

export type CalcResult = { ok: true; result: string } | { ok: false; error: string };

/** "1 uke" and "6 uker" are the same unit, so they can be added and subtracted. */
const countUnit = (unit: string) => (unit === '# uke' ? '# uker' : unit);

// The same figures as guard.ts reads: "171,0", "1 234,5" (nb-NO groups), "20".
const NUMBER = /\d{1,3}(?:[   ]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/;

interface Operand {
  value: number;
  decimals: number;
  /** The fact's value with its figure replaced by "#", e.g. "# MNOK" or "uke #". */
  unit: string;
}

function operand(f: Fact): Operand | null {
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
export function formatNumber(n: number, decimals: number): string {
  const fixed = Math.abs(n).toFixed(decimals);
  const [whole, frac] = fixed.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const sign = n < 0 && Number(fixed) !== 0 ? '−' : '';
  return `${sign}${grouped}${frac ? `,${frac}` : ''}`;
}

/** A count of weeks: "1 uke", "6 uker", "5,1 uker". Also what a difference of two week numbers ("uke #") gives. */
const weeks = (n: number, decimals = 0) =>
  `${formatNumber(n, decimals)} ${decimals === 0 && Math.abs(n) === 1 ? 'uke' : 'uker'}`;

/** Computes `op` over the facts named by id. Errors are text the model can read. */
export function calculate(input: { op: string; facts: readonly string[] }, facts: readonly Fact[]): CalcResult {
  const { op, facts: ids } = input;
  if (!CALC_OPS.includes(op as CalcOp)) return { ok: false, error: `Unknown operation: ${op}` };
  const want = op === 'sum' ? [2, 6] : [2, 2];
  if (ids.length < want[0] || ids.length > want[1])
    return { ok: false, error: op === 'sum' ? 'sum takes 2 to 6 facts' : `${op} takes exactly 2 facts` };
  const ops: Operand[] = [];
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

/**
 * The sent facts plus, as extra facts, every listed calculation that this calculator computes to the same
 * result from those facts. A forged or mistaken calculation adds nothing, so its figure fails the guard.
 */
export function checkedFacts(facts: Fact[], calculations: readonly Calculation[]): Fact[] {
  const accepted = calculations.filter(c => {
    const r = calculate(c, facts);
    return r.ok && r.result === c.result;
  });
  return [...facts, ...accepted.map((c, i) => ({ id: `calc.${i}`, label: 'Utregning', value: c.result }))];
}

/** At most this many calculations are read from a reply (api/_lib/contract.js LIMITS.calculations). */
const MAX_CALCULATIONS = 10;

/** The well-formed calculations in a reply; anything else in the field is ignored, never trusted. */
export function calculationsOf(reply: { calculations?: unknown }): Calculation[] {
  if (!Array.isArray(reply.calculations)) return [];
  return reply.calculations
    .filter(
      (c): c is Calculation =>
        typeof c === 'object' &&
        c !== null &&
        CALC_OPS.includes(c.op) &&
        Array.isArray(c.facts) &&
        c.facts.length <= 6 &&
        c.facts.every((id: unknown) => typeof id === 'string') &&
        typeof c.result === 'string' &&
        c.result.length <= 40,
    )
    .slice(0, MAX_CALCULATIONS);
}
