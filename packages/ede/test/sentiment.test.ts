import { describe, expect, it } from 'vitest';
import { buildSentimentPrompt, parseSentiment } from '../src/features/sentiment.ts';

describe('parseSentiment', () => {
  it.each([
    ['positive', 'positive'],
    ['"negative"', 'negative'],
    ['  Neutral.\n', 'neutral'],
    ["'POSITIVE'", 'positive'],
  ])('accepts %j as %s', (raw, want) => {
    expect(parseSentiment(raw)).toBe(want);
  });

  it.each(['', 'mixed', 'positive negative', 'The sentiment is positive'])('rejects %j', (raw) => {
    expect(parseSentiment(raw)).toBeNull();
  });
});

describe('buildSentimentPrompt', () => {
  it('embeds the message between triple quotes after the instruction', () => {
    const prompt = buildSentimentPrompt('Abeg no vex');
    expect(prompt.startsWith('Classify the sentiment of the message below')).toBe(true);
    expect(prompt.endsWith('"""\nAbeg no vex\n"""')).toBe(true);
  });
});
