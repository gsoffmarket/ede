import type { Auth } from 'firebase/auth';
import { collection, doc, serverTimestamp, writeBatch, type Firestore } from 'firebase/firestore';
import type { ReasonCode, Route } from './decide.ts';
import type { ErrorCode } from './errors.ts';
import type { LangResult } from './langid/langid.ts';

/**
 * RouteEvent is one routed call as recorded in Firestore. It never holds
 * message text: Firestore rules reject any field not listed here.
 */
export interface RouteEvent {
  featureId: string;
  promptVersion: string;
  lang: LangResult['code'];
  langConfidence: number;
  langSource: LangResult['source'];
  route: Route;
  reason: ReasonCode;
  inferenceSource: InferenceSourceRecord;
  sourceMismatch: boolean;
  ok: boolean;
  errorCode: ErrorCode | 'none';
  latencyMs: number;
  chromeMajor: number;
  origin: 'inbox' | 'composer' | 'compare';
}

/** InferenceSourceRecord is where a call actually ran, or `none` if no call was made. */
export type InferenceSourceRecord = 'on_device' | 'in_cloud' | 'none';

// Bump with the Firestore rules whenever the event shape changes.
const EVENT_SCHEMA_VERSION = 1;
const FLUSH_EVERY_MS = 5_000;
const FLUSH_AT_COUNT = 20;
// A Firestore batch holds at most 500 writes; keep the queue under one batch
// so a long sign-in outage cannot grow memory without bound.
const QUEUE_MAX = 500;

/**
 * EventQueue batches route events and writes them every 5 seconds or 20
 * events, whichever comes first. Events wait in memory while anonymous
 * sign-in has not completed; the oldest are dropped past QUEUE_MAX.
 */
export class EventQueue {
  #pending: RouteEvent[] = [];
  #timer: ReturnType<typeof setTimeout> | undefined;
  #firestore: Firestore;
  #auth: Auth;
  #deviceId: string;

  constructor(firestore: Firestore, auth: Auth, deviceId: string) {
    this.#firestore = firestore;
    this.#auth = auth;
    this.#deviceId = deviceId;
  }

  enqueue(event: RouteEvent): void {
    this.#pending.push(event);
    if (this.#pending.length > QUEUE_MAX) this.#pending.splice(0, this.#pending.length - QUEUE_MAX);
    if (this.#pending.length >= FLUSH_AT_COUNT) {
      void this.flush();
      return;
    }
    this.#timer ??= setTimeout(() => void this.flush(), FLUSH_EVERY_MS);
  }

  /** flush writes every pending event; failed writes stay queued for the next flush. */
  async flush(): Promise<void> {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    const uid = this.#auth.currentUser?.uid;
    if (!uid || this.#pending.length === 0) return;
    const sending = this.#pending.splice(0, this.#pending.length);
    const batch = writeBatch(this.#firestore);
    const events = collection(this.#firestore, 'events');
    for (const event of sending) {
      batch.set(doc(events), {
        ...event,
        schema: EVENT_SCHEMA_VERSION,
        uid,
        deviceId: this.#deviceId,
        createdAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      this.#pending.unshift(...sending);
      throw new Error(`write ${sending.length} route events`, { cause: error });
    }
  }
}
