/*
 * Rules-based language identification for the ten measured languages.
 *
 * Every request is identified on the device before it is routed, so this
 * must be fast, deterministic and send nothing anywhere. A statistical
 * model (CLD3, fastText) would be more general but adds megabytes and
 * still mislabels Pidgin and the tone-marked Nigerian languages, which are
 * the ones routing cares about most. Instead each language scores two
 * kinds of evidence: characters only it uses (strong, weight 3) and words
 * from its lexicon (weak, weight 1). Lexicons are built from dataset train
 * splits only, so the published accuracy on held-out test rows is honest.
 */
import type { LangCode, MeasuredLang } from '../languages.ts';
import { MEASURED_LANGS } from '../languages.ts';

/** LangResult is the identified language with its confidence and origin. */
export interface LangResult {
  code: LangCode;
  confidence: number;
  source: 'rules' | 'nano' | 'none';
}

/** Lexicons maps each language to the words that indicate it. */
export type Lexicons = Record<MeasuredLang, readonly string[]>;

const CHAR_WEIGHT = 3;
const CHAR_HITS_PER_TOKEN_MAX = 3;
const SCORE_MIN = 2;
const DEVANAGARI_SHARE_MIN = 0.3;
const PIDGIN_ONLY_HITS_MIN = 2;

// Characters whose presence points at a language. Yorùbá and Igbo share
// `ọ`; both score and the lexicon decides. French and Portuguese share `ç`.
// Grave accents on à and è are left out of French: Yorùbá tone marks use
// them constantly, while ì and ò with a grave are Yorùbá only.
const CHAR_EVIDENCE: Partial<Record<MeasuredLang, RegExp>> = {
  ha: /[ɓɗƙƴ]|ʼy/gu,
  yo: /[ẹọṣńǹḿìò]|[ẹọ][̀́]/gu,
  ig: /[ụịọṅ]/gu,
  pt: /[ãõ]/gu,
  fr: /[êçœ]/gu,
  de: /[ßäöü]/gu,
  es: /[ñ¿¡]/gu,
};

const DEVANAGARI = /\p{Script=Devanagari}/u;
const LATIN = /\p{Script=Latin}/u;
const LETTER = /\p{L}/u;

const segmenter = new Intl.Segmenter('und', { granularity: 'word' });

/**
 * identifyRules returns the most likely language of `text`. It returns
 * `und` when there is too little evidence, or when the text is in a script
 * none of the ten languages use.
 */
export function identifyRules(text: string, lexicons: Lexicons): LangResult {
  const normal = normalise(text);
  const letters = [...normal].filter((c) => LETTER.test(c));
  if (letters.length === 0) return { code: 'und', confidence: 0, source: 'rules' };

  const devanagari = letters.filter((c) => DEVANAGARI.test(c)).length;
  if (devanagari / letters.length >= DEVANAGARI_SHARE_MIN) {
    return { code: 'hi', confidence: 0.99, source: 'rules' };
  }
  const latin = letters.filter((c) => LATIN.test(c)).length;
  if (latin / letters.length < 0.5) return { code: 'und', confidence: 0, source: 'rules' };

  const tokens = tokenise(normal);
  const scores = scoreTokens(tokens, lexicons);
  const [first, second] = [...MEASURED_LANGS].sort((a, b) => scores[b] - scores[a]);
  if (first === undefined || second === undefined) {
    throw new Error('identifyRules: fewer than two measured languages');
  }
  if (scores[first] < SCORE_MIN) return { code: 'und', confidence: 0, source: 'rules' };

  // Pidgin shares most of its vocabulary with English, so English wins
  // unless the text has words English never uses.
  let top = first;
  if ((first === 'en' && second === 'pcm') || (first === 'pcm' && second === 'en')) {
    const english = new Set(lexicons.en);
    const pidginOnly = tokens.filter((t) => lexicons.pcm.includes(t) && !english.has(t)).length;
    top = pidginOnly >= PIDGIN_ONLY_HITS_MIN ? 'pcm' : 'en';
  }
  const runnerUp = Math.max(...MEASURED_LANGS.filter((c) => c !== top).map((c) => scores[c]));
  const confidence = runnerUp === 0 ? 1 : scores[top] / (scores[top] + runnerUp);
  return { code: top, confidence, source: 'rules' };
}

/**
 * tokens returns the normalised word tokens language ID scores. The lexicon
 * builder uses the same function so lexicon words match at runtime.
 */
export function tokens(text: string): string[] {
  return tokenise(normalise(text));
}

function normalise(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/@\w+/gu, ' ')
    .replace(/https?:\/\/\S+/gu, ' ')
    .replace(/#/gu, ' ')
    .replace(/[\p{Extended_Pictographic}\p{N}]/gu, ' ');
}

function tokenise(text: string): string[] {
  return [...segmenter.segment(text)].filter((s) => s.isWordLike).map((s) => s.segment);
}

function scoreTokens(tokens: readonly string[], lexicons: Lexicons): Record<MeasuredLang, number> {
  const scores = Object.fromEntries(MEASURED_LANGS.map((c) => [c, 0])) as Record<
    MeasuredLang,
    number
  >;
  const lexiconSets = Object.fromEntries(
    MEASURED_LANGS.map((c) => [c, new Set(lexicons[c])]),
  ) as Record<MeasuredLang, Set<string>>;
  for (const token of tokens) {
    for (const code of MEASURED_LANGS) {
      const pattern = CHAR_EVIDENCE[code];
      if (pattern) {
        const hits = token.match(pattern)?.length ?? 0;
        scores[code] += CHAR_WEIGHT * Math.min(hits, CHAR_HITS_PER_TOKEN_MAX);
      }
      if (lexiconSets[code].has(token)) scores[code] += 1;
    }
  }
  return scores;
}
