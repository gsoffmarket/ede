import { Ede, sentiment, type DeviceState } from '@ede/core';
import { useSyncExternalStore } from 'react';
import { ai, auth, firestore } from './firebase.ts';

// Gemini 3.5 Flash-Lite is the free-tier default model of Firebase JS SDK 13.
const CLOUD_MODEL = 'gemini-3.5-flash-lite';
// The free tier allows 15 requests per minute per project for this model
// (observed in the 429 QuotaFailure); 12 leaves headroom for retries.
const CLOUD_PER_MINUTE = 12;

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
