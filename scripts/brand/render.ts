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

// The share card is a Slush collage: the sticker, the wordmark, two route
// stickers carrying measured results, and a marquee of the ten languages in
// their own names. The numbers are the full-run results from 30 Nov 2026;
// update them here if a new measurement changes the story.
const share = `<style>${style}
  body { width: 100vw; height: 100vh; position: relative; overflow: hidden; font-family: Inter; }
  .canvas { position: relative; width: 1200px; height: 630px; margin: 0 auto; }
  .mark { position: absolute; left: 70px; top: 86px; width: 330px; height: 330px; transform: rotate(-4deg); }
  .copy { position: absolute; left: 450px; top: 92px; right: 64px; }
  h1 { font-family: Bowlby; font-weight: 400; font-size: 150px; line-height: 0.82; text-transform: uppercase; letter-spacing: 0.01em; }
  .line { margin-top: 26px; font-weight: 700; font-size: 40px; line-height: 1.12; letter-spacing: -0.015em; }
  .line span { text-decoration: underline; text-decoration-color: #ffd731; text-decoration-thickness: 0.38em;
               text-underline-offset: -0.24em; text-decoration-skip-ink: none; }
  .stickers { position: absolute; left: 446px; top: 372px; }
  .sticker { display: flex; align-items: center; gap: 12px; padding: 14px 22px 14px 14px; border: 3px solid #000;
             border-radius: 999px; font-weight: 700; font-size: 25px; letter-spacing: -0.005em; white-space: nowrap;
             box-shadow: 0 0 0 6px #fff; }
  .sticker b { display: inline-grid; place-items: center; min-width: 40px; height: 40px; padding: 0 12px; border: 3px solid #000;
               border-radius: 999px; background: #000; color: #fff; font-size: 17px; letter-spacing: 0.04em; text-transform: uppercase; }
  .device { background: #55db9c; transform: rotate(-2.5deg); }
  .cloud { background: #e9ccff; transform: rotate(2deg); margin: -6px 0 0 150px; }
  .sticker { width: max-content; }
  .marquee { position: absolute; left: 0; right: 0; bottom: 0; height: 74px; display: flex; align-items: center; gap: 26px;
             padding: 0 36px; background: #000; color: #fff; font-weight: 800; font-size: 24px; letter-spacing: 0.06em;
             text-transform: uppercase; white-space: nowrap; }
  .marquee i { font-style: normal; color: #ffd731; }
</style>
<div class="canvas">
<div class="mark">${mark}</div>
<div class="copy">
  <h1>Ede</h1>
  <p class="line">Gemini Nano is tested in 5 languages. <span>Ede measures the rest.</span></p>
</div>
<div class="stickers">
  <div class="sticker device"><b>On-device</b>English · Nano 68%</div>
  <div class="sticker cloud"><b>Cloud</b>Pidgin · Nano 51% vs cloud 64%</div>
</div>
</div>
<div class="marquee">${[
  'English',
  'Français',
  'Deutsch',
  'Español',
  'Naijá',
  'Yorùbá',
  'Hausa',
  'Igbo',
  'Hindī',
  'Português',
]
  .map((name) => `<span>${name}</span>`)
  .join('<i>✦</i>')}</div>`;

const browser = await chromium.launch();
for (const [file, html, width, height] of [
  ['apple-touch-icon.png', touchIcon, 180, 180],
  ['og-image.png', share, 1200, 630],
  // GitHub shows repository social previews at 2:1 and recommends 1280x640.
  ['../../../docs/brand/github-social-preview.png', share, 1280, 640],
] as const) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(PUBLIC, file) });
  await page.close();
  console.log(`wrote ${join('apps/web/public', file)}`);
}
await browser.close();
