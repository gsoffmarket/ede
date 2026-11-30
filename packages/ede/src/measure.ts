/*
 * Pure parts of a measurement: choosing the items to run and turning raw
 * answers into the run document stored in Firestore. The I/O loop that
 * produces the answers lives in Ede.measure().
 */
import type { ErrorCode } from './errors.ts';

/** MeasureItem is one labelled message from a published dataset. */
export interface MeasureItem<L extends string> {
  id: string;
  text: string;
  label: L;
}

/** Answer is what one model said about one item. */
export interface Answer<L extends string> {
  itemId: string;
  expected: L;
  got: L | null;
  errorCode?: ErrorCode;
  latencyMs: number;
}

/** RunStats is the part of a run document computed from answers. */
export interface RunStats<L extends string> {
  n: number;
  correct: number;
  errors: Partial<Record<ErrorCode, number>>;
  confusion: Partial<Record<L, Partial<Record<L, number>>>>;
  latencyMsP50: number;
  latencyMsP90: number;
  misses: { itemId: string; expected: L; got: L | 'none' }[];
}

const MISSES_MAX = 15;

/**
 * pickItems returns `perLabel` items of each label in their published
 * (seeded, shuffled) order, so a quick run is a balanced subset of the
 * full run rather than whatever happens to come first.
 */
export function pickItems<L extends string>(
  items: readonly MeasureItem<L>[],
  labels: readonly L[],
  perLabel: number,
): MeasureItem<L>[] {
  const picked = new Set(
    labels.flatMap((label) => items.filter((i) => i.label === label).slice(0, perLabel)),
  );
  return items.filter((item) => picked.has(item));
}

/** summarise turns one model's answers on one language into run statistics. */
export function summarise<L extends string>(answers: readonly Answer<L>[]): RunStats<L> {
  if (answers.length === 0) throw new Error('summarise: no answers');
  const errors: Partial<Record<ErrorCode, number>> = {};
  const confusion: Partial<Record<L, Partial<Record<L, number>>>> = {};
  const misses: RunStats<L>['misses'] = [];
  let correct = 0;
  for (const answer of answers) {
    if (answer.errorCode) errors[answer.errorCode] = (errors[answer.errorCode] ?? 0) + 1;
    if (answer.got === answer.expected) correct += 1;
    else if (misses.length < MISSES_MAX) {
      misses.push({ itemId: answer.itemId, expected: answer.expected, got: answer.got ?? 'none' });
    }
    if (answer.got !== null) {
      const row: Partial<Record<L, number>> = (confusion[answer.expected] ??= {});
      row[answer.got] = (row[answer.got] ?? 0) + 1;
    }
  }
  const latencies = answers.map((a) => a.latencyMs).sort((a, b) => a - b);
  return {
    n: answers.length,
    correct,
    errors,
    confusion,
    latencyMsP50: percentile(latencies, 0.5),
    latencyMsP90: percentile(latencies, 0.9),
    misses,
  };
}

/** stabilityOf counts items Nano answered the same way twice. */
export function stabilityOf<L extends string>(
  first: readonly Answer<L>[],
  second: readonly Answer<L>[],
): { n: number; agree: number } {
  const firstById = new Map(first.map((a) => [a.itemId, a.got]));
  const agree = second.filter((a) => a.got !== null && firstById.get(a.itemId) === a.got).length;
  return { n: second.length, agree };
}

// Nearest-rank percentile on sorted values.
function percentile(sorted: readonly number[], p: number): number {
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return Math.round(sorted[index] ?? 0);
}
