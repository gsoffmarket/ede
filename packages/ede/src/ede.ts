import type { AI } from 'firebase/ai';
import type { Auth } from 'firebase/auth';
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  type Firestore,
} from 'firebase/firestore';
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
import { isInfrastructureError, mapError, type ErrorCode } from './errors.ts';
import { EventQueue, type InferenceSourceRecord, type RouteEvent } from './events.ts';
import type { FeatureSpec } from './feature.ts';
import { identifyRules, type LangResult, type Lexicons } from './langid/langid.ts';
import lexicons from './langid/lexicons.v1.json';
import type { MeasuredLang } from './languages.ts';
import type { EdeConfig } from './config.ts';
import { aggregate, type CoverageRow, type StoredRun } from './coverage.ts';
import { EgressCounter } from './egress.ts';
import { pickItems, stabilityOf, summarise, type Answer, type MeasureItem } from './measure.ts';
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
  /** setVersion names the labelled sets whose runs count, for example 'v1'. */
  setVersion: string;
  /** cloudPerMinute caps cloud calls from this page; keep it under the project's quota. */
  cloudPerMinute: number;
}

/** Origin says which part of the product made a call, for the route log. */
export type Origin = RouteEvent['origin'];

type Outcome<L extends string> = Omit<RunResult<L>, 'decision' | 'latencyMs'>;

/** Comparison is one model's unrouted answer in compare(). */
export type Comparison<L extends string> = Omit<RunResult<L>, 'decision'>;

/** MeasureOptions selects what one press of Measure runs. */
export interface MeasureOptions<L extends string> {
  sets: ReadonlyMap<MeasuredLang, { items: MeasureItem<L>[]; stabilityIds: ReadonlySet<string> }>;
  languages: readonly MeasuredLang[];
  perLabel: number;
  quick: boolean;
  appVersion: string;
  signal?: AbortSignal;
  onProgress?: (progress: MeasureProgress) => void;
}

/** MeasureProgress reports where a measurement is, for the progress panel. */
export interface MeasureProgress {
  lang: MeasuredLang;
  phase: 'nano' | 'cloud';
  nanoDone: number;
  cloudDone: number;
  total: number;
  egressCount: number;
}

/** LanguageOutcome is what one language's measurement produced. */
export interface LanguageOutcome {
  lang: MeasuredLang;
  nano?: { correct: number; n: number; egressCount: number; discarded: boolean };
  cloud?: { correct: number; n: number };
  error?: ErrorCode;
}

const RUN_SCHEMA_VERSION = 1;
// Coverage reads the newest runs only; 500 runs is 25 full measurements.
const RUNS_READ_MAX = 500;
const CLOUD_ATTEMPTS_MAX = 8;
const BACKOFF_BASE_MS = 2_000;
const BACKOFF_MAX_MS = 60_000;

const DEVICE_ID_KEY = 'ede.deviceId';

/**
 * Ede wraps a feature's Firebase AI Logic models and routes each request
 * on-device or to the cloud by the measured accuracy for its language.
 */
export class Ede<L extends string> {
  readonly feature: FeatureSpec<L>;
  #models: Models;
  #events: EventQueue;
  #firestore: Firestore;
  #auth: Auth;
  #cloudModel: string;
  #setVersion: string;
  #deviceId = deviceId();
  #cloudPacer: Pacer;
  #deviceSerial = new Serial();
  #device: DeviceState = { apiPresent: false, availability: 'unavailable', online: true };
  #deviceChecked = false;
  #chromeMajor = 0;
  #thresholds: Thresholds = DEFAULT_THRESHOLDS;
  #trustedUids: ReadonlySet<string> = new Set();
  #runs: StoredRun[] = [];
  #coverage = new Map<MeasuredLang, LangStats>();
  #listeners = new Set<() => void>();

  constructor(options: EdeOptions<L>) {
    this.feature = options.feature;
    this.#models = createModels(options.ai, options.feature, options.cloudModel);
    this.#cloudPacer = new Pacer(options.cloudPerMinute);
    this.#firestore = options.firestore;
    this.#auth = options.auth;
    this.#cloudModel = options.cloudModel;
    this.#setVersion = options.setVersion;
    this.#events = new EventQueue(options.firestore, options.auth, this.#deviceId);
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
    if (this.#chromeMajor === 0) {
      this.#chromeMajor = (await chromeVersion())?.major ?? 0;
      this.#recomputeCoverage();
    }
    this.#deviceChecked = true;
    for (const listener of this.#listeners) listener();
  }

  /**
   * prepareDevice starts or joins the Gemini Nano download and resolves
   * when the model is ready, which can take many minutes on a first
   * download. Chrome only allows the download from a user gesture, so call
   * it from a click; do not await it before routing a request.
   */
  async prepareDevice(onProgress?: (fraction: number) => void): Promise<void> {
    if (!globalThis.LanguageModel) return;
    await this.#models.preferDevice.initializeDeviceModel(onProgress);
    await this.refreshDevice();
  }

  /** thresholds is the routing bar in force. */
  get thresholds(): Thresholds {
    return this.#thresholds;
  }

  /** deviceId identifies this browser in stored runs. */
  get deviceId(): string {
    return this.#deviceId;
  }

  /** configure applies thresholds and the trusted-measurer list from Remote Config. */
  configure(config: EdeConfig): void {
    this.#thresholds = config.thresholds;
    this.#trustedUids = config.trustedUids;
    this.#recomputeCoverage();
  }

  /**
   * watchRuns keeps routing in step with stored measurements: every new run
   * updates coverage, and routes follow on the next request. Returns an
   * unsubscribe function.
   */
  watchRuns(onChange: () => void, onError: (error: Error) => void): () => void {
    const runs = query(
      collection(this.#firestore, 'runs'),
      where('featureId', '==', this.feature.id),
      where('promptVersion', '==', this.feature.version),
      where('setVersion', '==', this.#setVersion),
      orderBy('createdAt', 'desc'),
      limit(RUNS_READ_MAX),
    );
    return onSnapshot(
      runs,
      (snapshot) => {
        this.#runs = snapshot.docs.map((doc) => {
          const data = doc.data({ serverTimestamps: 'estimate' });
          return { ...data, createdAt: data.createdAt.toDate() } as StoredRun;
        });
        this.#recomputeCoverage();
        onChange();
      },
      onError,
    );
  }

  /** coverage returns pooled results for every device, or for this device only. */
  coverage(scope: 'all' | 'device'): Map<MeasuredLang, CoverageRow> {
    return aggregate(this.#runs, {
      chromeMajor: this.#chromeMajor,
      cloudModel: this.#cloudModel,
      trustedUids: this.#trustedUids,
      ...(scope === 'device' ? { deviceId: this.#deviceId } : {}),
    });
  }

  #recomputeCoverage(): void {
    this.#coverage = new Map([...this.coverage('all')].map(([lang, row]) => [lang, row.stats]));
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

  /**
   * measure runs each language's labelled items through Nano (ONLY_ON_DEVICE)
   * and then through the cloud model (ONLY_IN_CLOUD), and stores one run
   * document per model. The halves never overlap, so the egress count for
   * the Nano half covers only Nano calls; a Nano run with any egress is
   * discarded. Each language is written as soon as it finishes, so Stop
   * keeps completed languages.
   */
  async measure(options: MeasureOptions<L>): Promise<LanguageOutcome[]> {
    if (!(await isNanoReady()))
      throw new Error('measure: Gemini Nano is not available in this browser');
    const uid = this.#auth.currentUser?.uid;
    if (!uid) throw new Error('measure: not signed in; anonymous sign-in must finish first');
    const chrome = await chromeVersion();
    if (!chrome) throw new Error('measure: Chrome version unknown');
    const runGroupId = crypto.randomUUID();
    const outcomes: LanguageOutcome[] = [];

    for (const lang of options.languages) {
      if (options.signal?.aborted) break;
      const set = options.sets.get(lang);
      if (!set) throw new Error(`measure: no labelled set for ${lang}`);
      const items = pickItems(set.items, this.feature.labels, options.perLabel);
      const progress: MeasureProgress = {
        lang,
        phase: 'nano',
        nanoDone: 0,
        cloudDone: 0,
        total: items.length,
        egressCount: 0,
      };
      const report = () => options.onProgress?.({ ...progress });
      report();

      const egress = new EgressCounter();
      egress.start();
      const nanoAnswers: Answer<L>[] = [];
      for (const item of items) {
        if (options.signal?.aborted) break;
        nanoAnswers.push(await this.#answer(item, () => this.#models.onlyDevice));
        progress.nanoDone += 1;
        report();
      }
      const stabilityItems = items.filter((item) => set.stabilityIds.has(item.id));
      const repeats: Answer<L>[] = [];
      for (const item of stabilityItems) {
        if (options.signal?.aborted) break;
        repeats.push(await this.#answer(item, () => this.#models.onlyDevice));
      }
      progress.egressCount = await egress.stop();
      progress.phase = 'cloud';
      report();
      if (options.signal?.aborted) break;

      const cloudAnswers: Answer<L>[] = [];
      for (const item of items) {
        if (options.signal?.aborted) break;
        cloudAnswers.push(await this.#answerInCloud(item));
        progress.cloudDone += 1;
        report();
        if (cloudAnswers.at(-1)?.errorCode === 'APP_CHECK_FAILED') {
          throw new Error('measure: App Check rejected the cloud call; reload the page');
        }
      }
      if (options.signal?.aborted) break;

      const base = {
        schema: RUN_SCHEMA_VERSION,
        uid,
        deviceId: this.#deviceId,
        runGroupId,
        featureId: this.feature.id,
        promptVersion: this.feature.version,
        setVersion: this.#setVersion,
        lang,
        chromeMajor: chrome.major,
        chromeFull: chrome.full,
        quick: options.quick,
        appVersion: options.appVersion,
        createdAt: serverTimestamp(),
      };
      const nano = summarise(nanoAnswers);
      const cloud = summarise(cloudAnswers);
      const discarded = progress.egressCount > 0;
      const runs = collection(this.#firestore, 'runs');
      // Rules reject a Nano run with egress, so a contaminated half is
      // reported to the caller but never stored.
      if (!discarded) {
        await addDoc(runs, {
          ...base,
          ...nano,
          model: 'nano',
          egressCount: 0,
          stability: stabilityOf(nanoAnswers, repeats),
        });
      }
      await addDoc(runs, {
        ...base,
        ...cloud,
        model: 'cloud',
        cloudModel: this.#cloudModel,
        egressCount: 0,
      });
      outcomes.push({
        lang,
        nano: { correct: nano.correct, n: nano.n, egressCount: progress.egressCount, discarded },
        cloud: { correct: cloud.correct, n: cloud.n },
      });
    }
    return outcomes;
  }

  async #answer(item: MeasureItem<L>, model: () => Models['onlyDevice']): Promise<Answer<L>> {
    const started = performance.now();
    try {
      const result = await this.#deviceSerial.run(() =>
        model().generateContent(this.feature.buildPrompt(item.text)),
      );
      const got = this.feature.parse(result.response.text());
      const answer: Answer<L> = {
        itemId: item.id,
        expected: item.label,
        got,
        latencyMs: performance.now() - started,
      };
      if (got === null) answer.errorCode = 'PARSE_FAILED';
      return answer;
    } catch (error) {
      return {
        itemId: item.id,
        expected: item.label,
        got: null,
        errorCode: mapError(error),
        latencyMs: performance.now() - started,
      };
    }
  }

  // A rate limit or a dropped connection says nothing about the model, so
  // it is retried with exponential backoff and jitter and never scored. If
  // it persists, the language is not stored: a run is either fully scored
  // or absent. Any other failure is the model's and counts as a miss.
  async #answerInCloud(item: MeasureItem<L>): Promise<Answer<L>> {
    let lastCode: ErrorCode = 'UNKNOWN';
    for (let attempt = 0; attempt < CLOUD_ATTEMPTS_MAX; attempt++) {
      await this.#cloudPacer.wait();
      const started = performance.now();
      try {
        const result = await this.#models.onlyCloud.generateContent(
          this.feature.buildPrompt(item.text),
        );
        const got = this.feature.parse(result.response.text());
        const answer: Answer<L> = {
          itemId: item.id,
          expected: item.label,
          got,
          latencyMs: performance.now() - started,
        };
        if (got === null) answer.errorCode = 'PARSE_FAILED';
        return answer;
      } catch (error) {
        lastCode = mapError(error);
        if (!isInfrastructureError(lastCode)) {
          return {
            itemId: item.id,
            expected: item.label,
            got: null,
            errorCode: lastCode,
            latencyMs: performance.now() - started,
          };
        }
        const backoff = Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** attempt);
        await new Promise((resolve) =>
          setTimeout(resolve, backoff / 2 + Math.random() * (backoff / 2)),
        );
      }
    }
    throw new Error(
      `measure: cloud ${lastCode} persisted after ${CLOUD_ATTEMPTS_MAX} attempts on ${item.id}; language not stored`,
    );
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
    if (decision.route === 'device_only') return this.#callPrivately(prompt);
    const model =
      decision.route === 'device' ? this.#models.preferDevice : this.#models.preferCloud;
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

  // Private mode promises nothing leaves the device. The readiness guard
  // prevents the known SDK fallback; the egress counter catches anything
  // else, and a request seen here is reported, never silently ignored.
  async #callPrivately(prompt: string): Promise<Outcome<L>> {
    const egress = new EgressCounter();
    egress.start();
    let outcome: Outcome<L>;
    try {
      outcome = this.#parse(
        await this.#deviceSerial.run(() => this.#models.onlyDevice.generateContent(prompt)),
      );
    } catch (error) {
      outcome = { label: null, inferenceSource: 'none', ok: false, errorCode: mapError(error) };
    }
    if ((await egress.stop()) > 0) {
      return {
        label: null,
        inferenceSource: outcome.inferenceSource,
        ok: false,
        errorCode: 'PRIVATE_MODE_EGRESS',
      };
    }
    return outcome;
  }

  /**
   * compare runs `text` on Nano (when ready) and on the cloud model, with no
   * routing, so a person can see both answers side by side.
   */
  async compare(text: string): Promise<{ nano?: Comparison<L>; cloud: Comparison<L> }> {
    const prompt = this.feature.buildPrompt(text);
    const timed = async (
      run: () => ReturnType<Models['onlyCloud']['generateContent']>,
    ): Promise<Comparison<L>> => {
      const started = performance.now();
      try {
        const outcome = this.#parse(await run());
        return { ...outcome, latencyMs: Math.round(performance.now() - started) };
      } catch (error) {
        return {
          label: null,
          inferenceSource: 'none',
          ok: false,
          errorCode: mapError(error),
          latencyMs: Math.round(performance.now() - started),
        };
      }
    };
    const nano = (await isNanoReady())
      ? await timed(() =>
          this.#deviceSerial.run(() => this.#models.onlyDevice.generateContent(prompt)),
        )
      : undefined;
    await this.#cloudPacer.wait();
    const cloud = await timed(() => this.#models.onlyCloud.generateContent(prompt));
    return nano ? { nano, cloud } : { cloud };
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

// Stored per browser so runs from one machine can be grouped and counted.
function deviceId(): string {
  const existing = globalThis.localStorage?.getItem(DEVICE_ID_KEY);
  if (existing) return existing;
  const created = crypto.randomUUID();
  globalThis.localStorage?.setItem(DEVICE_ID_KEY, created);
  return created;
}
