/**
 * Pacer spaces calls evenly so they never exceed `perMinute`. The free
 * Gemini tier allows 15 generate requests per minute per project and model;
 * a burst over that returns 429, and PREFER_IN_CLOUD then silently falls
 * back to the device, which would mislabel the route. Even spacing (rather
 * than a bursty token bucket) keeps every request under the limit.
 */
export class Pacer {
  #intervalMs: number;
  #nextSlotMs = 0;
  #now: () => number;
  #sleep: (ms: number) => Promise<void>;

  constructor(
    perMinute: number,
    now: () => number = () => performance.now(),
    sleep: (ms: number) => Promise<void> = (ms) =>
      new Promise((resolve) => setTimeout(resolve, ms)),
  ) {
    if (!(perMinute > 0)) throw new Error(`pacer: perMinute must be positive, got ${perMinute}`);
    this.#intervalMs = 60_000 / perMinute;
    this.#now = now;
    this.#sleep = sleep;
  }

  /** wait resolves when the caller may make its next call. */
  async wait(): Promise<void> {
    const now = this.#now();
    const slot = Math.max(now, this.#nextSlotMs);
    this.#nextSlotMs = slot + this.#intervalMs;
    if (slot > now) await this.#sleep(slot - now);
  }
}

/**
 * Serial runs one task at a time. Chrome gives each page one on-device
 * model, and overlapping Prompt API sessions were observed to abort.
 */
export class Serial {
  #tail: Promise<unknown> = Promise.resolve();

  run<T>(task: () => Promise<T>): Promise<T> {
    const result = this.#tail.then(task, task);
    this.#tail = result.catch(() => undefined);
    return result;
  }
}
