import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Playwright's Chromium ships the Prompt API without a model; removing it
// gives every run the same "browser without Gemini Nano" starting point.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    delete (globalThis as { LanguageModel?: unknown }).LanguageModel;
  });
  await page.route(/googleapis\.com|google\.com|gstatic\.com/, (route) => route.abort());
});

async function expectNoSeriousViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(
    serious.map((v) => `${v.id}: ${v.nodes.length} nodes`),
    `axe on ${page.url()}`,
  ).toEqual([]);
}

const pages = [
  ['/', 'Gemini Nano is tested in 5 languages. Your users write in more.'],
  ['/coverage', 'Where Gemini Nano holds up'],
  ['/install', 'Add Ede to your Firebase AI Logic app'],
  ['/data', 'The messages Ede measures with'],
  ['/device', 'Can this computer run Gemini Nano?'],
] as const;

for (const [path, title] of pages) {
  test(`${path} renders and has no serious accessibility violations`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expectNoSeriousViolations(page);
  });
}

test('shows the not-in-this-browser chip where Chrome has no on-device model', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status').filter({ hasText: 'Gemini Nano' })).toHaveText(
    /not in this browser/,
  );
});

test('loads 40 labelled messages into the Inbox', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.message')).toHaveCount(40);
  await expect(page.getByText('40 public tweets in 10 languages')).toBeVisible();
});

test('composer routes a Yorùbá message to the cloud before sending, with the reason', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel('Try your own message').fill('Ẹ ṣé gan-an fún iṣẹ́ rere tí ẹ ṣe fún wa');
  await expect(page.locator('.composer__presend')).toContainText(
    'Cloud · Yorùbá · Cloud · this browser has no on-device model.',
  );
});

test('Private mode without Nano blocks the message instead of sending it', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel(/Private mode/).check();
  await page.getByLabel('Try your own message').fill('Abeg wetin dey happen for this una office');
  await expect(page.locator('.composer__presend')).toContainText(
    "Private mode is on and Gemini Nano isn't available here; not run.",
  );
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('was not run and not sent anywhere')).toBeVisible();
});

test('navigates between pages without a reload and marks the current page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation').getByRole('link', { name: 'Coverage' }).click();
  await expect(page).toHaveURL(/\/coverage$/);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Coverage' }),
  ).toHaveAttribute('aria-current', 'page');
});

test('unknown paths show the not-found page', async ({ page }) => {
  await page.goto('/nowhere');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page doesn't exist.");
  await page.getByRole('link', { name: 'Go to Inbox' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('Private mode answers at once while Gemini Nano is still downloadable', async ({ page }) => {
  // A Prompt API whose download never finishes: sending must not wait for it.
  await page.addInitScript(() => {
    (globalThis as { LanguageModel?: unknown }).LanguageModel = {
      availability: async () => 'downloadable',
      create: () => new Promise(() => undefined),
    };
  });
  await page.goto('/');
  await page.getByLabel(/Private mode/).check();
  await page.getByLabel('Try your own message').fill('Abeg wetin dey happen for this una office');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('was not run and not sent anywhere')).toBeVisible({ timeout: 3000 });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('keeps the header to one row and moves pages into a menu sheet', async ({ page }) => {
    await page.goto('/');
    const menu = page.getByRole('button', { name: 'Menu' });
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await menu.click();
    await expect(page.getByRole('button', { name: 'Close' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await expect(page.getByRole('navigation').getByRole('link', { name: /Inbox/ })).toBeFocused();
    await expectNoSeriousViolations(page);
    await page.getByRole('navigation').getByRole('link', { name: /Data/ }).click();
    await expect(page).toHaveURL(/\/data$/);
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  test('closes the menu sheet with Escape and returns focus to the button', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
    await expect(page.getByRole('navigation')).toHaveCount(0);
  });
});
