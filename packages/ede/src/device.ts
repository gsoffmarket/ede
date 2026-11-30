import type { Availability, DeviceState } from './decide.ts';

interface LanguageModelStatic {
  availability(options?: object): Promise<Availability>;
}

declare global {
  // Chrome's Prompt API global, present only where Chrome ships it.
  var LanguageModel: LanguageModelStatic | undefined;
}

/**
 * nanoCreateOptions declares English input and output to Chrome. The
 * instruction and the label are English; declaring the message's real
 * language makes Chrome report every untested language as unavailable,
 * which would hide exactly the behaviour Ede exists to measure. Returns a
 * fresh object because the Firebase SDK mutates the options it is given.
 */
export function nanoCreateOptions() {
  return {
    expectedInputs: [{ type: 'text' as const, languages: ['en'] }],
    expectedOutputs: [{ type: 'text' as const, languages: ['en'] }],
  };
}

/** readDevice reports whether Gemini Nano can run here right now. */
export async function readDevice(): Promise<DeviceState> {
  const online = navigator.onLine;
  const model = globalThis.LanguageModel;
  if (!model) return { apiPresent: false, availability: 'unavailable', online };
  try {
    return {
      apiPresent: true,
      availability: await model.availability(nanoCreateOptions()),
      online,
    };
  } catch {
    return { apiPresent: true, availability: 'unavailable', online };
  }
}

/**
 * isNanoReady is the guard in front of every ONLY_ON_DEVICE call. Without
 * the LanguageModel global the Firebase SDK builds no on-device adapter
 * and silently sends ONLY_ON_DEVICE requests to the cloud
 * (firebase/firebase-js-sdk#10635), so Ede checks before calling.
 */
export async function isNanoReady(): Promise<boolean> {
  const device = await readDevice();
  return device.apiPresent && device.availability === 'available';
}

/** chromeVersion returns the full Chrome version, or null outside Chrome. */
export async function chromeVersion(): Promise<{ major: number; full: string } | null> {
  const uaData = (navigator as Navigator & { userAgentData?: UADataLike }).userAgentData;
  if (uaData) {
    const { fullVersionList } = await uaData.getHighEntropyValues(['fullVersionList']);
    const chrome = fullVersionList?.find(
      (b) => b.brand === 'Google Chrome' || b.brand === 'Chromium',
    );
    if (chrome) return { major: Number.parseInt(chrome.version, 10), full: chrome.version };
  }
  const match = /Chrome\/(\d+)[\d.]*/.exec(navigator.userAgent);
  return match?.[1] ? { major: Number.parseInt(match[1], 10), full: match[0].slice(7) } : null;
}

interface UADataLike {
  getHighEntropyValues(
    hints: string[],
  ): Promise<{ fullVersionList?: { brand: string; version: string }[] }>;
}
