/*
 * decide() is the routing policy: a pure function from what is known about
 * a request (its language, the measurements for that language, the
 * thresholds and the device) to a route and the reason for it. The reason
 * line shown to the user is generated from the same Decision object the
 * code acts on, so the explanation can never drift from the behaviour.
 */
import type { LangResult } from './langid/langid.ts';
import { CHROME_TESTED, LANG_NAMES } from './languages.ts';
import type { Acc } from './stats.ts';

/** Route is where a request runs; `blocked` means it does not run. */
export type Route = 'device' | 'cloud' | 'device_only' | 'blocked';

/** Privacy is the user's choice: default routing, or never leave the device. */
export type Privacy = 'default' | 'device_only';

/** Availability is Chrome's `LanguageModel.availability()` result. */
export type Availability = 'unavailable' | 'downloadable' | 'downloading' | 'available';

/** ReasonCode is the stable, machine-readable reason behind a route. */
export type ReasonCode =
  | 'PRIVATE_MODE'
  | 'PRIVATE_MODE_NO_NANO'
  | 'NO_ON_DEVICE_API'
  | 'NANO_UNAVAILABLE'
  | 'NANO_DOWNLOADABLE'
  | 'NANO_DOWNLOADING'
  | 'OFFLINE'
  | 'LANGUAGE_UNCERTAIN'
  | 'NOT_MEASURED_TESTED'
  | 'NOT_MEASURED_UNTESTED'
  | 'MEASURED_OK'
  | 'MEASURED_BELOW_BAR';

/** Thresholds is the routing bar, read from Remote Config. */
export interface Thresholds {
  minLower: number;
  maxGap: number;
  minN: number;
  minLangConfidence: number;
  unknownRoute: 'cloud' | 'device';
  unmeasuredPolicy: 'chrome_tested_list' | 'cloud' | 'device';
}

/** DEFAULT_THRESHOLDS apply until Remote Config answers, or when it fails. */
export const DEFAULT_THRESHOLDS: Thresholds = {
  minLower: 0.45,
  maxGap: 0.1,
  minN: 30,
  minLangConfidence: 0.6,
  unknownRoute: 'cloud',
  unmeasuredPolicy: 'chrome_tested_list',
};

/** DeviceState is what Ede knows about the on-device model right now. */
export interface DeviceState {
  apiPresent: boolean;
  availability: Availability;
  online: boolean;
}

/**
 * LangStats is the pooled measurement for one language. `chromeMajor` is
 * set when the Nano results come from a different Chrome major version
 * than the one running, because the on-device model changes with Chrome.
 */
export interface LangStats {
  nano: Acc;
  cloud: Acc;
  otherChromeMajor?: number;
}

/** DecideInput is everything the routing policy reads. */
export interface DecideInput {
  lang: LangResult;
  stats: LangStats | undefined;
  thresholds: Thresholds;
  device: DeviceState;
  privacy: Privacy;
  chromeMajor: number;
}

/** Decision is a route, why it was chosen, and the evidence used. */
export interface Decision {
  route: Route;
  reason: ReasonCode;
  reasonText: string;
  lang: LangResult;
  thresholds: Thresholds;
  stats?: LangStats;
}

/** decide applies the routing table; the first matching rule wins. */
export function decide(input: DecideInput): Decision {
  const { lang, stats, thresholds, device, privacy } = input;
  const nanoUsable = device.apiPresent && device.availability === 'available';
  const make = (route: Route, reason: ReasonCode, withStats?: LangStats): Decision => {
    const decision: Decision = { route, reason, reasonText: '', lang, thresholds };
    if (withStats) decision.stats = withStats;
    decision.reasonText = reasonText(decision, input);
    return decision;
  };

  if (privacy === 'device_only') {
    return nanoUsable
      ? make('device_only', 'PRIVATE_MODE')
      : make('blocked', 'PRIVATE_MODE_NO_NANO');
  }
  if (!device.apiPresent) return make('cloud', 'NO_ON_DEVICE_API');
  if (device.availability !== 'available')
    return make('cloud', NANO_STATE_REASON[device.availability]);
  if (!device.online)
    return make('device', 'OFFLINE', measuredEnough(stats, thresholds) ? stats : undefined);
  if (lang.code === 'und' || lang.confidence < thresholds.minLangConfidence) {
    return make(thresholds.unknownRoute, 'LANGUAGE_UNCERTAIN');
  }
  if (!stats || !measuredEnough(stats, thresholds)) {
    const tested = CHROME_TESTED.has(lang.code);
    const route = unmeasuredRoute(thresholds.unmeasuredPolicy, tested);
    return make(route, tested ? 'NOT_MEASURED_TESTED' : 'NOT_MEASURED_UNTESTED');
  }
  const holdsUp =
    stats.nano.lower >= thresholds.minLower &&
    stats.cloud.acc - stats.nano.acc <= thresholds.maxGap;
  return holdsUp
    ? make('device', 'MEASURED_OK', stats)
    : make('cloud', 'MEASURED_BELOW_BAR', stats);
}

const NANO_STATE_REASON = {
  unavailable: 'NANO_UNAVAILABLE',
  downloadable: 'NANO_DOWNLOADABLE',
  downloading: 'NANO_DOWNLOADING',
} as const satisfies Record<Exclude<Availability, 'available'>, ReasonCode>;

function measuredEnough(stats: LangStats | undefined, thresholds: Thresholds): stats is LangStats {
  return !!stats && stats.nano.n >= thresholds.minN && stats.cloud.n >= thresholds.minN;
}

function unmeasuredRoute(
  policy: Thresholds['unmeasuredPolicy'],
  tested: boolean,
): 'device' | 'cloud' {
  if (policy === 'chrome_tested_list') return tested ? 'device' : 'cloud';
  return policy;
}

function languageName(lang: LangResult): string {
  return lang.code === 'und' ? 'an unclear language' : LANG_NAMES[lang.code];
}

const percent = (x: number) => `${Math.round(x * 100)}%`;
const routeWord = (route: Route) => (route === 'cloud' ? 'Cloud' : 'On-device');

function reasonText(decision: Decision, input: DecideInput): string {
  const name = languageName(decision.lang);
  const s = decision.stats;
  const scores = s
    ? `Nano scored ${percent(s.nano.acc)} (95% CI ${Math.round(s.nano.lower * 100)}–${percent(s.nano.upper)}) on ${s.nano.n} ${name} answers; cloud ${percent(s.cloud.acc)}.` +
      (s.otherChromeMajor === undefined
        ? ''
        : ` (Measured on Chrome ${s.otherChromeMajor}, this is Chrome ${input.chromeMajor}.)`)
    : '';
  switch (decision.reason) {
    case 'PRIVATE_MODE':
      return 'Private mode: runs on this device only.';
    case 'PRIVATE_MODE_NO_NANO':
      return "Private mode is on and Gemini Nano isn't available here; not run.";
    case 'NO_ON_DEVICE_API':
      return 'Cloud · this browser has no on-device model.';
    case 'NANO_UNAVAILABLE':
      return 'Cloud · Gemini Nano is unavailable on this device.';
    case 'NANO_DOWNLOADABLE':
      return 'Cloud · Gemini Nano is not downloaded on this device.';
    case 'NANO_DOWNLOADING':
      return 'Cloud · Gemini Nano is still downloading on this device.';
    case 'OFFLINE':
      return s ? `On-device · you're offline. ${scores}` : "On-device · you're offline.";
    case 'LANGUAGE_UNCERTAIN':
      return decision.lang.code === 'und'
        ? `${routeWord(decision.route)} · language unclear.`
        : `${routeWord(decision.route)} · language unclear (best guess ${name} at ${percent(decision.lang.confidence)}).`;
    case 'NOT_MEASURED_TESTED':
      return `${routeWord(decision.route)} · not measured yet; Chrome tests ${name}.`;
    case 'NOT_MEASURED_UNTESTED':
      return `${routeWord(decision.route)} · not measured yet; Chrome doesn't test ${name}.`;
    case 'MEASURED_OK':
      return `On-device · ${scores}`;
    case 'MEASURED_BELOW_BAR':
      return `Cloud · ${scores}`;
  }
}
