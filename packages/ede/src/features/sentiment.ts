import { Schema } from 'firebase/ai';
import type { FeatureSpec } from '../feature.ts';

const LABELS = ['positive', 'negative', 'neutral'] as const;

/** SentimentLabel is the answer the sentiment feature accepts. */
export type SentimentLabel = (typeof LABELS)[number];

/**
 * sentiment is the demo feature: sort a social-media message by sentiment.
 * Any change to the prompt, schema or parser must bump `version`, because
 * stored measurements are only valid for the exact version they ran.
 */
export const sentiment: FeatureSpec<SentimentLabel> = {
  id: 'sentiment',
  version: 'sentiment-v1',
  labels: LABELS,
  buildPrompt: buildSentimentPrompt,
  schema: Schema.enumString({ enum: [...LABELS] }),
  parse: parseSentiment,
};

/** buildSentimentPrompt returns prompt v1 for one message. */
export function buildSentimentPrompt(text: string): string {
  return [
    'Classify the sentiment of the message below as positive, negative, or neutral.',
    'The message may be in any language. Reply with one word only.',
    '',
    'Message:',
    '"""',
    text,
    '"""',
  ].join('\n');
}

/**
 * parseSentiment accepts a raw model reply and returns its label, or null
 * when the reply is not exactly one label. Chrome's enum constraint returns
 * the label JSON-quoted (`"positive"`), so quotes are stripped with the
 * other punctuation.
 */
export function parseSentiment(raw: string): SentimentLabel | null {
  const word = raw
    .trim()
    .toLowerCase()
    .replace(/[\p{P}\p{S}\s]/gu, '');
  return (LABELS as readonly string[]).includes(word) ? (word as SentimentLabel) : null;
}
