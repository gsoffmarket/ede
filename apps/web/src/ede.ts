import { Ede, loadConfig, sentiment, type DeviceState, type EdeConfig } from '@ede/core';
import { useSyncExternalStore } from 'react';
import { ai, auth, firestore, remoteConfig } from './firebase.ts';

// Gemini 3.5 Flash-Lite is the free-tier default model of Firebase JS SDK 13.
const CLOUD_MODEL = 'gemini-3.5-flash-lite';
// The free tier allows 15 requests per minute per project for this model
// (observed in the 429 QuotaFailure); 12 leaves headroom for retries.
export const CLOUD_PER_MINUTE = 12;

/** ede is the app's single router for the sentiment feature. */
export const ede = new Ede({
  ai,
  firestore,
  auth,
  feature: sentiment,
  cloudModel: CLOUD_MODEL,
  setVersion: 'v1',
  cloudPerMinute: CLOUD_PER_MINUTE,
});

let snapshot = { device: ede.device, checked: ede.deviceChecked };
ede.subscribe(() => {
  snapshot = { device: ede.device, checked: ede.deviceChecked };
});

/** useDevice re-renders when the on-device model state changes. */
export function useDevice(): { device: DeviceState; checked: boolean } {
  return useSyncExternalStore(
    (listener) => ede.subscribe(listener),
    () => snapshot,
  );
}

// Production fetches at most every minute so a changed bar shows up on the
// next reload; Remote Config throttles harder intervals client-side anyway.
remoteConfig.settings.minimumFetchIntervalMillis = 60_000;

interface CoverageSnapshot {
  version: number;
  config: EdeConfig | null;
  runsLoaded: boolean;
  error: string | null;
}

let coverageSnapshot: CoverageSnapshot = {
  version: 0,
  config: null,
  runsLoaded: false,
  error: null,
};
const coverageListeners = new Set<() => void>();

function publish(change: Partial<CoverageSnapshot>): void {
  coverageSnapshot = { ...coverageSnapshot, ...change, version: coverageSnapshot.version + 1 };
  for (const listener of coverageListeners) listener();
}

/** startCoverage loads the routing config and follows stored runs; call once after sign-in. */
export async function startCoverage(): Promise<void> {
  const config = await loadConfig(remoteConfig);
  ede.configure(config);
  publish({ config });
  ede.watchRuns(
    () => publish({ runsLoaded: true, error: null }),
    (error) => publish({ error: error.message }),
  );
}

/** useCoverage re-renders whenever runs or routing config change. */
export function useCoverage(): CoverageSnapshot {
  return useSyncExternalStore(
    (listener) => {
      coverageListeners.add(listener);
      return () => coverageListeners.delete(listener);
    },
    () => coverageSnapshot,
  );
}
