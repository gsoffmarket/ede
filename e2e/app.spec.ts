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
    serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    `axe on ${page.url()}`,
  ).toEqual([]);
}

const pages = [
  ['/', 'Gemini Nano is tested in 5 languages. Your users write in more.'],
  ['/coverage', 'Where Gemini Nano holds up'],
  ['/install', 'Add Ede to your Firebase AI Logic app'],
  ['/docs', 'Ede docs'],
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

test('previews 12 of the 40 labelled messages and shows the rest on request', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('40 public tweets in 10 languages')).toBeVisible();
  await expect(page.locator('.message')).toHaveCount(12);
  await page.getByRole('button', { name: 'Show all 40 messages' }).click();
  await expect(page.locator('.message')).toHaveCount(40);
});

test('links to the GitHub repository from the header, the hero and the footer', async ({
  page,
}) => {
  await page.goto('/');
  const repo = 'https://github.com/gsoffmarket/ede';
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'View the source on GitHub' }),
  ).toHaveAttribute('href', repo);
  await expect(page.getByRole('link', { name: 'View source' })).toHaveAttribute('href', repo);
  await expect(
    page.getByRole('contentinfo').getByRole('link', { name: 'View the source on GitHub' }),
  ).toHaveAttribute('href', repo);
});

test('composer routes a Yorùbá message to the cloud before sending, with the reason', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel('Try your own message').fill('Ẹ ṣé gan-an fún iṣẹ́ rere tí ẹ ṣe fún wa');
  await expect(page.locator('.composer__presend')).toContainText(
    'This will run: Yorùbá · Cloud · this browser has no on-device model.',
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
  await page
    .getByRole('banner')
    .getByRole('navigation')
    .getByRole('link', { name: 'Coverage' })
    .click();
  await expect(page).toHaveURL(/\/coverage$/);
  await expect(
    page.getByRole('banner').getByRole('navigation').getByRole('link', { name: 'Coverage' }),
  ).toHaveAttribute('aria-current', 'page');
});

test('docs state the routing bar the code applies and link each section', async ({ page }) => {
  await page.goto('/docs');
  await expect(page.locator('#bar')).toContainText(
    "lower end of Nano's 95% Wilson interval is at least 0.45 and Nano trails the cloud model by at most 10 points, with at least 30 answers",
  );
  await page
    .getByRole('navigation', { name: 'On this page' })
    .getByRole('link', { name: 'Error codes' })
    .click();
  await expect(page).toHaveURL(/\/docs#errors$/);
  await expect(page.getByRole('heading', { name: 'Error codes' })).toBeInViewport();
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

  for (const [path] of pages) {
    test(`${path} fits the screen without sideways scrolling`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${path} is ${overflow}px wider than the screen`).toBe(0);
    });
  }

  test('keeps the header to one row and moves pages into a menu sheet', async ({ page }) => {
    await page.goto('/');
    const menu = page.getByRole('button', { name: 'Menu' });
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await menu.click();
    await expect(page.getByRole('button', { name: 'Close' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await expect(page.getByRole('banner').getByRole('link', { name: /Inbox/ })).toBeFocused();
    await expectNoSeriousViolations(page);
    await page.getByRole('banner').getByRole('link', { name: /Data/ }).click();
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
    await expect(page.getByRole('banner').getByRole('navigation')).toHaveCount(0);
  });
});
