/*
 * Verifies the committed labelled sets against their manifest: every file's
 * SHA-256 and every per-label count. Run in CI so a hand edit to a set
 * cannot slip through.
 *
 *   node scripts/data/check.ts
 */
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const SETS = join(import.meta.dirname, '../../apps/web/public/sets/v1');
const manifest = JSON.parse(await readFile(join(SETS, 'manifest.json'), 'utf8')) as {
  languages: Record<string, { sha256: string; items: number; perLabel: Record<string, number> }>;
};

const failures: string[] = [];
for (const [lang, expected] of Object.entries(manifest.languages)) {
  const text = await readFile(join(SETS, `${lang}.json`), 'utf8');
  const sha = createHash('sha256').update(text).digest('hex');
  if (sha !== expected.sha256)
    failures.push(`${lang}.json: sha256 ${sha}, manifest says ${expected.sha256}`);
  const set = JSON.parse(text) as { items: { label: string }[] };
  if (set.items.length !== expected.items) {
    failures.push(`${lang}.json: ${set.items.length} items, manifest says ${expected.items}`);
  }
  for (const [label, count] of Object.entries(expected.perLabel)) {
    const got = set.items.filter((item) => item.label === label).length;
    if (got !== count) failures.push(`${lang}.json: ${got} ${label} items, manifest says ${count}`);
  }
}
if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`ok: ${Object.keys(manifest.languages).length} sets match the manifest`);
