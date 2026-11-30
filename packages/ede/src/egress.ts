/**
 * AI_LOGIC_HOSTS are the hosts Firebase AI Logic sends cloud inference to.
 * Observed in this SDK's request URLs (firebase 13.4.0): every cloud call,
 * for both backends, goes to firebasevertexai.googleapis.com.
 */
export const AI_LOGIC_HOSTS: readonly string[] = ['firebasevertexai.googleapis.com'];

// Resource Timing reports a request only when its response ends, so after
// the last on-device call the observer stays open this long to catch a
// request that was still in flight.
const SETTLE_MS = 500;

/**
 * EgressCounter counts requests to the AI Logic endpoint while it runs. It
 * is how Ede shows that the on-device half of a measurement sent nothing to
 * the cloud, independently of what the SDK reports as the inference source.
 */
export class EgressCounter {
  #count = 0;
  #observer: PerformanceObserver | undefined;

  start(): void {
    this.#count = 0;
    this.#observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (AI_LOGIC_HOSTS.includes(new URL(entry.name).host)) this.#count += 1;
      }
    });
    this.#observer.observe({ type: 'resource', buffered: false });
  }

  /** stop waits for in-flight requests to report, then returns the count. */
  async stop(): Promise<number> {
    await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
    for (const entry of this.#observer?.takeRecords() ?? []) {
      if (AI_LOGIC_HOSTS.includes(new URL(entry.name).host)) this.#count += 1;
    }
    this.#observer?.disconnect();
    this.#observer = undefined;
    return this.#count;
  }
}
