import { describe, expect, it } from 'vitest';
import { aggregate, type CoverageScope, type StoredRun } from '../src/coverage.ts';

const scope: CoverageScope = {
  chromeMajor: 158,
  cloudModel: 'gemini-3.5-flash-lite',
  trustedUids: new Set(),
};

function run(overrides: Partial<StoredRun>): StoredRun {
  return {
    uid: 'builder',
    deviceId: 'laptop',
    lang: 'yo',
    model: 'nano',
    chromeMajor: 158,
    correct: 30,
    n: 60,
    egressCount: 0,
    createdAt: new Date('2026-11-30T18:00:00Z'),
    ...overrides,
  };
}
const cloud = (overrides: Partial<StoredRun> = {}) =>
  run({ model: 'cloud', cloudModel: 'gemini-3.5-flash-lite', correct: 45, ...overrides });

describe('aggregate', () => {
  it('pools Nano and cloud answers for the running Chrome version', () => {
    const rows = aggregate(
      [run({}), run({ correct: 10, n: 15, deviceId: 'desktop' }), cloud()],
      scope,
    );
    const yo = rows.get('yo');
    expect(yo?.stats.nano).toMatchObject({ correct: 40, n: 75 });
    expect(yo?.stats.cloud).toMatchObject({ correct: 45, n: 60 });
    expect(yo?.stats.otherChromeMajor).toBeUndefined();
    expect(yo?.devices).toBe(2);
  });

  it('falls back to the newest other Chrome version and says which', () => {
    const rows = aggregate(
      [run({ chromeMajor: 156, correct: 5 }), run({ chromeMajor: 157 }), cloud()],
      scope,
    );
    expect(rows.get('yo')?.stats).toMatchObject({ otherChromeMajor: 157, nano: { correct: 30 } });
  });

  it('ignores Nano runs with egress and cloud runs from another model', () => {
    const rows = aggregate(
      [run({ egressCount: 2 }), cloud(), cloud({ cloudModel: 'other', correct: 0 })],
      scope,
    );
    expect(rows.has('yo')).toBe(false);
    const withClean = aggregate(
      [run({}), cloud(), cloud({ cloudModel: 'other', correct: 0 })],
      scope,
    );
    expect(withClean.get('yo')?.stats.cloud).toMatchObject({ correct: 45, n: 60 });
  });

  it('counts only trusted measurers when an allowlist is set', () => {
    const forged = run({ uid: 'mallory', correct: 60 });
    const rows = aggregate([run({}), forged, cloud()], {
      ...scope,
      trustedUids: new Set(['builder']),
    });
    expect(rows.get('yo')?.stats.nano).toMatchObject({ correct: 30, n: 60 });
  });

  it('limits to one device in device scope', () => {
    const rows = aggregate([run({}), run({ deviceId: 'other', correct: 0 }), cloud()], {
      ...scope,
      deviceId: 'laptop',
    });
    expect(rows.get('yo')?.stats.nano).toMatchObject({ correct: 30, n: 60 });
  });

  it('leaves out runs that scored rate limits as misses', () => {
    const rateLimited = cloud({ correct: 34, errors: { CLOUD_RATE_LIMITED: 12 } });
    const rows = aggregate([run({}), rateLimited, cloud({ correct: 41 })], scope);
    expect(rows.get('yo')?.stats.cloud).toMatchObject({ correct: 41, n: 60 });
    expect(aggregate([run({}), rateLimited], scope).has('yo')).toBe(false);
  });

  it("keeps runs whose only errors are the model's own", () => {
    const rows = aggregate([run({ errors: { PARSE_FAILED: 2 } }), cloud()], scope);
    expect(rows.get('yo')?.stats.nano).toMatchObject({ correct: 30, n: 60 });
  });

  it('needs both models before a language has a row', () => {
    expect(aggregate([run({})], scope).size).toBe(0);
  });
});
