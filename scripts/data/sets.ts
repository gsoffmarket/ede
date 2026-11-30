/*
 * Builds the labelled sets Ede measures with, and the language-ID lexicons.
 *
 * Reproducible end to end: raw files are fetched from the dataset
 * publishers, sampled with fixed seeds, and written with a SHA-256 per
 * file. Measurement items come from each dataset's test split; lexicons
 * come from the train split only, so language-ID accuracy is reported on
 * rows it never saw.
 *
 *   node scripts/data/sets.ts
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { tokens } from '../../packages/ede/src/langid/langid.ts';
import type { MeasuredLang } from '../../packages/ede/src/languages.ts';
import { MEASURED_LANGS } from '../../packages/ede/src/languages.ts';

const ROOT = join(import.meta.dirname, '../..');
const CACHE = join(ROOT, 'scripts/data/.cache');
const SETS = join(ROOT, 'apps/web/public/sets/v1');
const LEXICONS = join(ROOT, 'packages/ede/src/langid/lexicons.v1.json');
const LANGID_EVAL = join(ROOT, 'scripts/data/langid-eval.v1.json');

const SET_VERSION = 'v1';
const SEED_SAMPLE = 20261130;
const SEED_STABILITY = 20261201;
const SEED_INBOX = 20261202;
const PER_LABEL = 20;
const STABILITY_SIZE = 20;
const INBOX_PER_LANG = 4;
const LANGID_EVAL_SIZE = 100;
const TEXT_LENGTH_MAX = 280;
const WORDS_MIN = 3;
const LEXICON_SIZE = 600;
const LEXICON_DOCS_MIN = 5;
const LEXICON_WORD_LENGTH_MIN = 2;
// Share of a word's documents that must come from one language before it
// counts as evidence for that language.
const LEXICON_SPECIFICITY_MIN = 0.6;
const FETCH_TIMEOUT_MS = 60_000;

type Label = 'positive' | 'negative' | 'neutral';
const LABELS: readonly Label[] = ['positive', 'negative', 'neutral'];

interface Source {
  dataset: string;
  licence: string;
  url: (split: 'train' | 'test') => string;
  parse: (raw: string) => { text: string; label: Label }[];
}

const CARDIFF_LABELS: Label[] = ['negative', 'neutral', 'positive'];
const cardiff = (config: string): Source => ({
  dataset: 'cardiffnlp/tweet_sentiment_multilingual',
  licence: 'CC BY 3.0',
  url: (split) =>
    `https://huggingface.co/datasets/cardiffnlp/tweet_sentiment_multilingual/resolve/main/data/${config}/${split}.jsonl`,
  parse: (raw) =>
    raw
      .split('\n')
      .filter((line) => line.trim() !== '')
      .map((line) => {
        const row = JSON.parse(line) as { text: string; label: number };
        const label = CARDIFF_LABELS[row.label];
        if (!label) throw new Error(`cardiff ${config}: unknown label ${row.label}`);
        return { text: row.text, label };
      }),
});
const afrisenti = (code: string): Source => ({
  dataset: 'afrisenti-semeval/afrisent-semeval-2023',
  licence: 'CC BY 4.0',
  url: (split) =>
    `https://raw.githubusercontent.com/afrisenti-semeval/afrisent-semeval-2023/main/data/${code}/${split}.tsv`,
  parse: (raw) =>
    raw
      .split('\n')
      .slice(1)
      .filter((line) => line.trim() !== '')
      .map((line) => {
        const [text = '', label = ''] = line.split('\t');
        if (!(LABELS as readonly string[]).includes(label.trim())) {
          throw new Error(`afrisenti ${code}: unknown label ${JSON.stringify(label)}`);
        }
        return { text, label: label.trim() as Label };
      }),
});

const SOURCES: Record<MeasuredLang, Source> = {
  en: cardiff('english'),
  fr: cardiff('french'),
  de: cardiff('german'),
  es: cardiff('spanish'),
  hi: cardiff('hindi'),
  pt: cardiff('portuguese'),
  pcm: afrisenti('pcm'),
  yo: afrisenti('yor'),
  ha: afrisenti('hau'),
  ig: afrisenti('ibo'),
};

// Function words that are evidence even though they are short. Any word
// that does not occur in the language's own train split is dropped.
const SEED_WORDS: Record<MeasuredLang, string[]> = {
  en: 'the is and you to of it that this with have'.split(' '),
  fr: 'le la les est et je pas une des que pour'.split(' '),
  de: 'der die das und ist nicht ich ein zu mit'.split(' '),
  es: 'el los es que por para pero muy'.split(' '),
  pt: 'o os não um uma para com mais muito'.split(' '),
  hi: 'hai ki ka ke nahi aur ko se bhi kya'.split(' '),
  pcm: 'dey wetin abeg una wey sabi comot pikin wahala oga dem'.split(' '),
  yo: 'ti ni ko se si awon mo je fun kan sugbon emi oun yin wa'.split(' '),
  ha: 'da ba na ya ta wannan kuma cikin mai zai sun yana kai ne ce'.split(' '),
  ig: 'nke ndi onye bu gi anyi ihe chukwu nwanne biko ka m'.split(' '),
};

interface Row {
  row: number;
  text: string;
  label: Label;
}

async function fetchCached(url: string): Promise<string> {
  const file = join(CACHE, createHash('sha256').update(url).digest('hex').slice(0, 16));
  try {
    return await readFile(file, 'utf8');
  } catch {
    const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`fetch ${url}: HTTP ${response.status}`);
    const body = await response.text();
    await mkdir(CACHE, { recursive: true });
    await writeFile(file, body);
    return body;
  }
}

function clean(text: string): string {
  return text.normalize('NFC').trim().replace(/\s+/gu, ' ');
}

function usable(text: string): boolean {
  if (text.length > TEXT_LENGTH_MAX) return false;
  const words = text
    .replace(/@\w+/gu, ' ')
    .replace(/https?:\/\/\S+/gu, ' ')
    .replace(/\p{Extended_Pictographic}/gu, ' ')
    .split(/\s+/u)
    .filter((w) => /\p{L}/u.test(w));
  return words.length >= WORDS_MIN;
}

// mulberry32: a small, well-known seeded PRNG, so sampling is identical on
// every machine and the seed alone reproduces the sets.
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], seed: number): T[] {
  const random = mulberry32(seed);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

function testRows(source: Source, raw: string): Row[] {
  const seen = new Set<string>();
  const rows: Row[] = [];
  source.parse(raw).forEach(({ text, label }, row) => {
    const cleaned = clean(text);
    if (!usable(cleaned) || seen.has(cleaned)) return;
    seen.add(cleaned);
    rows.push({ row, text: cleaned, label });
  });
  return rows;
}

function sample(rows: Row[], lang: MeasuredLang) {
  const order = shuffled(rows, SEED_SAMPLE);
  const picked: Row[] = [];
  for (const label of LABELS) {
    const ofLabel = order.filter((r) => r.label === label).slice(0, PER_LABEL);
    if (ofLabel.length < PER_LABEL) {
      throw new Error(`${lang}: only ${ofLabel.length} usable ${label} rows, need ${PER_LABEL}`);
    }
    picked.push(...ofLabel);
  }
  const measured = order.filter((r) => picked.includes(r));
  const pickedRows = new Set(measured.map((r) => r.row));
  const langidEval = order.filter((r) => !pickedRows.has(r.row)).slice(0, LANGID_EVAL_SIZE);
  const stability = shuffled(measured, SEED_STABILITY).slice(0, STABILITY_SIZE);
  const inboxOrder = shuffled(measured, SEED_INBOX);
  const inbox = LABELS.map((label) => inboxOrder.find((r) => r.label === label)).filter(
    (r): r is Row => r !== undefined,
  );
  inbox.push(
    ...inboxOrder.filter((r) => !inbox.includes(r)).slice(0, INBOX_PER_LANG - inbox.length),
  );
  return { measured, stability, inbox, langidEval };
}

function documentFrequency(texts: readonly string[]): Map<string, number> {
  const df = new Map<string, number>();
  for (const text of texts) {
    for (const token of new Set(tokens(text))) df.set(token, (df.get(token) ?? 0) + 1);
  }
  return df;
}

function buildLexicons(train: Record<MeasuredLang, string[]>): Record<MeasuredLang, string[]> {
  // Document rates, not counts: train splits differ in size by 3x, and raw
  // counts would make shared words look specific to the biggest corpus.
  const rates = Object.fromEntries(
    MEASURED_LANGS.map((lang) => {
      const df = documentFrequency(train[lang]);
      const size = train[lang].length;
      return [lang, { df, rate: (token: string) => (df.get(token) ?? 0) / size }];
    }),
  ) as Record<MeasuredLang, { df: Map<string, number>; rate: (token: string) => number }>;
  const lexicons = {} as Record<MeasuredLang, string[]>;
  for (const lang of MEASURED_LANGS) {
    const { df, rate } = rates[lang];
    const seeds = SEED_WORDS[lang].filter((w) => df.has(w));
    const ranked = [...df]
      .filter(
        ([token, count]) => count >= LEXICON_DOCS_MIN && token.length >= LEXICON_WORD_LENGTH_MIN,
      )
      .map(([token]) => {
        const total = MEASURED_LANGS.reduce((sum, other) => sum + rates[other].rate(token), 0);
        return { token, rate: rate(token), specificity: rate(token) / total };
      })
      .filter((r) => r.specificity >= LEXICON_SPECIFICITY_MIN)
      // Frequent and specific words first: a word common in one language
      // and rare in the others is the most useful evidence.
      .sort(
        (a, b) => b.rate * b.specificity - a.rate * a.specificity || a.token.localeCompare(b.token),
      )
      .map((r) => r.token);
    let words = [...new Set([...seeds, ...ranked])].slice(0, LEXICON_SIZE);
    // Pidgin evidence must be words English does not use: any word seen in
    // the English train split is left to English.
    if (lang === 'pcm') words = words.filter((w) => !rates.en.df.has(w));
    lexicons[lang] = words;
  }
  return lexicons;
}

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

async function writeJson(file: string, value: unknown): Promise<string> {
  const text = JSON.stringify(value, null, 2) + '\n';
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, text);
  return text;
}

async function main() {
  const manifest = {
    setVersion: SET_VERSION,
    seeds: { sample: SEED_SAMPLE, stability: SEED_STABILITY, inbox: SEED_INBOX },
    createdAt: new Date().toISOString(),
    languages: {} as Record<string, unknown>,
  };
  const train = {} as Record<MeasuredLang, string[]>;
  const langidEval: { lang: MeasuredLang; text: string }[] = [];

  for (const lang of MEASURED_LANGS) {
    const source = SOURCES[lang];
    const [testRaw, trainRaw] = await Promise.all([
      fetchCached(source.url('test')),
      fetchCached(source.url('train')),
    ]);
    train[lang] = source.parse(trainRaw).map((r) => r.text);
    const rows = testRows(source, testRaw);
    const { measured, stability, inbox, langidEval: evalRows } = sample(rows, lang);
    langidEval.push(...evalRows.map((r) => ({ lang, text: r.text })));
    const set = {
      setVersion: SET_VERSION,
      lang,
      items: measured.map((r) => ({
        id: `${lang}-${r.row}`,
        text: r.text,
        label: r.label,
        source: { dataset: source.dataset, split: 'test', row: r.row },
      })),
      stabilityIds: stability.map((r) => `${lang}-${r.row}`),
      inboxIds: inbox.map((r) => `${lang}-${r.row}`),
    };
    const text = await writeJson(join(SETS, `${lang}.json`), set);
    manifest.languages[lang] = {
      dataset: source.dataset,
      licence: source.licence,
      testUrl: source.url('test'),
      usableTestRows: rows.length,
      items: measured.length,
      perLabel: Object.fromEntries(
        LABELS.map((l) => [l, measured.filter((r) => r.label === l).length]),
      ),
      langidEvalRows: evalRows.length,
      sha256: sha256(text),
    };
    console.log(`${lang}: ${rows.length} usable test rows, sampled ${measured.length}`);
  }
  await writeJson(join(SETS, 'manifest.json'), manifest);
  await writeJson(LANGID_EVAL, langidEval);
  await writeJson(LEXICONS, buildLexicons(train));
  console.log('wrote sets, manifest, lexicons and the language-ID evaluation set');
}

await main();
