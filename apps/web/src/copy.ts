/*
 * Every user-facing string, kept out of components so wording changes in
 * one place. English only; message samples are data, not copy.
 */
export const copy = {
  nav: {
    inbox: 'Inbox',
    coverage: 'Coverage',
    install: 'Add to your app',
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
