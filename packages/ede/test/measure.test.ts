import { describe, expect, it } from 'vitest';
import {
  pickItems,
  stabilityOf,
  summarise,
  type Answer,
  type MeasureItem,
} from '../src/measure.ts';

type L = 'positive' | 'negative' | 'neutral';
const labels: L[] = ['positive', 'negative', 'neutral'];

const answer = (
  itemId: string,
  expected: L,
  got: L | null,
  latencyMs = 100,
  errorCode?: Answer<L>['errorCode'],
) => {
  const a: Answer<L> = { itemId, expected, got, latencyMs };
  if (errorCode) a.errorCode = errorCode;
  return a;
};

describe('pickItems', () => {
  it('takes the first items of each label in published order', () => {
    const items: MeasureItem<L>[] = [
      { id: 'a', text: '', label: 'negative' },
      { id: 'b', text: '', label: 'positive' },
      { id: 'c', text: '', label: 'negative' },
      { id: 'd', text: '', label: 'neutral' },
      { id: 'e', text: '', label: 'positive' },
    ];
    expect(pickItems(items, labels, 1).map((i) => i.id)).toEqual(['a', 'b', 'd']);
  });
});

describe('summarise', () => {
  it('counts correct answers, errors, confusion and misses', () => {
    const got = summarise([
      answer('1', 'positive', 'positive', 300),
      answer('2', 'negative', 'neutral', 100),
      answer('3', 'neutral', null, 200, 'PARSE_FAILED'),
      answer('4', 'negative', 'negative', 400),
    ]);
    expect(got).toEqual({
      n: 4,
      correct: 2,
      errors: { PARSE_FAILED: 1 },
      confusion: { positive: { positive: 1 }, negative: { neutral: 1, negative: 1 } },
      latencyMsP50: 200,
      latencyMsP90: 400,
      misses: [
        { itemId: '2', expected: 'negative', got: 'neutral' },
        { itemId: '3', expected: 'neutral', got: 'none' },
      ],
    });
  });

  it('keeps at most 15 misses', () => {
    const answers = Array.from({ length: 20 }, (_, i) => answer(String(i), 'positive', 'negative'));
    expect(summarise(answers).misses).toHaveLength(15);
  });

  it('refuses an empty run', () => {
    expect(() => summarise([])).toThrow('no answers');
  });
});

describe('stabilityOf', () => {
  it('counts repeat answers that match, ignoring failed repeats', () => {
    const first = [
      answer('1', 'positive', 'positive'),
      answer('2', 'negative', 'neutral'),
      answer('3', 'neutral', 'neutral'),
    ];
    const second = [
      answer('1', 'positive', 'positive'),
      answer('2', 'negative', 'negative'),
      answer('3', 'neutral', null),
    ];
    expect(stabilityOf(first, second)).toEqual({ n: 3, agree: 1 });
  });
});
