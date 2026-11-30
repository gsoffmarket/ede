import { describe, expect, it } from 'vitest';
import { wilson } from '../src/stats.ts';

// Independent check: the Wilson bounds are the roots of
// (n + z²)p² − (2c + z²)p + c²/n = 0, solved here with the quadratic formula.
function wilsonByRoots(c: number, n: number): [number, number] {
  const z2 = 1.959964 ** 2;
  const a = n + z2;
  const b = -(2 * c + z2);
  const k = (c * c) / n;
  const root = Math.sqrt(b * b - 4 * a * k);
  return [(-b - root) / (2 * a), (-b + root) / (2 * a)];
}

describe('wilson', () => {
  it.each([
    [48, 60],
    [44, 60],
    [0, 15],
    [15, 15],
    [7, 30],
  ])('matches the quadratic-root form for %i of %i', (c, n) => {
    const got = wilson(c, n);
    const [lower, upper] = wilsonByRoots(c, n);
    expect(got.lower, `lower for ${c}/${n}`).toBeCloseTo(lower, 6);
    expect(got.upper, `upper for ${c}/${n}`).toBeCloseTo(upper, 6);
  });

  it('gives about [0.682, 0.882] for 48 of 60', () => {
    const got = wilson(48, 60);
    expect(got.acc).toBe(0.8);
    expect(got.lower).toBeCloseTo(0.682, 3);
    expect(got.upper).toBeCloseTo(0.882, 3);
  });

  it('returns the whole range when there are no trials', () => {
    expect(wilson(0, 0)).toEqual({ correct: 0, n: 0, acc: 0, lower: 0, upper: 1 });
  });

  it('rejects impossible counts', () => {
    expect(() => wilson(61, 60)).toThrow('correct=61 n=60');
    expect(() => wilson(-1, 60)).toThrow();
    expect(() => wilson(1.5, 60)).toThrow();
  });
});
