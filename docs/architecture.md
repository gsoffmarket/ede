# Architecture

## Bird's-eye view

Ede decides, for each request a Firebase AI Logic app makes, whether it
should run on Gemini Nano in Chrome or on Gemini in the cloud, based on how
well Nano has measured in the request's language.

It has three moving parts:

1. **Language ID** identifies the language of a request on the device with
   deterministic rules.
2. **Measurement** runs labelled messages in each language through both
   models and stores the scores in Firestore.
3. **Routing** pools those scores per language and applies a bar from
   Remote Config to pick `PREFER_ON_DEVICE` or `PREFER_IN_CLOUD`.

There is no server. Every browser computes the same route from the same
stored runs and the same Remote Config values.

```
request ──▶ identifyRules() ──▶ decide() ──▶ Firebase AI Logic ──▶ label
                                  ▲   ▲            │
              coverage (Firestore runs)   Remote Config bar
                                  ▲                ▼
            measure() ──── Nano half (egress = 0) + cloud half ──▶ runs/
```

## Codemap

- `packages/ede/src/decide.ts`: the routing policy. A pure function from
  language, measurements, thresholds and device state to a route and a
  reason. The user-facing reason line is generated from the same object.
- `packages/ede/src/langid/`: rules-based language ID and its lexicons,
  built from dataset train splits by `scripts/data/sets.ts`.
- `packages/ede/src/stats.ts`, `coverage.ts`, `measure.ts`: Wilson
  intervals, pooling runs per language and Chrome version, and turning raw
  answers into run documents.
- `packages/ede/src/ede.ts`: the I/O shell. Builds the four models, calls
  them, records route events, runs measurements and listens to runs.
- `packages/ede/src/egress.ts`: counts requests to the AI Logic endpoint
  during on-device work.
- `packages/ede/src/config.ts`: Remote Config parameters, parsed and
  range-checked.
- `apps/web`: the demo app (Inbox, Coverage, Install, Data, Device).
- `scripts/data`: sampling the labelled sets, building lexicons, scoring
  language ID, checking set hashes.
- `firestore.rules`: the only write path; allowlists every field.

## Invariants

- No document ever holds message text. The rules allowlist fields, and the
  route events and runs are built from codes, counts and IDs only.
- Nothing reaches `ONLY_ON_DEVICE` unless `LanguageModel` is present and
  `available`; without it the SDK silently uses the cloud
  (firebase-js-sdk#10635).
- A stored Nano run had zero requests to the AI Logic endpoint while it
  ran. The rules reject any other.
- Both models get the same prompt and the same enum schema. Any change to
  either bumps `promptVersion`, which starts a fresh coverage set.
- Accuracy is computed in code against human labels. No model grades
  another.
- The pure core (`decide`, `stats`, `langid`, `measure`, `coverage`,
  `pace`, `errors`) imports nothing from Firebase or the DOM.
- Cloud calls from one page never exceed the free-tier rate: they are
  spaced at 12 per minute.

## Key decisions

- **No server code.** Cloud Functions need the Blaze plan, and a server
  would only re-derive what every client can compute from the runs.
  Rejected: a function that writes a routing table to Remote Config.
- **Rules-based language ID.** Fast, offline and deterministic, and the
  published accuracy is honest because lexicons never see test rows.
  Rejected: Chrome's Language Detector API (all AI inference must go
  through Firebase AI Logic) and fastText or CLD3 (megabytes, and weak on
  Pidgin and the tone-marked Nigerian languages).
- **Wilson interval on the floor, point gap to the cloud.** Wilson behaves
  at n = 15 to 60. Rejected for today: a paired non-inferiority test,
  which is the better statistic because both models answer the same items
  but needs per-item pairing in the run schema.
- **Declare English to Chrome.** Declaring the real input language makes
  Chrome report Nano unavailable for every untested language, which would
  hide exactly what Ede measures. The instruction and label are English.
- **Trusted measurers.** Any visitor can write a run, so when
  `ede_trusted_uids` is set, only those runs move routes.

## Defaults applied

- Database: Firestore, because the hackathon requires Firebase and the app
  has no server.
- IDs: Firestore auto IDs for documents, random UUIDs for devices and
  measurement groups. Nothing sequential is exposed.
- Time: Firestore server timestamps; UTC with `Z` in the UI.
- Logging: none server-side; route events are the structured record.
- Input: messages are capped at 2,000 characters in the composer.
- Limits: 500 runs read for coverage, 500 queued events, 15 misses per run,
  5 cloud retries with exponential backoff and jitter.
- Accessibility: WCAG 2.2 AA; routes carry text and icons, never colour
  alone.

## Not planned

- Multi-turn features, streaming, or images.
- A hosted routing service or SDK fork.
- Mobile Chrome, where the Prompt API is not available.
