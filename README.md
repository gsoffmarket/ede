<img src="apps/web/public/logo-mark.svg" alt="Ede logo: a yellow speech-bubble sticker whose tail forks in two" width="96">

# Ede: language-aware routing for Firebase AI Logic hybrid inference

**Ede measures Gemini Nano against Gemini in the cloud in each of your users' languages, then routes every Firebase AI Logic request on-device or to the cloud based on the score.**

[![CI](https://github.com/gsoffmarket/ede/actions/workflows/ci.yml/badge.svg)](https://github.com/gsoffmarket/ede/actions/workflows/ci.yml)
[![CodeQL](https://github.com/gsoffmarket/ede/actions/workflows/codeql.yml/badge.svg)](https://github.com/gsoffmarket/ede/actions/workflows/codeql.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6.svg)
![Firebase JS SDK](https://img.shields.io/badge/firebase-13.4.0-ffca28.svg)

Gemini Nano in Chrome is tested in five languages. Firebase AI Logic's `PREFER_ON_DEVICE` mode runs it whenever it is available, whatever language the user writes in. Ede replaces that guess with numbers. It ships messages labelled by native speakers for 10 languages, including Nigerian Pidgin, Yorùbá, Hausa and Igbo, scores Nano and the cloud model on them, stores the results in Firestore, and sends each request to the model that handles its language. Thresholds live in Remote Config, and every route is recorded with its reason.

**Live app:** https://ede-hybrid.web.app · **Demo video (2:26):** https://youtu.be/r2OHU6zgjiY · **Source:** https://github.com/gsoffmarket/ede

## What it is

- **`@ede/core`**: a TypeScript library that wraps Firebase AI Logic models with language ID, measurement and routing.
- **A web app** that shows it working on 40 real multilingual messages: Inbox, Coverage, Install, Data and Device pages.
- **Labelled sets** for 10 languages, sampled with fixed seeds from AfriSenti and Cardiff NLP's multilingual tweet dataset.
- **Firebase setup files**: Firestore rules and indexes, a Remote Config template and Hosting headers.

## The problem it solves

1. Gemini Nano in Chrome is tested in English, Spanish, Japanese, German and French. Users write in many more.
2. `PREFER_ON_DEVICE` picks the model by availability, never by language, so a Yorùbá or Hausa request gets whatever Nano produces.
3. A hard-coded five-language list is a guess: an untested language may work for a simple task, and a tested one may fail a specific one.
4. The Firebase console shows no data for on-device inference, so nobody sees what the on-device half is doing.

Ede is for web developers who ship a Firebase AI Logic hybrid feature to people who write in more than Chrome's five tested languages: a support inbox in Lagos that receives English, Pidgin, Yorùbá, Hausa and Igbo, an edtech app with English and Hindi users, a product for Portuguese-speaking markets. Their users never see Ede; they get an answer that is right more often, and their messages stay on the device wherever Nano handles their language well.

Ede measures each language for your feature and prompt, routes on the result, and records every route.

## How it works

```mermaid
flowchart LR
  R[Request text] --> L[Language ID<br/>rules, on device]
  L --> D["decide()"]
  C[(Firestore runs<br/>per language)] --> D
  RC[Remote Config<br/>bar] --> D
  D -->|on-device| N[Gemini Nano<br/>PREFER_ON_DEVICE]
  D -->|cloud| G[Gemini 3.5 Flash-Lite<br/>PREFER_IN_CLOUD]
  N --> E[(Route event<br/>no text)]
  G --> E
  M[Measure] -->|ONLY_ON_DEVICE, egress = 0| C
  M -->|ONLY_IN_CLOUD| C
```

1. **Identify** the request's language on the device with deterministic rules: characters unique to a language, plus lexicons built from dataset train splits.
2. **Look up** how Gemini Nano and the cloud model scored on that language, pooled across measuring devices for the running Chrome version.
3. **Decide**: on-device when Nano's lower 95% Wilson bound clears the floor and it trails the cloud by no more than the allowed gap; cloud otherwise. Every decision carries a one-line reason.
4. **Call** Firebase AI Logic with the same prompt and enum schema on both sides, and record the route, reason and actual inference source without the text.
5. **Measure** on demand: labelled items run through `ONLY_ON_DEVICE`, then through `ONLY_IN_CLOUD`. A network observer proves the on-device half sent nothing to the AI Logic endpoint.

## Key features

| Area               | Capability                                                                                               |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| Routing            | Per-request, per-language choice of `PREFER_ON_DEVICE` or `PREFER_IN_CLOUD`, with a plain-English reason |
| Measurement        | Nano versus cloud accuracy on native-speaker labels, with Wilson 95% intervals and answer stability      |
| Proof of on-device | Requests to the AI Logic endpoint are counted during the Nano half; a run with any is not stored         |
| Fleet view         | Results pooled across devices, per Chrome version, from trusted measurers only when an allowlist is set  |
| Live thresholds    | The bar lives in Remote Config and moves routes without a redeploy                                       |
| Privacy            | No message text stored anywhere; Private mode runs device-only and checks for egress on every call       |
| End-user control   | Typed messages show their route before sending, with "Keep on this device"                               |
| Free-tier safe     | Cloud calls paced under the Gemini free tier's 15 requests per minute                                    |
| Accessibility      | WCAG 2.2 AA; routes shown by text and icon; axe checks in CI                                             |

## Measured results

Measured on 30 November 2026 on one laptop: Chrome 158.0.8127.37 on macOS, Gemini Nano against `gemini-3.5-flash-lite`, both through Firebase AI Logic. Each language used 60 messages labelled by native speakers (20 per label), the same prompt (`sentiment-v1`) and the same enum schema on both models. Accuracy is scored in code against the labels.

| Language        | Chrome tests it | Nano (95% CI)        | Cloud       | Gap     | Route         | Nano stable on repeat |
| --------------- | --------------- | -------------------- | ----------- | ------- | ------------- | --------------------- |
| English         | Yes             | 41/60 = 68% (56–79%) | 44/60 = 73% | +5 pts  | **On-device** | 18/20                 |
| French          | Yes             | 39/60 = 65% (52–76%) | 35/60 = 58% | -7 pts  | **On-device** | 19/20                 |
| German          | Yes             | 37/60 = 62% (49–73%) | 40/60 = 67% | +5 pts  | **On-device** | 19/20                 |
| Spanish         | Yes             | 42/60 = 70% (57–80%) | 44/60 = 73% | +3 pts  | **On-device** | 20/20                 |
| Nigerian Pidgin | No              | 32/60 = 53% (41–65%) | 40/60 = 67% | +13 pts | **Cloud**     | 18/20                 |
| Yorùbá          | No              | 35/60 = 58% (46–70%) | 42/60 = 70% | +12 pts | **Cloud**     | 18/20                 |

Routes use the default bar: Nano's lower 95% Wilson bound at least 45%, no more than 10 points behind the cloud, on at least 30 answers each.

What the numbers show:

- **Chrome's tested languages hold up on-device.** Across English, French, German and Spanish, Nano answered 159 of 240 correctly (66%) against the cloud's 163 (68%). In French, Nano beat the cloud.
- **Nigerian Pidgin and Yorùbá do not.** Nano answered 67 of 120 (56%) against the cloud's 82 (68%), a gap of 12 to 13 points, so both route to the cloud. `PREFER_ON_DEVICE` would have run them on Nano.
- **The on-device half never touched the network.** In all seven on-device halves of the full run (560 Gemini Nano calls, including stability repeats), Ede counted 0 requests to the AI Logic endpoint with Resource Timing. Firestore rules refuse to store a Nano run that reports any.
- **Nano is consistent.** Asked the same message twice, it gave the same answer on 112 of 120 repeats.
- **Nano is fast on this laptop.** Median 463 to 468 ms per call; the cloud model's median was 891 to 992 ms per call.

Still to measure: Igbo, Hindi and Portuguese, which were stopped by the Gemini free tier's limit of 500 requests a day, and Hausa's cloud half, whose first run scored 12 rate-limited requests as misses and is excluded (Nano alone scored 29/60 = 48%). Measurement now retries rate limits instead of scoring them.

The Coverage page pools every stored run, including two earlier 15-message quick runs, so its figures for English, Nigerian Pidgin and Yorùbá differ by a point or two from this table, which uses the full 60-message run only.

**Language identification** on 1,000 held-out messages (100 per language, used for neither lexicons nor measurement): 85.1% macro accuracy, from 62% (Hindi, which the dataset writes in Latin script) to 100% (French). Unclear text routes to the cloud by default. Reproduce with `pnpm eval:langid`.

## How it is built

- **Code decides, AI answers.** Language ID, routing and scoring are deterministic code; models only answer the task.
- **Same prompt, same schema.** Both models get prompt `sentiment-v1` and the same enum, so their scores compare.
- **Human labels, not model judges.** Accuracy is computed in code against native-speaker labels.
- **Nothing stores text.** Firestore rules allowlist every field and reject anything else.
- **Pure core, thin shell.** Routing, statistics, language ID and pooling are pure functions with 96.8% line coverage (87 unit tests); the I/O shell is exercised end to end.

**Stack:** TypeScript 5.9 in strict mode; React 19 and Vite for the app; Firebase AI Logic (Gemini Nano through Chrome's Prompt API, and `gemini-3.5-flash-lite` through the Gemini Developer API), Firestore, Anonymous Auth, Remote Config, App Check with reCAPTCHA Enterprise, and Firebase Hosting; Vitest, Playwright with axe, and the Firestore emulator for tests. One deployable static app, no server code. The decisions behind this, and the alternatives rejected, are in [docs/architecture.md](docs/architecture.md).

**Where Firebase AI Logic runs:**

- [`packages/ede/src/models.ts`](packages/ede/src/models.ts) builds the models with `getGenerativeModel()`, one per `InferenceMode`: `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD`, `ONLY_ON_DEVICE` and `ONLY_IN_CLOUD`.
- [`packages/ede/src/ede.ts`](packages/ede/src/ede.ts) calls `generateContent()` in `run()`, `measure()` and `compare()`, records `response.inferenceSource`, and calls `initializeDeviceModel()` in `prepareDevice()`.
- [`apps/web/src/firebase.ts`](apps/web/src/firebase.ts) initialises App Check before `getAI()` with the Gemini Developer API backend.

| Milestone                                                                       | State   |
| ------------------------------------------------------------------------------- | ------- |
| Language ID for 10 languages, routing, measurement, coverage pooling            | Built   |
| Web app: Inbox, Coverage, Install, Data, Device, Private mode                   | Built   |
| Firestore rules with emulator tests, CI, CodeQL, end-to-end accessibility tests | Built   |
| Measure Igbo, Hindi and Portuguese, and re-measure Hausa                        | Next    |
| Paired non-inferiority test (both models answer the same items)                 | Next    |
| A second labelled feature (intent detection)                                    | Planned |
| Android with Gemini Nano through Firebase AI Logic                              | Planned |

## Quick start

Prerequisites: Node.js 24, pnpm 10 (`corepack enable`), the Firebase CLI, Java 11 or later for the emulator, and desktop Chrome 148 or later with Gemini Nano for on-device runs.

```bash
git clone https://github.com/gsoffmarket/ede.git
cd ede
pnpm install
cp apps/web/.env.example apps/web/.env.local
```

Fill `apps/web/.env.local` with your Firebase web app's config and your reCAPTCHA site key. In the Firebase console, enable AI Logic with the Gemini Developer API, Anonymous Auth and Firestore, and register the web app in App Check with reCAPTCHA. Then:

```bash
firebase use --add <your-project-id>
firebase deploy --only firestore:rules,firestore:indexes,remoteconfig,auth
pnpm --filter @ede/web dev
```

Open http://localhost:5173 in Chrome.

## Reproduce the results

From a clean clone, after `pnpm install`:

1. Unit tests and coverage of the pure core. Expect `87 passed` and a coverage table.

   ```bash
   pnpm test
   ```

2. Firestore rules on the emulator (needs the Firebase CLI and Java). Expect `23 passed`.

   ```bash
   pnpm test:rules
   ```

3. Check the committed labelled sets against their hashes. Expect `ok: 10 sets match the manifest`.

   ```bash
   pnpm data:check
   ```

4. Rebuild the sets and lexicons from the published datasets. Writes `apps/web/public/sets/v1/` and `packages/ede/src/langid/lexicons.v1.json`, byte-identical except the manifest's timestamp.

   ```bash
   pnpm data:sets
   ```

5. Score language ID on the held-out rows. Prints a per-language table ending in `macro 85.1%` and writes `apps/web/src/generated/langid-report.json`.

   ```bash
   pnpm eval:langid
   ```

6. End-to-end and accessibility tests against a production build with placeholder config. Expect `20 passed`.

   ```bash
   pnpm --filter @ede/e2e exec playwright install chromium
   set -a; . e2e/ci.env; set +a; pnpm build
   pnpm test:e2e
   ```

7. Measure Gemini Nano on your machine: open `/coverage` in desktop Chrome with Gemini Nano and press **Measure 10 languages**. One run document per model per language lands in your Firestore `runs` collection, and the Coverage table and routes update as they do. On the Gemini free tier, cloud calls are paced at 12 per minute and a project gets 500 requests a day per model, so the run's 600 cloud answers take about 50 minutes and need two days of free quota, or a paid tier.

## Run it anywhere

| Environment      | How                                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------- |
| Laptop           | `pnpm --filter @ede/web dev`, then Chrome at http://localhost:5173                                      |
| Firebase Hosting | `pnpm build` then `firebase deploy --only hosting`                                                      |
| Any static host  | Serve `apps/web/dist` with an SPA fallback to `index.html`; add the host to the reCAPTCHA key's domains |

## API reference

| Export                                                                                     | What it does                                                                                |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `new Ede(options)`                                                                         | Wraps one feature: builds the four inference modes, paces cloud calls, records route events |
| `ede.prepareDevice(onProgress?)`                                                           | Starts the Gemini Nano download from a user gesture; resolves when the model is ready       |
| `ede.run(text, origin, privacy?)`                                                          | Identifies, routes and runs one request; returns the label, decision and inference source   |
| `ede.route(text, privacy?)`                                                                | Returns the decision and reason without running anything                                    |
| `ede.measure(options)`                                                                     | Measures Nano and the cloud on labelled items and stores one run per model per language     |
| `ede.watchRuns(onChange, onError)`                                                         | Follows stored runs so routing updates as measurements land                                 |
| `ede.configure(await loadConfig(remoteConfig))`                                            | Applies the Remote Config bar and trusted measurers                                         |
| `ede.compare(text)`                                                                        | Runs one message on both models with no routing                                             |
| `decide(input)`, `identifyRules(text, lexicons)`, `wilson(c, n)`, `aggregate(runs, scope)` | The pure core, usable on its own                                                            |

## Project structure

```
ede/
├── packages/ede/          @ede/core: language ID, decide(), measurement, coverage, Firebase shell
├── apps/web/              React app: Inbox, Coverage, Install, Data, Device
│   └── public/sets/v1/    labelled messages per language, with a hashed manifest
├── examples/minimal/      the integration shown on the Install page, type-checked
├── scripts/data/          sampling, lexicon building, language-ID evaluation, hash checks
├── scripts/brand/         renders the touch icon and share images from the SVG mark
├── tests/rules/           Firestore rules tests on the emulator
├── e2e/                   Playwright and axe tests
├── docs/                  architecture and measurement notes
├── firestore.rules        the only write path
└── remoteconfig.template.json
```

## Documentation

- [docs/architecture.md](docs/architecture.md): codemap, invariants, key decisions and defaults.
- [docs/measuring.md](docs/measuring.md): how a measurement runs, and every platform fact it depends on, as observed.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [SECURITY.md](SECURITY.md) and [CHANGELOG.md](CHANGELOG.md).

## Scope

On-device inference runs in desktop Chrome. Web pages cannot read the Nano model version, so results are keyed by Chrome version. One feature, sentiment, is measured, on the devices that measured it.

## License

Apache-2.0. Dataset attributions are in [NOTICE](NOTICE): AfriSenti (CC BY 4.0) and Cardiff NLP Tweet Sentiment Multilingual (CC BY 3.0).
