/*
 * Routing thresholds and the trusted-measurer allowlist live in Remote
 * Config, so the bar can move without a redeploy. Values are parsed and
 * range-checked here; anything invalid falls back to the code default
 * rather than routing on a nonsense bar.
 */
import { fetchAndActivate, getValue, type RemoteConfig } from 'firebase/remote-config';
import { DEFAULT_THRESHOLDS, type Thresholds } from './decide.ts';

/** EdeConfig is the routing configuration in force. */
export interface EdeConfig {
  thresholds: Thresholds;
  /** trustedUids lists measurers whose runs count; empty trusts everyone. */
  trustedUids: ReadonlySet<string>;
  /** fromDefaults is true when Remote Config could not be fetched. */
  fromDefaults: boolean;
}

/** REMOTE_CONFIG_DEFAULTS mirror remoteconfig.template.json; keep them in step. */
export const REMOTE_CONFIG_DEFAULTS = {
  ede_min_accuracy_lower: DEFAULT_THRESHOLDS.minLower,
  ede_max_gap: DEFAULT_THRESHOLDS.maxGap,
  ede_min_samples: DEFAULT_THRESHOLDS.minN,
  ede_min_language_confidence: DEFAULT_THRESHOLDS.minLangConfidence,
  ede_unknown_language_route: DEFAULT_THRESHOLDS.unknownRoute,
  ede_unmeasured_policy: DEFAULT_THRESHOLDS.unmeasuredPolicy,
  ede_trusted_uids: '',
};

/** loadConfig fetches and activates Remote Config, then parses Ede's parameters. */
export async function loadConfig(remoteConfig: RemoteConfig): Promise<EdeConfig> {
  remoteConfig.defaultConfig = REMOTE_CONFIG_DEFAULTS;
  let fromDefaults = false;
  try {
    await fetchAndActivate(remoteConfig);
  } catch {
    fromDefaults = true;
  }
  const number = (key: string, low: number, high: number, fallback: number) => {
    const value = getValue(remoteConfig, key).asNumber();
    return Number.isFinite(value) && value >= low && value <= high ? value : fallback;
  };
  const choice = <T extends string>(key: string, options: readonly T[], fallback: T): T => {
    const value = getValue(remoteConfig, key).asString();
    return (options as readonly string[]).includes(value) ? (value as T) : fallback;
  };
  const d = DEFAULT_THRESHOLDS;
  return {
    thresholds: {
      minLower: number('ede_min_accuracy_lower', 0, 1, d.minLower),
      maxGap: number('ede_max_gap', 0, 1, d.maxGap),
      minN: Math.round(number('ede_min_samples', 1, 10_000, d.minN)),
      minLangConfidence: number('ede_min_language_confidence', 0, 1, d.minLangConfidence),
      unknownRoute: choice('ede_unknown_language_route', ['cloud', 'device'], d.unknownRoute),
      unmeasuredPolicy: choice(
        'ede_unmeasured_policy',
        ['chrome_tested_list', 'cloud', 'device'],
        d.unmeasuredPolicy,
      ),
    },
    trustedUids: new Set(
      getValue(remoteConfig, 'ede_trusted_uids')
        .asString()
        .split(',')
        .map((uid) => uid.trim())
        .filter((uid) => uid !== ''),
    ),
    fromDefaults,
  };
}
