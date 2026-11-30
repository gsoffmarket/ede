import { initializeApp, type FirebaseOptions } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAI, GoogleAIBackend } from 'firebase/ai';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getRemoteConfig } from 'firebase/remote-config';
import { Ede, loadConfig, sentiment } from '@ede/core';

declare const firebaseConfig: FirebaseOptions;
declare const SITE_KEY: string;
declare const input: HTMLTextAreaElement;
declare const button: HTMLButtonElement;

const app = initializeApp(firebaseConfig);
initializeAppCheck(app, {
  provider: new ReCaptchaEnterpriseProvider(SITE_KEY),
  isTokenAutoRefreshEnabled: true,
});
const auth = getAuth(app);
await signInAnonymously(auth);

const ede = new Ede({
  ai: getAI(app, { backend: new GoogleAIBackend() }),
  firestore: getFirestore(app),
  auth,
  feature: sentiment,
  cloudModel: 'gemini-3.5-flash-lite',
  setVersion: 'v1',
  cloudPerMinute: 12,
});
ede.configure(await loadConfig(getRemoteConfig(app)));
ede.watchRuns(
  () => undefined,
  (error) => console.error(error),
);

button.onclick = async () => {
  await ede.prepareDevice(); // a user gesture: starts the Nano download if needed
  const result = await ede.run(input.value, 'composer');
  console.log(result.label, result.decision.reasonText); // "negative", "Cloud · Nano scored 42% …"
};
