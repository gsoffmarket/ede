import { AIError } from 'firebase/ai';
import { describe, expect, it } from 'vitest';
import { isInfrastructureError, mapError } from '../src/errors.ts';

describe('mapError', () => {
  it.each<[string, unknown, string]>([
    [
      'untested language',
      new DOMException('untested language', 'NotSupportedError'),
      'NANO_LANGUAGE_REFUSED',
    ],
    ['abort', new DOMException('stopped', 'AbortError'), 'ABORTED'],
    ['HTTP 429', new AIError('fetch-error', 'quota', { status: 429 }), 'CLOUD_RATE_LIMITED'],
    [
      'resource exhausted',
      new AIError('error', 'RESOURCE_EXHAUSTED: try later'),
      'CLOUD_RATE_LIMITED',
    ],
    [
      'App Check',
      new AIError('fetch-error', 'App Check token is invalid', { status: 401 }),
      'APP_CHECK_FAILED',
    ],
    [
      'missing LanguageModel',
      new AIError('api-not-enabled', 'Local LanguageModel API not available in this environment.'),
      'NANO_NOT_READY',
    ],
    [
      'ONLY_ON_DEVICE without a model',
      new AIError(
        'unsupported',
        'Inference mode is ONLY_ON_DEVICE, but an on-device model is not available.',
      ),
      'NANO_NOT_READY',
    ],
    ['fetch failure', new AIError('fetch-error', 'Failed to fetch'), 'NETWORK'],
    ['browser offline', new TypeError('Failed to fetch'), 'NETWORK'],
    ['anything else', new Error('boom'), 'UNKNOWN'],
  ])('maps %s', (_name, error, want) => {
    expect(mapError(error)).toBe(want);
  });
});

describe('isInfrastructureError', () => {
  it.each([
    ['CLOUD_RATE_LIMITED', true],
    ['NETWORK', true],
    ['PARSE_FAILED', false],
    ['NANO_LANGUAGE_REFUSED', false],
    ['APP_CHECK_FAILED', false],
  ])('classifies %s as %s', (code, want) => {
    expect(isInfrastructureError(code)).toBe(want);
  });
});
