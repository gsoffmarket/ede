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
    heroTitle: 'Gemini Nano is tested in 5 languages. Your users write in more.',
    heroSubline:
      "Ede scores Nano against Gemini in the cloud on labelled messages in each language, then routes every request from your Firebase AI Logic app: on-device where Nano holds up, cloud where it doesn't.",
    sortAll: 'Sort all messages',
    measure: 'Measure Nano on this device',
    addToApp: 'Add Ede to your app',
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
    languageTag: (name: string, confidence: number) => `${name} · ${confidence.toFixed(2)}`,
    unclearLanguage: 'Unclear language',
    ranInCloud: "Ran in the cloud: Nano wasn't available for this request",
    ranOnDevice: 'Ran on this device: the cloud call failed, so Firebase fell back to Gemini Nano',
  },
  labels: { positive: 'Positive', negative: 'Negative', neutral: 'Neutral' },
  errors: {
    CLOUD_RATE_LIMITED:
      'The cloud limit was reached (429). Ede paused for 60 seconds and will retry.',
    APP_CHECK_FAILED:
      "App Check couldn't verify this page, so cloud requests are blocked. Reload the page. If it keeps happening, the site's App Check key is misconfigured.",
    NETWORK: "You're offline, so the cloud route can't run.",
    NANO_NOT_READY: "Gemini Nano isn't available here, so this message was not run.",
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
