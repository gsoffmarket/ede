/** Acc is a measured accuracy with its Wilson 95% interval. */
export interface Acc {
  correct: number;
  n: number;
  acc: number;
  lower: number;
  upper: number;
}

const Z_95 = 1.959964;

/**
 * wilson returns accuracy and the Wilson score 95% interval for `correct`
 * successes in `n` trials. Wilson is used instead of the normal
 * approximation because it stays inside [0, 1] and behaves at the small
 * per-language sample sizes Ede measures (15 to 60). With no trials the
 * interval is the whole range.
 */
export function wilson(correct: number, n: number): Acc {
  if (!Number.isInteger(correct) || !Number.isInteger(n) || correct < 0 || correct > n) {
    throw new Error(`wilson: invalid counts correct=${correct} n=${n}`);
  }
  if (n === 0) return { correct, n, acc: 0, lower: 0, upper: 1 };
  const p = correct / n;
  const z2 = Z_95 * Z_95;
  const denominator = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denominator;
  const half = (Z_95 * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denominator;
  return {
    correct,
    n,
    acc: p,
    lower: Math.max(0, center - half),
    upper: Math.min(1, center + half),
  };
}
