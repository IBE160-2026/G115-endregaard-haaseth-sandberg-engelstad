// The shared shape of the adviser's records (AD-10): suggestions (story 3.1) and warnings (story 3.2)
// are data with ids, whole numbers and flags only, no text. The UI words them (story 3.3).

/** A value in a record: an engine id, a whole number in engine units (NOK, weeks, metres, m²), or a flag. */
export type RecordValue = string | number | boolean;

/** One adviser record: its kind, the rule behind it, what it is about (an engine id) and its values. */
export interface AdviserRecord<
  Kind extends 'suggestion' | 'warning' | 'capacity' | 'recommendation',
  RuleId extends string,
> {
  readonly kind: Kind;
  readonly ruleId: RuleId;
  readonly subject: string;
  readonly values: Readonly<Record<string, RecordValue>>;
}

/** Freezes a value and everything it holds, so a record cannot be changed after it is returned. */
export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const key of Object.keys(value)) deepFreeze((value as Record<string, unknown>)[key]);
    Object.freeze(value);
  }
  return value;
}
