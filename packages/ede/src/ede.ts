import type { AI } from 'firebase/ai';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import {
  decide,
  DEFAULT_THRESHOLDS,
  type Decision,
  type DeviceState,
  type LangStats,
  type Privacy,
  type Thresholds,
} from './decide.ts';
import { chromeVersion, isNanoReady, readDevice } from './device.ts';
import { mapError, type ErrorCode } from './errors.ts';
import { EventQueue, type InferenceSourceRecord, type RouteEvent } from './events.ts';
import type { FeatureSpec } from './feature.ts';
import { identifyRules, type LangResult, type Lexicons } from './langid/langid.ts';
import lexicons from './langid/lexicons.v1.json';
import type { MeasuredLang } from './languages.ts';
import { createModels, type Models } from './models.ts';
import { Pacer, Serial } from './pace.ts';

/** RunResult is the outcome of one routed call. */
export interface RunResult<L extends string> {
  label: L | null;
  decision: Decision;
  inferenceSource: InferenceSourceRecord;
  latencyMs: number;
  ok: boolean;
  errorCode?: ErrorCode;
}

/** EdeOptions wires Ede to the app's Firebase services and one feature. */
export interface EdeOptions<L extends string> {
  ai: AI;
  firestore: Firestore;
  auth: Auth;
  feature: FeatureSpec<L>;
  cloudModel: string;
  /** cloudPerMinute caps cloud calls from this page; keep it under the project's quota. */
  cloudPerMinute: number;
}

/** Origin says which part of the product made a call, for the route log. */
export type Origin = RouteEvent['origin'];

type Outcome<L extends string> = Omit<RunResult<L>, 'decision' | 'latencyMs'>;

const DEVICE_ID_KEY = 'ede.deviceId';

/**
 * Ede wraps a feature's Firebase AI Logic models and routes each request
 * on-device or to the cloud by the measured accuracy for its language.
 */
export class Ede<L extends string> {
  readonly feature: FeatureSpec<L>;
  #models: Models;
  #events: EventQueue;
  #cloudPacer: Pacer;
  #deviceSerial = new Serial();
  #device: DeviceState = { apiPresent: false, availability: 'unavailable', online: true };
  #deviceChecked = false;
  #chromeMajor = 0;
  #thresholds: Thresholds = DEFAULT_THRESHOLDS;
  #coverage = new Map<MeasuredLang, LangStats>();
  #listeners = new Set<() => void>();

  constructor(options: EdeOptions<L>) {
    this.feature = options.feature;
    this.#models = createModels(options.ai, options.feature, options.cloudModel);
    this.#cloudPacer = new Pacer(options.cloudPerMinute);
    this.#events = new EventQueue(options.firestore, options.auth, deviceId());
    for (const event of ['focus', 'online', 'offline']) {
      globalThis.addEventListener?.(event, () => void this.refreshDevice());
    }
  }

  /** device is the last known on-device model state. */
  get device(): DeviceState {
    return this.#device;
  }

  /** deviceChecked is false until the first availability check has finished. */
  get deviceChecked(): boolean {
    return this.#deviceChecked;
  }

  /** chromeMajor is the running Chrome major version, or 0 outside Chrome. */
  get chromeMajor(): number {
    return this.#chromeMajor;
  }

  /** subscribe calls `listener` whenever device state changes; returns an unsubscribe. */
  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /** refreshDevice re-reads model availability and notifies subscribers. */
  async refreshDevice(): Promise<void> {
    this.#device = await readDevice();
    this.#chromeMajor ||= (await chromeVersion())?.major ?? 0;
    this.#deviceChecked = true;
    for (const listener of this.#listeners) listener();
  }

  /**
   * prepareDevice starts or joins the Gemini Nano download. Chrome only
   * allows the download from a user gesture, so call it from a click.
   */
  async prepareDevice(onProgress?: (fraction: number) => void): Promise<void> {
    if (!globalThis.LanguageModel) return;
    await this.#models.preferDevice.initializeDeviceModel(onProgress);
    await this.refreshDevice();
  }

  /** identify returns the language of `text` using the on-device rules. */
  identify(text: string): LangResult {
    return identifyRules(text, lexicons as Lexicons);
  }

  /** route returns where `text` would run and why, without running it. */
  route(text: string, privacy: Privacy = 'default'): Decision {
    const lang = this.identify(text);
    const stats = lang.code === 'und' ? undefined : this.#coverage.get(lang.code);
    return decide({
      lang,
      stats,
      thresholds: this.#thresholds,
      device: this.#device,
      privacy,
      chromeMajor: this.#chromeMajor,
    });
  }

  /** run routes `text`, runs it on the chosen model and records the route. */
  async run(text: string, origin: Origin, privacy: Privacy = 'default'): Promise<RunResult<L>> {
    const decision = this.route(text, privacy);
    const started = performance.now();
    const outcome = await this.#call(text, decision);
    const result: RunResult<L> = {
      ...outcome,
      decision,
      latencyMs: Math.round(performance.now() - started),
    };
    this.#events.enqueue(toEvent(this.feature, decision, result, origin, this.#chromeMajor));
    return result;
  }

  /** flush writes any queued route events now. */
  flush(): Promise<void> {
    return this.#events.flush();
  }

  async #call(text: string, decision: Decision): Promise<Outcome<L>> {
    const prompt = this.feature.buildPrompt(text);
    if (decision.route === 'blocked') {
      return { label: null, inferenceSource: 'none', ok: false, errorCode: 'NANO_NOT_READY' };
    }
    if (decision.route === 'device_only' && !(await isNanoReady())) {
      return { label: null, inferenceSource: 'none', ok: false, errorCode: 'NANO_NOT_READY' };
    }
    const model = {
      device: this.#models.preferDevice,
      cloud: this.#models.preferCloud,
      device_only: this.#models.onlyDevice,
    }[decision.route];
    try {
      if (decision.route === 'cloud') {
        await this.#cloudPacer.wait();
        return this.#parse(await model.generateContent(prompt));
      }
      return this.#parse(await this.#deviceSerial.run(() => model.generateContent(prompt)));
    } catch (error) {
      const code = mapError(error);
      // Nano may refuse an untested language outright. Outside Private mode
      // the request still deserves an answer, so it goes to the cloud and
      // the refusal stays on the record.
      if (code !== 'NANO_LANGUAGE_REFUSED' || decision.route !== 'device') {
        return { label: null, inferenceSource: 'none', ok: false, errorCode: code };
      }
      try {
        return {
          ...this.#parse(await this.#models.onlyCloud.generateContent(prompt)),
          errorCode: code,
        };
      } catch (retryError) {
        return { label: null, inferenceSource: 'none', ok: false, errorCode: mapError(retryError) };
      }
    }
  }

  #parse(result: Awaited<ReturnType<Models['onlyCloud']['generateContent']>>): Outcome<L> {
    const label = this.feature.parse(result.response.text());
    const inferenceSource = result.response.inferenceSource ?? 'none';
    return label === null
      ? { label, inferenceSource, ok: false, errorCode: 'PARSE_FAILED' as const }
      : { label, inferenceSource, ok: true };
  }
}

function toEvent<L extends string>(
  feature: FeatureSpec<L>,
  decision: Decision,
  result: RunResult<L>,
  origin: Origin,
  chromeMajor: number,
): RouteEvent {
  const expected = decision.route === 'cloud' ? 'in_cloud' : 'on_device';
  return {
    featureId: feature.id,
    promptVersion: feature.version,
    lang: decision.lang.code,
    langConfidence: decision.lang.confidence,
    langSource: decision.lang.source,
    route: decision.route,
    reason: decision.reason,
    inferenceSource: result.inferenceSource,
    sourceMismatch: result.inferenceSource !== 'none' && result.inferenceSource !== expected,
    ok: result.ok,
    errorCode: result.errorCode ?? 'none',
    latencyMs: result.latencyMs,
    chromeMajor,
    origin,
  };
}

function deviceId(): string {
  const existing = globalThis.localStorage?.getItem(DEVICE_ID_KEY);
  if (existing) return existing;
  const created = crypto.randomUUID();
  globalThis.localStorage?.setItem(DEVICE_ID_KEY, created);
  return created;
}
