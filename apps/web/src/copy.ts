/*
 * Every user-facing string, kept out of components so wording changes in
 * one place. English only; message samples are data, not copy.
 */
export const copy = {
  nav: {
    inbox: 'Inbox',
    coverage: 'Coverage',
    install: 'Add to your app',
    docs: 'Docs',
    data: 'Data',
    device: 'Device',
    label: 'Main',
    descriptor: 'Language-aware routing',
    menu: 'Menu',
    close: 'Close',
  },
  chip: {
    checking: 'Checking Gemini Nano…',
    available: 'Gemini Nano: ready',
    downloadable: 'Gemini Nano: not downloaded',
    downloading: 'Gemini Nano: downloading',
    unavailable: 'Gemini Nano: not on this device',
    noApi: 'Gemini Nano: not in this browser',
    private: 'Private mode: device only',
  },
  chipShort: {
    checking: 'Checking…',
    available: 'Nano ready',
    downloadable: 'Not downloaded',
    downloading: 'Downloading',
    unavailable: 'Cloud only',
    noApi: 'Cloud only',
    private: 'Private',
  },
  chipDetail: {
    checking: 'Asking Chrome whether the on-device model is ready.',
    available: 'On-device requests run in this Chrome.',
    downloadable: 'Press "Get Gemini Nano on this device" to download it once.',
    downloading:
      'Chrome downloads the model once. You can keep using Ede; requests go to the cloud until it finishes.',
    unavailable: 'Every request goes to Gemini in the cloud. See Device for why.',
    noApi: 'This browser has no on-device model. Every request goes to Gemini in the cloud.',
    private: "Nothing leaves this device. Messages Nano can't run are not sent.",
  },
  inbox: {
    heroTitleLead: 'Gemini Nano is tested in 5 languages.',
    heroTitleTurn: 'Your users write in more.',
    heroSubline:
      "Ede scores Nano against Gemini in the cloud on labelled messages in each language, then routes every request from your Firebase AI Logic app: on-device where Nano holds up, cloud where it doesn't.",
    sortAll: 'Sort all messages',
    measure: 'Measure Nano on this device',
    addToApp: 'Add Ede to your app',
    viewSource: 'View source',
    showAll: (count: number) => `Show all ${count} messages`,
    sectionTitle: 'Incoming messages',
    sectionSubtitle: (count: number, languages: number) =>
      `${count} public tweets in ${languages} languages, labelled by native speakers. Ede sorts each by sentiment and picks where it runs.`,
    allLanguages: 'All languages',
    onDevice: 'On-device',
    cloud: 'Cloud',
    notRun: 'Not run',
    emptyUnsorted:
      'Nothing sorted yet. Press "Sort all messages" to run each message on the model Ede picks for its language.',
    emptyFilter: 'No messages match these filters.',
    clearFilters: 'Clear filters',
    sorting: (done: number, total: number, language: string, route: string) =>
      `Sorting ${done} of ${total} · ${language} → ${route}`,
    sorted: (total: number, device: number, cloud: number, errors: number) =>
      `Sorted ${total} messages · ${device} on this device · ${cloud} in the cloud · ${errors} ${errors === 1 ? 'error' : 'errors'}`,
    loadFailed: "The message sets didn't load. Reload the page.",
    whyRoute: 'Why this route?',
    runBoth: 'Run on both models',
    composerLabel: 'Try your own message',
    composerPlaceholder: 'Type a message in any language…',
    // The reason already opens with the route ("Cloud · …"), so it is not repeated.
    preSend: (language: string, reason: string) => `This will run: ${language} · ${reason}`,
    send: 'Send',
    keepOnDevice: 'Keep on this device',
    privateLabel: 'Private mode',
    privateHelp: 'Run everything on this device. Messages are never sent to the cloud.',

    runningDevice: 'Running on Gemini Nano…',
    runningCloud: 'Running on Gemini in the cloud…',
    tryAgain: 'Try again',
    languageTag: (name: string, confidence: number) => `${name} · ${confidence.toFixed(2)}`,
    unclearLanguage: 'Unclear language',
    ranInCloud: "Ran in the cloud: Nano wasn't available for this request",
    ranOnDevice: 'Ran on this device: the cloud call failed, so Firebase fell back to Gemini Nano',
  },
  coverage: {
    title: 'Where Gemini Nano holds up',
    subline:
      'Accuracy on native-speaker labels for the feature "Sort by sentiment", prompt v1. Routing follows this table.',
    scopeAll: 'All devices',
    scopeDevice: 'This device',
    scopeLabel: 'Results from',
    columns: {
      language: 'Language',
      tested: 'Chrome tests it',
      nano: 'Nano accuracy (95% CI)',
      cloud: 'Cloud accuracy',
      gap: 'Gap',
      answers: 'Answers',
      lastMeasured: 'Last measured',
      route: 'Route',
    },
    yes: 'Yes',
    no: 'No',
    notMeasured: 'Not measured',
    otherVersion: (major: number) => `Chrome ${major}`,
    routeNotMeasured: (tested: boolean) =>
      tested
        ? 'Not measured → On-device (Chrome tests it)'
        : "Not measured → Cloud (Chrome doesn't test it)",
    bar: (lower: number, gap: number, n: number, defaults: boolean) =>
      `Your bar: Nano's lower 95% bound ≥ ${Math.round(lower * 100)}%, and at most ${Math.round(gap * 100)} points behind the cloud, on at least ${n} answers. Change it in Remote Config without redeploying.${defaults ? ' (defaults)' : ''}`,
    measureFull: (minutes: number) => `Measure 10 languages (about ${minutes} min)`,
    measureQuick: (minutes: number) => `Quick measure (3 languages, about ${minutes} min)`,
    stop: 'Stop',
    loading: 'Loading measured results…',
    empty:
      'No measurements yet for "Sort by sentiment" v1. Run one on a Chrome with Gemini Nano and this table fills in.',
    noNano:
      'Measuring needs Gemini Nano in this Chrome. You can still see results from all devices below.',
    measuring: (
      language: string,
      nanoDone: number,
      cloudDone: number,
      total: number,
      perMinute: number,
    ) =>
      `Measuring ${language} · Nano ${nanoDone}/${total} · Cloud ${cloudDone}/${total} · cloud calls paced at ${perMinute} per minute`,
    egress: (count: number) =>
      `Requests to the AI Logic endpoint during the on-device half: ${count}`,
    success: (languages: number, answers: number, changes: string) =>
      `Measured ${languages} languages · ${answers.toLocaleString('en')} answers · 0 cloud requests during the on-device half. ${changes}`,
    noRouteChanges: 'No routes changed.',
    routeChanges: (toCloud: string[], toDevice: string[]) =>
      [
        toCloud.length ? `${toCloud.join(' and ')} → Cloud` : '',
        toDevice.length ? `${toDevice.join(' and ')} → On-device` : '',
      ]
        .filter(Boolean)
        .join('; ') + '.',
    discarded: (language: string, count: number) =>
      `${language}: ${count} requests reached the AI Logic endpoint during the on-device half, so Nano's results for it were discarded.`,
    stopped: 'Stopped. Languages that finished are saved.',
    failed: (message: string) => `Measurement stopped: ${message}`,
    loadError: (message: string) => `Can't load results: ${message}`,
    otherTab: 'A measurement is already running in another tab.',
    summaryDevice: (count: number) =>
      `${count} ${count === 1 ? 'language' : 'languages'} on-device`,
    summaryCloud: (count: number) =>
      `${count} ${count === 1 ? 'language' : 'languages'} to the cloud`,
    summaryUnmeasured: (count: number) => `${count} not measured yet`,
    summaryAnswers: (count: number) => `${count.toLocaleString('en')} labelled answers`,
    summaryEgress: 'Every stored on-device run: 0 cloud requests',
    defaultRoute: 'default',
  },
  why: {
    title: 'Why this route?',
    close: 'Close',
    language: 'Language',
    languageValue: (name: string, confidence: number, source: string) =>
      `${name} · confidence ${confidence.toFixed(2)} · identified by ${source === 'nano' ? 'Gemini Nano' : 'rules on this device'}`,
    route: 'Route',
    reason: 'Reason',
    evidence: 'Measured accuracy for this language',
    evidenceValue: (nano: string, cloud: string, n: number, other?: number) =>
      `Nano ${nano} · cloud ${cloud} · ${n} answers each${other ? ` · measured on Chrome ${other}` : ''}`,
    noEvidence: 'Not measured yet for this language.',
    bar: 'Bar in force',
    barValue: (lower: number, gap: number, n: number) =>
      `lower 95% bound ≥ ${Math.round(lower * 100)}%, at most ${Math.round(gap * 100)} points behind the cloud, at least ${n} answers`,
    goldTerm: 'Labelled by native speakers',
    toCoverage: 'See all languages on Coverage',
    compareTitle: 'Both models, no routing',
    nano: 'Gemini Nano',
    cloud: 'Gemini in the cloud',
    nanoUnavailable: "Gemini Nano isn't available here, so only the cloud model ran.",
    agree: 'The models agree.',
    disagree: 'The models disagree.',
    answer: (label: string, ms: number) => `${label} · ${ms.toLocaleString('en')} ms`,
  },
  install: {
    title: 'Add Ede to your Firebase AI Logic app',
    step1: 'Install',
    step1Body:
      'Copy the packages/ede folder from the repository into your project and add it to your workspace. It needs firebase 13.4.0.',
    step2: 'Wrap your model',
    step2Body:
      'Create one Ede for each feature. It builds the on-device and cloud models for you, with the same prompt and enum schema on both sides.',
    step3: 'Measure, then ship',
    step3Body:
      'Open your app in a Chrome with Gemini Nano and press Measure. Routing follows the results on every device, and the bar lives in Remote Config.',
    copyCode: 'Copy code',
    copied: 'Copied',
    configTitle: 'Remote Config parameters',
    parameter: 'Parameter',
    defaultValue: 'Default',
    meaning: 'Meaning',
  },
  docs: {
    title: 'Ede docs',
    intro:
      'How Ede decides where each request runs, what it measures, and the API you call. To set it up, start with',
    toc: 'On this page',
    routingTitle: 'How a request is routed',
    routingIntro:
      'Ede checks these rules in order and the first one that matches decides. Every route carries its reason code and a one-line reason the user can read.',
    condition: 'When',
    route: 'Route',
    reason: 'Reason code',
    // Checklist: these rows mirror decide() in packages/ede/src/decide.ts.
    // If the rule order or a reason code changes there, update them here.
    rules: [
      ['Private mode is on and Gemini Nano is ready', 'This device only', 'PRIVATE_MODE'],
      ['Private mode is on and Gemini Nano is not ready', 'Not run', 'PRIVATE_MODE_NO_NANO'],
      ['The browser has no Prompt API', 'Cloud', 'NO_ON_DEVICE_API'],
      [
        'Gemini Nano is unavailable, not downloaded or still downloading',
        'Cloud',
        'NANO_UNAVAILABLE, NANO_DOWNLOADABLE, NANO_DOWNLOADING',
      ],
      ['The browser is offline', 'On-device', 'OFFLINE'],
      [
        'Language ID is unsure of the language',
        'ede_unknown_language_route (cloud by default)',
        'LANGUAGE_UNCERTAIN',
      ],
      [
        'The language has too few answers from either model',
        'ede_unmeasured_policy (on-device only for languages Chrome tests, by default)',
        'NOT_MEASURED_TESTED, NOT_MEASURED_UNTESTED',
      ],
      ['Nano clears the bar', 'On-device', 'MEASURED_OK'],
      ['Nano misses the bar', 'Cloud', 'MEASURED_BELOW_BAR'],
    ],
    barTitle: 'The bar Nano has to clear',
    bar: (minLower: string, maxGap: string, minN: number) =>
      `A measured language stays on the device when the lower end of Nano's 95% Wilson interval is at least ${minLower} and Nano trails the cloud model by at most ${maxGap} points, with at least ${minN} answers from each model. The interval keeps a lucky small sample from passing.`,
    barConfig:
      'All three numbers live in Remote Config, so you can raise or lower the bar and routes change on the next fetch, with no redeploy. The parameters are listed on Add to your app.',
    apiTitle: 'API',
    apiIntro:
      'Everything is exported from @ede/core. Create one Ede for each AI feature in your app.',
    api: [
      [
        'new Ede({ ai, firestore, auth, feature, cloudModel, setVersion, cloudPerMinute })',
        'Builds the on-device and cloud models for one feature. cloudPerMinute spaces cloud calls so they stay under your project quota.',
      ],
      [
        'configure(await loadConfig(remoteConfig))',
        'Applies the bar and the trusted-measurer list from Remote Config.',
      ],
      [
        'watchRuns(onChange, onError)',
        'Listens to stored measurements so routes follow new results. Returns an unsubscribe function.',
      ],
      [
        'route(text, privacy?)',
        'Returns where text would run and why, without running it. Use it to show the route before sending.',
      ],
      [
        'run(text, origin, privacy?)',
        'Routes text, runs it on the chosen model and records the route. Returns the label, the decision, the inference source and the latency.',
      ],
      [
        'prepareDevice(onProgress?)',
        'Starts the Gemini Nano download. Chrome only allows it from a user gesture, so call it from a click and do not wait for it before routing.',
      ],
      [
        'measure(options)',
        'Scores Nano and the cloud model on labelled items, language by language, and stores each language as soon as it finishes.',
      ],
      [
        'compare(text)',
        'Runs text on both models with no routing, to show the two answers side by side.',
      ],
      [
        'coverage(scope)',
        "Returns the pooled results per language, for every device ('all') or this one ('device').",
      ],
      ['identify(text)', 'Returns the language of text and the confidence, using on-device rules.'],
      [
        'device, subscribe(listener), refreshDevice()',
        'The on-device model state, and a way to hear when it changes.',
      ],
    ],
    measureTitle: 'How measuring works',
    measure: [
      'Both models get the same prompt and the same enum schema: responseConstraint on the device, responseSchema in the cloud.',
      'The Nano half runs with ONLY_ON_DEVICE and the cloud half with ONLY_IN_CLOUD. The halves never overlap.',
      'Answers are scored in code against labels written by native speakers. No model grades another.',
      'Ede counts requests to the AI Logic endpoint during the Nano half. A Nano run that made any is not stored, and Firestore rules reject it.',
      'Rate limits and network errors are retried and never scored as wrong answers.',
      "Results pool across devices per Chrome major version, because the on-device model changes with Chrome. When ede_trusted_uids is set, only those measurers' runs move routes.",
    ],
    featureTitle: 'Your own feature',
    featureIntro:
      'Ede ships with sentiment. Any single-turn feature with a fixed set of answers works: pass a FeatureSpec with these fields, and labelled items to measure it with.',
    field: 'Field',
    purpose: 'Purpose',
    feature: [
      [
        'id, version',
        'Name the feature. Changing the prompt or schema needs a new version, which starts fresh coverage.',
      ],
      ['labels', 'The answers the model may give.'],
      ['buildPrompt(text)', 'The prompt both models receive.'],
      ['schema', 'The enum schema both models answer with.'],
      ['parse(raw)', 'Turns a reply into a label, or null when it is not one.'],
    ],
    errorsTitle: 'Error codes',
    code: 'Code',
    meaning: 'Meaning',
    errors: [
      ['NANO_NOT_READY', 'Gemini Nano was not available when a device-only call was about to run.'],
      ['NANO_LANGUAGE_REFUSED', 'Gemini Nano refused the input language.'],
      ['PARSE_FAILED', 'The reply was not one of the labels.'],
      ['CLOUD_RATE_LIMITED', 'The cloud model returned HTTP 429.'],
      ['APP_CHECK_FAILED', 'App Check could not verify the page, so cloud calls are blocked.'],
      ['NETWORK', 'The cloud model could not be reached.'],
      ['PRIVATE_MODE_EGRESS', 'A request left the device while Private mode was on.'],
      [
        'EGRESS_DURING_DEVICE_RUN',
        'A request left the device during the Nano half of a measurement.',
      ],
      ['ABORTED', 'The measurement was stopped.'],
      ['UNKNOWN', 'Any other failure.'],
    ],
    moreTitle: 'Further reading',
    more: [
      ['Architecture', 'docs/architecture.md'],
      ['How measuring works, with the platform checks', 'docs/measuring.md'],
      ['README and measured results', 'README.md'],
    ],
  },
  data: {
    title: 'The messages Ede measures with',
    intro:
      'Every score in Ede is computed against labels written by native speakers, from two published datasets. Nothing here is generated.',
    anonymised: 'Mentions were replaced with @user and URLs removed by the dataset authors.',
    offensive:
      'These are real social-media posts and some contain offensive language. Ede does not filter them, because filtering would bias the measurement.',
    licence: 'Licence',
    languages: 'Languages',
    citation: 'Citation',
    samplingTitle: 'How the sets were sampled',
    sampling: (seed: number) =>
      `From each test split: Unicode NFC, whitespace collapsed, rows with fewer than 3 words or more than 280 characters dropped, duplicates removed. Then a mulberry32 shuffle with seed ${seed} and the first 20 messages of each label, 60 per language. Language-ID lexicons come from the train splits only.`,
    langidTitle: 'Language identification accuracy',
    langidIntro: (n: number) =>
      `Rules-based, on the device, scored on ${n} held-out test messages per language that were used for neither lexicons nor measurement. Lexicon size and specificity were tuned on these same rows.`,
    macro: (value: string) => `Macro accuracy: ${value}`,
    accuracy: 'Accuracy',
    mistakes: 'Most common mistakes',
    unclear: 'unclear',
  },
  device: {
    title: 'Can this computer run Gemini Nano?',
    chrome: 'Chrome version',
    chromeValue: (full: string | null) => (full ? `Chrome ${full}` : 'Not Chrome'),
    chromeNeed: 'Desktop Chrome 148 or later runs the Prompt API on the web.',
    api: 'Prompt API (LanguageModel)',
    present: 'Present',
    absent: 'Not in this browser',
    availability: 'Model availability',
    requirementsTitle: 'What Chrome needs',
    requirements: [
      'More than 4 GB of GPU memory, or 16 GB of RAM and 4 CPU cores.',
      'At least 22 GB free on the drive with your Chrome profile.',
      'An unlimited or unmetered connection for the one-time download.',
    ],
    pass: 'Meets this requirement',
    fail: 'Does not meet this requirement',
    managed: 'On managed computers, an administrator policy can turn the on-device model off.',
    endUser:
      "If your computer can't run Gemini Nano, nothing breaks: Ede sends your messages to Gemini in the cloud.",
    download: 'Get Gemini Nano on this device',
    downloading: (percent: number) => `Downloading Gemini Nano: ${percent}%`,
    downloadFailed:
      "The download didn't finish. Requests keep going to the cloud. Try again on an unmetered connection.",
    downloaded: 'Gemini Nano is ready on this device.',
  },
  footer: {
    pitch:
      'Language-aware routing for Firebase AI Logic hybrid inference. On-device where Gemini Nano holds up, cloud where it does not.',
    github: 'View the source on GitHub',
    productLabel: 'Product',
    projectLabel: 'Project',
    dataLabel: 'Labelled data',
    builtLabel: 'Built with',
    built:
      'Firebase AI Logic, Gemini Nano in Chrome, Gemini 3.5 Flash-Lite, Firestore, Remote Config and App Check.',
    source: 'Source code',
    architecture: 'Architecture',
    measuring: 'How measuring works',
    security: 'Security policy',
    contributing: 'Contributing',
    licence: 'Apache-2.0',
    privacy: 'No message text is ever stored',
    event: 'Built for #BuildHybridAI 2026',
  },
  marquee: {
    languages: [
      'English',
      'Français',
      'Deutsch',
      'Español',
      'Naijá',
      'Yorùbá',
      'Hausa',
      'Igbo',
      'Hindī',
      'Português',
    ],
  },
  how: {
    title: 'How Ede decides',
    steps: [
      {
        title: 'Identify',
        body: "Each message's language is identified on the device, by rules. Nothing leaves the browser to do it.",
      },
      {
        title: 'Measure',
        body: 'Gemini Nano and Gemini in the cloud answer the same messages, labelled by native speakers, in every language.',
      },
      {
        title: 'Route',
        body: 'Each request runs where its language scored well enough, and every row says why in one line.',
      },
    ],
  },
  collage: {
    label: 'Measured routes',
    deviceFallback: 'Where Nano holds up',
    cloudFallback: "Where it doesn't",
    score: (language: string, nano: number, cloud: number) =>
      `${language} · Nano ${nano}% vs cloud ${cloud}%`,
  },
  labels: { positive: 'Positive', negative: 'Negative', neutral: 'Neutral' },
  errors: {
    CLOUD_RATE_LIMITED:
      'The cloud limit was reached (429). Ede paused for 60 seconds and will retry.',
    APP_CHECK_FAILED:
      "App Check couldn't verify this page, so cloud requests are blocked. Reload the page. If it keeps happening, the site's App Check key is misconfigured.",
    NETWORK: "You're offline, so the cloud route can't run.",
    NANO_NOT_READY: "Gemini Nano isn't available here, so this message was not run.",
    PRIVATE_MODE_EGRESS:
      'A request left this device during Private mode. Ede stopped and logged it.',
    PRIVATE_MODE_NO_NANO:
      "Private mode is on and Gemini Nano isn't available here, so this message was not run and not sent anywhere.",
    NANO_LANGUAGE_REFUSED:
      'Gemini Nano refused this language ("untested language"). Ede sent it to the cloud and counted it as a Nano miss.',
    PARSE_FAILED:
      'The model replied with something other than positive, negative or neutral. Ede marked it as a miss and kept going.',
    unknown: (code: string) => `Something went wrong running this message. Details: ${code}.`,
  },
  notFound: { title: "This page doesn't exist.", action: 'Go to Inbox' },
  offline: "You're offline. On-device routes still work. Cloud routes will wait.",
} as const;
