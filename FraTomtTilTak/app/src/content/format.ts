import { NOK_PER_MNOK, roundDiv } from '../engine/units';

const nb = new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Rounds to whole øre (2 decimals), half away from zero (282.515 → 282.52). */
export function roundMnok(x: number): number {
  // The nudge stops binary noise (282.51499999…) from rounding the wrong way.
  const rounded = (Math.sign(x) * Math.round(Math.abs(x) * 100 + 1e-6)) / 100;
  return rounded === 0 ? 0 : rounded;
}

/** MNOK with 2 decimals in Norwegian format, e.g. "282,52". */
export function formatMnok(x: number): string {
  return nb.format(roundMnok(x));
}

/** Signed difference, e.g. "+2,16" or "−0,59". */
export function formatDelta(x: number): string {
  const s = formatMnok(x);
  return s.startsWith('−') || s.startsWith('-') || s === nb.format(0) ? s : `+${s}`;
}

export const formatInt = (x: number) => new Intl.NumberFormat('nb-NO').format(x);

/** At least one decimal, e.g. 1 → "1,0", 37.5 → "37,5". */
export const formatFactor = (x: number) =>
  new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 1, maximumFractionDigits: 2 }).format(x);

const nb1 = new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Whole NOK as MNOK with 1 decimal, half away from zero, e.g. 170 229 000 → "170,2 MNOK" (non-breaking space before MNOK). */
export function formatNokAsMnok(nok: number): string {
  return `${formatNokAsMnokNumber(nok)}\u00a0MNOK`;
}

/** Whole NOK as an MNOK number with 1 decimal and no unit, half away from zero, e.g. 3 000 000 \u2192 "3,0". */
export function formatNokAsMnokNumber(nok: number): string {
  // Integer rounding to tenths of an MNOK first, so binary noise cannot flip a half.
  const tenths = roundDiv(nok, NOK_PER_MNOK / 10);
  return nb1.format(tenths / 10);
}

/**
 * A signed change in whole NOK as MNOK with 1 decimal: 4 800 000 \u2192 "+4,8 MNOK", \u22127 646 000 \u2192 "\u22127,6 MNOK".
 * A change that rounds to 0,0 gets no sign.
 */
export function formatNokDeltaAsMnok(nok: number): string {
  const s = formatNokAsMnok(nok);
  return roundDiv(nok, NOK_PER_MNOK / 10) > 0 ? `+${s}` : s;
}

/**
 * Round 3 (exp): the difference a reader gets from two figures as they are shown (rounded to 0,1 MNOK), in NOK,
 * e.g. 196 849 000 − 193 860 000 → 2 900 000 (196,8 − 193,9), where the exact difference would read "3,0".
 */
export function shownNokDifference(a: number, b: number): number {
  const tenth = NOK_PER_MNOK / 10;
  return (roundDiv(a, tenth) - roundDiv(b, tenth)) * tenth;
}

/** A week number as the student reads it, e.g. 67 → "uke 67". */
export const formatWeek = (week: number) => `uke ${week}`;

const nbFine = new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 1, maximumFractionDigits: 3 });

/**
 * Whole NOK as MNOK with 1–3 decimals, for small amounts that 1 decimal would hide (story 2.8):
 * 63 000 → "0,063 MNOK", 4 500 000 → "4,5 MNOK". NOK are whole thousands, so 3 decimals are exact.
 */
export function formatNokAsMnokFine(nok: number): string {
  return `${nbFine.format(roundDiv(nok, 1_000) / 1_000)}\u00a0MNOK`;
}

const nb3 = new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/**
 * Two amounts compared in one sentence, with the same decimals: 1 as elsewhere, or 3 (exact for whole
 * thousands) when 1 would show two different amounts as equal. 172 714 000 and 171 000 000 \u2192 "172,7 MNOK"
 * and "171,0 MNOK"; 171 040 000 and 171 000 000 \u2192 "171,040 MNOK" and "171,000 MNOK".
 */
export function formatNokPairAsMnok(a: number, b: number): readonly [string, string] {
  if (a === b || formatNokAsMnok(a) !== formatNokAsMnok(b)) return [formatNokAsMnok(a), formatNokAsMnok(b)];
  const fine = (nok: number) => `${nb3.format(roundDiv(nok, 1_000) / 1_000)}\u00a0MNOK`;
  return [fine(a), fine(b)];
}

const weeks1 = new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Tenths of a week as the student reads them, e.g. 8 → "0,8 uker". */
export const formatWeeksTenths = (tenths: number) => `${weeks1.format(tenths / 10)} uker`;

/** Whole weeks with the right noun, e.g. 1 → "1 uke", 4 → "4 uker". */
export const formatWeeks = (weeks: number) => `${weeks} ${weeks === 1 ? 'uke' : 'uker'}`;

const mnokField = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 3, useGrouping: false });

/** Whole NOK as the text of an MNOK input field, without unit or grouping: 4 500 000 → "4,5". */
export const formatMnokField = (nok: number) => mnokField.format(roundDiv(nok, 1_000) / 1_000);

/** Story 6.5: a stopwatch time in whole seconds, e.g. "9:05" or "1:02:30". */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1_000));
  const h = Math.floor(total / 3_600);
  const m = Math.floor((total % 3_600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
