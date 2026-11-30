import type { MeasuredLang, SentimentLabel } from '@ede/core';

/** SetItem is one labelled message from a published dataset. */
export interface SetItem {
  id: string;
  lang: MeasuredLang;
  text: string;
  label: SentimentLabel;
  source: { dataset: string; split: string; row: number };
}

interface LangSet {
  lang: MeasuredLang;
  items: Omit<SetItem, 'lang'>[];
  stabilityIds: string[];
  inboxIds: string[];
}

/** Sets holds every language's measurement items and its Inbox picks. */
export interface Sets {
  byLang: Map<MeasuredLang, { items: SetItem[]; stabilityIds: Set<string> }>;
  inbox: SetItem[];
}

const SET_VERSION = 'v1';
const LOAD_TIMEOUT_MS = 15_000;

/** loadSets fetches the ten language files published with the app. */
export async function loadSets(languages: readonly MeasuredLang[]): Promise<Sets> {
  const files = await Promise.all(
    languages.map(async (lang) => {
      const response = await fetch(`/sets/${SET_VERSION}/${lang}.json`, {
        signal: AbortSignal.timeout(LOAD_TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`load set ${lang}: HTTP ${response.status}`);
      return (await response.json()) as LangSet;
    }),
  );
  const byLang: Sets['byLang'] = new Map();
  const inbox: SetItem[] = [];
  for (const file of files) {
    const items = file.items.map((item) => ({ ...item, lang: file.lang }));
    byLang.set(file.lang, { items, stabilityIds: new Set(file.stabilityIds) });
    const picks = new Set(file.inboxIds);
    inbox.push(...items.filter((item) => picks.has(item.id)));
  }
  return { byLang, inbox };
}
