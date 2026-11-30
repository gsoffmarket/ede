/*
 * Firebase wiring for the web app. App Check initialises before any other
 * Firebase call because AI Logic enforces it and every cloud request needs
 * a token. Config comes from Vite env variables, validated once here so a
 * missing value fails at startup rather than on the first request.
 */
import { initializeApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  ReCaptchaV3Provider,
} from 'firebase/app-check';
import { getAI, GoogleAIBackend } from 'firebase/ai';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getRemoteConfig } from 'firebase/remote-config';

const env = import.meta.env;

function required(name: string): string {
  const value: unknown = env[name];
  if (typeof value !== 'string' || value === '') {
    throw new Error(
      `missing ${name}: copy apps/web/.env.example to apps/web/.env.local and fill it in`,
    );
  }
  return value;
}

const firebaseConfig = {
  apiKey: required('VITE_FIREBASE_API_KEY'),
  authDomain: required('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: required('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: required('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: required('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: required('VITE_FIREBASE_APP_ID'),
};

const appCheckProvider = env.VITE_APPCHECK_PROVIDER === 'enterprise' ? 'enterprise' : 'v3';
const recaptchaSiteKey = required('VITE_RECAPTCHA_SITE_KEY');

/** appVersion is the deployed build, recorded with every measurement. */
export const appVersion = required('VITE_APP_VERSION');

declare global {
  var FIREBASE_APPCHECK_DEBUG_TOKEN: boolean | string | undefined;
}

// localhost is an allowed domain on the reCAPTCHA key, so dev builds use the
// real provider by default. The debug provider is opt-in, for machines where
// reCAPTCHA cannot run, and never exists in production builds.
// import.meta.env is read directly here so Vite removes the branch from
// production builds; CI checks the bundle for the assignment.
if (import.meta.env.DEV && import.meta.env.VITE_APPCHECK_DEBUG === 'true') {
  self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}

export const app = initializeApp(firebaseConfig);

initializeAppCheck(app, {
  provider:
    appCheckProvider === 'enterprise'
      ? new ReCaptchaEnterpriseProvider(recaptchaSiteKey)
      : new ReCaptchaV3Provider(recaptchaSiteKey),
  isTokenAutoRefreshEnabled: true,
});

export const ai = getAI(app, { backend: new GoogleAIBackend() });
export const firestore = getFirestore(app);
export const auth = getAuth(app);
export const remoteConfig = getRemoteConfig(app);

/** signIn starts anonymous sign-in; inference works while it is pending. */
export function signIn(): Promise<unknown> {
  return signInAnonymously(auth);
}
