/*
 * Renders the raster brand assets from the SVG mark, so they can be rebuilt
 * whenever the mark changes: the Apple touch icon (opaque, because iOS
 * fills transparency with black) and the 1200x630 social share image.
 *
 *   pnpm brand:render
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = join(import.meta.dirname, '../..');
const PUBLIC = join(ROOT, 'apps/web/public');
const FONTS = join(ROOT, 'apps/web/node_modules');

const mark = await readFile(join(PUBLIC, 'logo-mark.svg'), 'utf8');
const font = (
  await readFile(join(FONTS, '@fontsource/bowlby-one/files/bowlby-one-latin-400-normal.woff2'))
).toString('base64');
const inter = (
  await readFile(join(FONTS, '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'))
).toString('base64');

const style = `
  @font-face { font-family: Bowlby; src: url(data:font/woff2;base64,${font}) format('woff2'); }
  @font-face { font-family: Inter; src: url(data:font/woff2;base64,${inter}) format('woff2'); font-weight: 100 900; }
  * { margin: 0; box-sizing: border-box; }
  body { background: #dceeff; }
`;

const touchIcon = `<style>${style} body { display: grid; place-items: center; width: 180px; height: 180px; }
  svg { width: 150px; height: 150px; }</style>${mark}`;

const share = `<style>${style}
  body { width: 1200px; height: 630px; display: grid; grid-template-columns: 380px 1fr; align-items: center;
         padding: 0 80px; gap: 40px; border-bottom: 18px solid #000; }
  svg { width: 380px; height: 380px; }
  h1 { font-family: Bowlby; font-weight: 400; font-size: 132px; line-height: 0.85; text-transform: uppercase; }
  p { margin-top: 28px; font-family: Inter; font-weight: 700; font-size: 38px; line-height: 1.15; letter-spacing: -0.01em; }
  mark { background: none; text-decoration: underline; text-decoration-color: #ffd731; text-decoration-thickness: 0.36em;
         text-underline-offset: -0.22em; text-decoration-skip-ink: none; color: inherit; }
</style>${mark}<div><h1>Ede</h1><p>Language-aware routing for Firebase AI Logic. <mark>On-device where Gemini Nano holds up.</mark></p></div>`;

const browser = await chromium.launch();
for (const [file, html, width, height] of [
  ['apple-touch-icon.png', touchIcon, 180, 180],
  ['og-image.png', share, 1200, 630],
] as const) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(PUBLIC, file) });
  await page.close();
  console.log(`wrote apps/web/public/${file}`);
}
await browser.close();
