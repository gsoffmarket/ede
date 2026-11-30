import { defineConfig, devices } from '@playwright/test';

// The suite runs the production build with placeholder Firebase config and
// blocks Google APIs, so it needs no secrets and gives the same result on
// every run. Playwright's Chromium has no Gemini Nano, which makes this
// the "judge without Nano" flow: every page must work and route to cloud.
export default defineConfig({
  testDir: '.',
  timeout: 30_000,
  retries: 0,
  // Reduced motion stops the marquee and transitions, so axe never measures
  // contrast on an element caught mid-animation.
  use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4319', reducedMotion: 'reduce' },
  webServer: {
    command: 'pnpm --filter @ede/web exec vite preview --port 4319 --strictPort --bypass-lock',
    url: 'http://localhost:4319',
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
