import { describe, expect, it } from 'vitest';
import { Pacer, Serial } from '../src/pace.ts';

function fakeClock() {
  let now = 0;
  const sleeps: number[] = [];
  return {
    now: () => now,
    sleep: async (ms: number) => {
      sleeps.push(ms);
      now += ms;
    },
    sleeps,
  };
}

describe('Pacer', () => {
  it('spaces calls evenly at the per-minute rate', async () => {
    const clock = fakeClock();
    const pacer = new Pacer(12, clock.now, clock.sleep);
    for (let i = 0; i < 4; i++) await pacer.wait();
    expect(clock.sleeps).toEqual([5000, 5000, 5000]);
  });

  it('lets a call through at once after a long idle gap', async () => {
    const clock = fakeClock();
    const pacer = new Pacer(12, clock.now, clock.sleep);
    await pacer.wait();
    await clock.sleep(60_000);
    clock.sleeps.length = 0;
    await pacer.wait();
    expect(clock.sleeps).toEqual([]);
  });

  it('gives concurrent callers distinct slots', async () => {
    const clock = { now: () => 0, sleeps: [] as number[] };
    const pacer = new Pacer(15, clock.now, async (ms) => void clock.sleeps.push(ms));
    await Promise.all([pacer.wait(), pacer.wait(), pacer.wait()]);
    expect(clock.sleeps).toEqual([4000, 8000]);
  });

  it('rejects a non-positive rate', () => {
    expect(() => new Pacer(0)).toThrow('perMinute must be positive, got 0');
  });
});

describe('Serial', () => {
  it('runs tasks one at a time, in order, even when one fails', async () => {
    const serial = new Serial();
    const log: string[] = [];
    const task =
      (name: string, fail = false) =>
      async () => {
        log.push(`start ${name}`);
        await new Promise((resolve) => setTimeout(resolve, 5));
        log.push(`end ${name}`);
        if (fail) throw new Error(name);
        return name;
      };
    const results = await Promise.allSettled([
      serial.run(task('a')),
      serial.run(task('b', true)),
      serial.run(task('c')),
    ]);
    expect(log).toEqual(['start a', 'end a', 'start b', 'end b', 'start c', 'end c']);
    expect(results.map((r) => r.status)).toEqual(['fulfilled', 'rejected', 'fulfilled']);
  });
});
