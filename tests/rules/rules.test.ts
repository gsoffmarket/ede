import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-ede',
    firestore: { rules: readFileSync(join(import.meta.dirname, '../../firestore.rules'), 'utf8') },
  });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const UID = 'alice';
const DEVICE = '0b5f8d2e-5a7c-4c1e-9f0d-3c2b1a0e9d8c';

function run(overrides: Record<string, unknown> = {}) {
  return {
    schema: 1,
    uid: UID,
    deviceId: DEVICE,
    runGroupId: '7a1c2d3e-4f50-4617-8293-a4b5c6d7e8f9',
    featureId: 'sentiment',
    promptVersion: 'sentiment-v1',
    setVersion: 'v1',
    lang: 'yo',
    model: 'nano',
    chromeMajor: 158,
    chromeFull: '158.0.8127.37',
    n: 60,
    correct: 41,
    errors: { PARSE_FAILED: 1 },
    confusion: { positive: { positive: 15, negative: 3, neutral: 2 } },
    latencyMsP50: 370,
    latencyMsP90: 520,
    egressCount: 0,
    stability: { n: 20, agree: 18 },
    misses: [{ itemId: 'yo-12', expected: 'positive', got: 'neutral' }],
    quick: false,
    appVersion: '1.0.0',
    createdAt: serverTimestamp(),
    ...overrides,
  };
}

function event(overrides: Record<string, unknown> = {}) {
  return {
    schema: 1,
    uid: UID,
    deviceId: DEVICE,
    featureId: 'sentiment',
    promptVersion: 'sentiment-v1',
    lang: 'yo',
    langConfidence: 0.94,
    langSource: 'rules',
    route: 'cloud',
    reason: 'MEASURED_BELOW_BAR',
    inferenceSource: 'in_cloud',
    sourceMismatch: false,
    ok: true,
    errorCode: 'none',
    latencyMs: 812,
    chromeMajor: 158,
    origin: 'inbox',
    createdAt: serverTimestamp(),
    ...overrides,
  };
}

const alice = () => env.authenticatedContext(UID).firestore();

describe('runs', () => {
  it('accepts a valid Nano run from its owner', async () => {
    await assertSucceeds(addDoc(collection(alice(), 'runs'), run()));
  });

  it('accepts a valid cloud run with its model name and no stability', async () => {
    const cloud: Record<string, unknown> = run({
      model: 'cloud',
      cloudModel: 'gemini-3.5-flash-lite',
    });
    delete cloud.stability;
    await assertSucceeds(addDoc(collection(alice(), 'runs'), cloud));
  });

  it.each<[string, Record<string, unknown>]>([
    ['an extra text field', { text: 'Ẹ ṣé gan-an' }],
    ['another user as owner', { uid: 'mallory' }],
    ['more correct answers than n', { correct: 61 }],
    ['an unknown language', { lang: 'sw' }],
    ['a Nano run with egress', { egressCount: 1 }],
    ['a Nano run with a cloud model', { cloudModel: 'gemini-3.5-flash-lite' }],
    ['a client-chosen timestamp', { createdAt: new Date('2020-01-01') }],
    ['an unknown error code', { errors: { OOPS: 1 } }],
    ['another prompt version', { promptVersion: 'sentiment-v2' }],
    ['n above the cap', { n: 201, correct: 10 }],
    ['stability agreement above its n', { stability: { n: 20, agree: 21 } }],
  ])('rejects %s', async (_name, overrides) => {
    await assertFails(addDoc(collection(alice(), 'runs'), run(overrides)));
  });

  it('rejects writes from signed-out visitors', async () => {
    const anonymous = env.unauthenticatedContext().firestore();
    await assertFails(addDoc(collection(anonymous, 'runs'), run()));
  });

  it('lets signed-in visitors read runs but never update or delete them', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'runs/r1'), run({ createdAt: new Date() }));
    });
    await assertSucceeds(getDoc(doc(alice(), 'runs/r1')));
    await assertFails(updateDoc(doc(alice(), 'runs/r1'), { correct: 60 }));
    await assertFails(deleteDoc(doc(alice(), 'runs/r1')));
  });
});

describe('events', () => {
  it('accepts a valid route event', async () => {
    await assertSucceeds(addDoc(collection(alice(), 'events'), event()));
  });

  it.each<[string, Record<string, unknown>]>([
    ['a message text field', { text: 'Abeg no vex' }],
    ['another user as owner', { uid: 'mallory' }],
    ['an unknown route', { route: 'satellite' }],
    ['an unknown reason', { reason: 'BECAUSE' }],
    ['an out-of-range confidence', { langConfidence: 1.5 }],
  ])('rejects %s', async (_name, overrides) => {
    await assertFails(addDoc(collection(alice(), 'events'), event(overrides)));
  });

  it('is write-only: nobody can read events back', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'events/e1'), event({ createdAt: new Date() }));
    });
    await assertFails(getDoc(doc(alice(), 'events/e1')));
  });
});

it('denies every other collection', async () => {
  await assertFails(setDoc(doc(alice(), 'notes/n1'), { any: 'thing' }));
});
