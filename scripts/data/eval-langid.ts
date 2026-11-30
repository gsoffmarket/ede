/*
 * Scores rules-based language ID on held-out test rows (never used for
 * lexicons or measurement) and writes the report shown on /data.
 *
 *   node scripts/data/eval-langid.ts
 */
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { identifyRules, type Lexicons } from '../../packages/ede/src/langid/langid.ts';
import {
  MEASURED_LANGS,
  type LangCode,
  type MeasuredLang,
} from '../../packages/ede/src/languages.ts';

const ROOT = join(import.meta.dirname, '../..');
const lexicons = JSON.parse(
  await readFile(join(ROOT, 'packages/ede/src/langid/lexicons.v1.json'), 'utf8'),
) as Lexicons;
const rows = JSON.parse(await readFile(join(ROOT, 'scripts/data/langid-eval.v1.json'), 'utf8')) as {
  lang: MeasuredLang;
  text: string;
}[];

const confusion = Object.fromEntries(
  MEASURED_LANGS.map((lang) => [lang, {} as Partial<Record<LangCode, number>>]),
) as Record<MeasuredLang, Partial<Record<LangCode, number>>>;
for (const { lang, text } of rows) {
  const got = identifyRules(text, lexicons).code;
  confusion[lang][got] = (confusion[lang][got] ?? 0) + 1;
}

const perLanguage = MEASURED_LANGS.map((lang) => {
  const n = Object.values(confusion[lang]).reduce((a, b) => a + b, 0);
  const correct = confusion[lang][lang] ?? 0;
  return { lang, n, correct, accuracy: n === 0 ? 0 : correct / n };
});
const macroAccuracy = perLanguage.reduce((a, r) => a + r.accuracy, 0) / perLanguage.length;
const report = {
  lexicons: 'v1',
  createdAt: new Date().toISOString(),
  macroAccuracy,
  perLanguage,
  confusion,
};
await writeFile(
  join(ROOT, 'apps/web/src/generated/langid-report.json'),
  JSON.stringify(report, null, 2) + '\n',
);

for (const r of perLanguage) {
  const misses = Object.entries(confusion[r.lang])
    .filter(([code]) => code !== r.lang)
    .map(([code, count]) => `${code}:${count}`)
    .join(' ');
  console.log(
    `${r.lang.padEnd(4)} ${(r.accuracy * 100).toFixed(1).padStart(5)}%  n=${r.n}  ${misses}`,
  );
}
console.log(`macro ${(macroAccuracy * 100).toFixed(1)}%`);
