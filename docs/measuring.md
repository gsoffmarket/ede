# Measuring

How Ede measures Gemini Nano against the cloud model, and the platform
facts the measurement depends on. Every fact here was checked on the build
machine; the date and the observed value are recorded next to it.

## Platform checks

Checked 2026-11-30 on macOS, desktop Chrome 158.0.8127.37.

| Check                                   | Observed                                                                                                                     | Consequence                                                                                                                                                                            |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prompt API on the web without flags     | `'LanguageModel' in self` is `true` on an https origin with default flags                                                    | No flag instructions needed for Chrome 148+                                                                                                                                            |
| `LanguageModel.availability()` values   | `available` with no options and with `en` declared for input and output                                                      | Device state reads these strings directly                                                                                                                                              |
| Availability with `expectedInputs` `yo` | `unavailable`                                                                                                                | Declaring the real input language would disable Nano for every untested language, so Ede declares `en` (the instruction and label language) and measures what Nano does with the input |
| Non-English input with `en` declared    | Yorùbá, Hausa and Nigerian Pidgin prompts ran without `NotSupportedError` (5 hand-written smoke items, not measurement data) | Refusals are still mapped to `NANO_LANGUAGE_REFUSED` if they occur                                                                                                                     |
| Enum `responseConstraint` output        | JSON-quoted label, for example `"positive"`                                                                                  | The parser strips quotes and punctuation before matching                                                                                                                               |
| On-device latency                       | about 370 ms per call after the first (about 2 s cold)                                                                       | 800 Nano calls in a full run take about 5 minutes; the cloud half at 30 requests per minute dominates                                                                                  |
| Chrome full version                     | `navigator.userAgentData.getHighEntropyValues(['fullVersionList'])` returns `158.0.8127.37`                                  | No user-agent string parsing needed in Chrome                                                                                                                                          |
| Node.js                                 | 24.22.3                                                                                                                      | `.nvmrc` and `engines` pin 24                                                                                                                                                          |
| `firebase` (JS SDK)                     | 13.4.0 is the latest release                                                                                                 | Pinned exactly                                                                                                                                                                         |

## Firebase checks

Checked 2026-11-30 against project `ede-hybrid` (Spark plan) with
`firebase` 13.4.0.

| Check                                    | Observed                                                                                                                                                                       | Consequence                                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `inferenceSource` in ONLY modes          | Always set: the SDK returns `on_device` or `in_cloud` for every mode                                                                                                           | Ede records it on every call; the egress count stays the authority for the Nano half                  |
| `ONLY_ON_DEVICE` without `LanguageModel` | The SDK builds no on-device adapter and sends the request to the cloud (firebase-js-sdk#10635)                                                                                 | `isNanoReady()` runs before every device-only call                                                    |
| `PREFER_IN_CLOUD` on failure             | Falls back to the device on `fetch-error`, `error` and `api-not-enabled`, which includes HTTP 429                                                                              | Cloud calls are paced so the fallback is rare, and rows say when it happened                          |
| Free-tier rate limit                     | 15 generate requests per minute per project for `gemini-3.5-flash-lite` (429 `QuotaFailure`, `GenerateRequestsPerMinutePerProjectPerModel-FreeTier`)                           | Cloud calls are spaced at 12 per minute; a full measurement's 600 cloud answers take about 50 minutes |
| `gemini-2.5-flash-lite`                  | 404: no longer available to new users                                                                                                                                          | `gemini-3.5-flash-lite` is the cloud model                                                            |
| AI Logic endpoint host                   | `firebasevertexai.googleapis.com`                                                                                                                                              | The egress counter watches this host                                                                  |
| reCAPTCHA without billing                | Keys are created in the Google Cloud project at no cost (10,000 assessments a month) and register in App Check as Fraud Defense (reCAPTCHA Enterprise) with the site key alone | `ReCaptchaEnterpriseProvider`; no secret key is handled anywhere                                      |
| Remote Config on Spark                   | `firebase deploy --only remoteconfig` works                                                                                                                                    | The template is deployed from the repo                                                                |
| AI monitoring                            | Left off at setup: it can store request and response data in Cloud Logging                                                                                                     | No message text is stored server-side                                                                 |

## How a measurement runs

For each language, Ede runs the labelled items through Gemini Nano
(`ONLY_ON_DEVICE`), re-runs 20 of them for stability, then runs the same
items through the cloud model (`ONLY_IN_CLOUD`). The halves never overlap,
so a Resource Timing observer on the AI Logic host counts only requests
made during the Nano half; a Nano run with any count is not stored. Each
language is written to Firestore as soon as it finishes.

Measured on this machine: about 0.4 s to 1.5 s per Nano call, about 1 s
per cloud call, paced to 5 s apart.
