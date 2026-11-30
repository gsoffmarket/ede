import { defineConfig } from 'vitest/config';

// The threshold covers the pure core: routing, statistics, language ID,
// measurement summaries, coverage pooling, pacing and error mapping. The
// I/O shell (ede.ts, device.ts, egress.ts, config.ts, events.ts, models.ts)
// talks to Chrome's Prompt API and Firebase, and is exercised by the
// end-to-end suite and `pnpm verify:live` instead of unit tests.
export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: [
        'src/decide.ts',
        'src/stats.ts',
        'src/langid/langid.ts',
        'src/measure.ts',
        'src/coverage.ts',
        'src/pace.ts',
        'src/errors.ts',
        'src/features/sentiment.ts',
      ],
      thresholds: { lines: 90 },
    },
  },
});
