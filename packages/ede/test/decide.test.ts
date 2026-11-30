import { describe, expect, it } from 'vitest';
import { DEFAULT_THRESHOLDS, decide, type DecideInput, type LangStats } from '../src/decide.ts';
import { wilson } from '../src/stats.ts';

const yoruba = { code: 'yo', confidence: 0.94, source: 'rules' } as const;
const english = { code: 'en', confidence: 0.9, source: 'rules' } as const;
const ready = { apiPresent: true, availability: 'available', online: true } as const;

function input(overrides: Partial<DecideInput> = {}): DecideInput {
  return {
    lang: yoruba,
    stats: undefined,
    thresholds: DEFAULT_THRESHOLDS,
    device: ready,
    privacy: 'default',
    chromeMajor: 158,
    ...overrides,
  };
}

function stats(
  nano: [number, number],
  cloud: [number, number],
  otherChromeMajor?: number,
): LangStats {
  const s: LangStats = { nano: wilson(...nano), cloud: wilson(...cloud) };
  if (otherChromeMajor !== undefined) s.otherChromeMajor = otherChromeMajor;
  return s;
}

describe('decide', () => {
  it.each<[string, Partial<DecideInput>, string, string]>([
    ['private mode with Nano', { privacy: 'device_only' }, 'device_only', 'PRIVATE_MODE'],
    [
      'private mode without Nano',
      { privacy: 'device_only', device: { ...ready, availability: 'downloadable' } },
      'blocked',
      'PRIVATE_MODE_NO_NANO',
    ],
    [
      'no LanguageModel API',
      { device: { ...ready, apiPresent: false } },
      'cloud',
      'NO_ON_DEVICE_API',
    ],
    [
      'model unavailable',
      { device: { ...ready, availability: 'unavailable' } },
      'cloud',
      'NANO_UNAVAILABLE',
    ],
    [
      'model downloadable',
      { device: { ...ready, availability: 'downloadable' } },
      'cloud',
      'NANO_DOWNLOADABLE',
    ],
    [
      'model downloading',
      { device: { ...ready, availability: 'downloading' } },
      'cloud',
      'NANO_DOWNLOADING',
    ],
    ['offline with Nano', { device: { ...ready, online: false } }, 'device', 'OFFLINE'],
    [
      'unknown language',
      { lang: { code: 'und', confidence: 0, source: 'rules' } },
      'cloud',
      'LANGUAGE_UNCERTAIN',
    ],
    [
      'low language confidence',
      { lang: { ...yoruba, confidence: 0.59 } },
      'cloud',
      'LANGUAGE_UNCERTAIN',
    ],
    ['untested language, not measured', {}, 'cloud', 'NOT_MEASURED_UNTESTED'],
    ['tested language, not measured', { lang: english }, 'device', 'NOT_MEASURED_TESTED'],
    ['Nano holds up', { stats: stats([45, 60], [48, 60]) }, 'device', 'MEASURED_OK'],
    ['Nano below the floor', { stats: stats([20, 60], [22, 60]) }, 'cloud', 'MEASURED_BELOW_BAR'],
    [
      'Nano too far behind cloud',
      { stats: stats([42, 60], [55, 60]) },
      'cloud',
      'MEASURED_BELOW_BAR',
    ],
  ])('%s', (_name, overrides, route, reason) => {
    const got = decide(input(overrides));
    expect({ route: got.route, reason: got.reason }).toEqual({ route, reason });
    expect(got.reasonText.length).toBeGreaterThan(0);
  });

  it('privacy wins over a missing API', () => {
    const got = decide(input({ privacy: 'device_only', device: { ...ready, apiPresent: false } }));
    expect(got.route).toBe('blocked');
  });

  it('needs minN answers from both models before trusting a measurement', () => {
    const minN = DEFAULT_THRESHOLDS.minN;
    expect(decide(input({ stats: stats([minN - 1, minN - 1], [minN, minN]) })).reason).toBe(
      'NOT_MEASURED_UNTESTED',
    );
    expect(decide(input({ stats: stats([minN, minN], [minN - 1, minN - 1]) })).reason).toBe(
      'NOT_MEASURED_UNTESTED',
    );
    expect(decide(input({ stats: stats([minN, minN], [minN, minN]) })).reason).toBe('MEASURED_OK');
  });

  it('accepts a gap exactly at maxGap and rejects one just over', () => {
    const at = decide(input({ stats: stats([48, 60], [54, 60]) }));
    expect(at.reason).toBe('MEASURED_OK');
    const over = decide(input({ stats: stats([48, 60], [55, 60]) }));
    expect(over.reason).toBe('MEASURED_BELOW_BAR');
  });

  it('follows the unmeasured policy and unknown route from thresholds', () => {
    const thresholds = {
      ...DEFAULT_THRESHOLDS,
      unmeasuredPolicy: 'device',
      unknownRoute: 'device',
    } as const;
    expect(decide(input({ thresholds })).route).toBe('device');
    expect(
      decide(input({ thresholds, lang: { code: 'und', confidence: 0, source: 'rules' } })).route,
    ).toBe('device');
  });

  it('explains a measured route with the numbers it used', () => {
    const got = decide(input({ stats: stats([25, 60], [43, 60]) }));
    expect(got.reasonText).toBe(
      'Cloud · Nano scored 42% (95% CI 30–54%) on 60 Yorùbá answers; cloud 72%.',
    );
  });

  it('names the Chrome version when Nano was measured on another one', () => {
    const got = decide(input({ stats: stats([45, 60], [48, 60], 157) }));
    expect(got.reasonText).toContain('(Measured on Chrome 157, this is Chrome 158.)');
  });
});
