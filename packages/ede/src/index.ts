export {
  Ede,
  type Comparison,
  type EdeOptions,
  type LanguageOutcome,
  type MeasureOptions,
  type MeasureProgress,
  type Origin,
  type RunResult,
} from './ede.ts';
export { type MeasureItem } from './measure.ts';
export { loadConfig, REMOTE_CONFIG_DEFAULTS, type EdeConfig } from './config.ts';
export { aggregate, type CoverageRow, type StoredRun } from './coverage.ts';
export {
  decide,
  DEFAULT_THRESHOLDS,
  type Availability,
  type Decision,
  type DeviceState,
  type LangStats,
  type Privacy,
  type ReasonCode,
  type Route,
  type Thresholds,
} from './decide.ts';
export { mapError, type ErrorCode } from './errors.ts';
export type { FeatureSpec } from './feature.ts';
export { sentiment, type SentimentLabel } from './features/sentiment.ts';
export { identifyRules, type LangResult } from './langid/langid.ts';
export {
  CHROME_TESTED,
  LANG_NAMES,
  MEASURED_LANGS,
  type LangCode,
  type MeasuredLang,
} from './languages.ts';
export { Pacer, Serial } from './pace.ts';
export { wilson, type Acc } from './stats.ts';
