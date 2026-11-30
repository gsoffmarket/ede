import type { Schema } from 'firebase/ai';

/**
 * FeatureSpec describes one single-turn AI feature Ede can measure and
 * route: the prompt, the enum schema both models answer with, and the
 * parser that turns a reply into a label. Both models get the identical
 * prompt and schema so their scores are comparable.
 */
export interface FeatureSpec<L extends string> {
  id: string;
  version: string;
  labels: readonly L[];
  buildPrompt(text: string): string;
  schema: Schema;
  parse(raw: string): L | null;
}
