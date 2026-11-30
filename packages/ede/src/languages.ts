/**
 * LangCode is a language Ede can identify and measure, or `und` when the
 * language is unclear or outside the measured set. Codes follow ISO 639-1
 * where one exists and ISO 639-3 otherwise (`pcm`, Nigerian Pidgin).
 */
export type LangCode = 'en' | 'fr' | 'de' | 'es' | 'hi' | 'pt' | 'pcm' | 'yo' | 'ha' | 'ig' | 'und';

/** MeasuredLang is every LangCode except `und`. */
export type MeasuredLang = Exclude<LangCode, 'und'>;

/** MEASURED_LANGS lists the ten languages in display order. */
export const MEASURED_LANGS: readonly MeasuredLang[] = [
  'en',
  'fr',
  'de',
  'es',
  'pcm',
  'yo',
  'ha',
  'ig',
  'hi',
  'pt',
];

/** LANG_NAMES holds the English display name of each language. */
export const LANG_NAMES: Record<MeasuredLang, string> = {
  en: 'English',
  fr: 'French',
  de: 'German',
  es: 'Spanish',
  pcm: 'Nigerian Pidgin',
  yo: 'Yorùbá',
  ha: 'Hausa',
  ig: 'Igbo',
  hi: 'Hindi',
  pt: 'Portuguese',
};

/**
 * CHROME_TESTED lists the input languages Chrome documents as tested for
 * Gemini Nano from Chrome 149 (https://developer.chrome.com/docs/ai/get-started).
 * Japanese is tested but not in Ede's measured set. If Chrome changes the
 * list, update this and the Inbox hero copy together.
 */
export const CHROME_TESTED: ReadonlySet<string> = new Set(['en', 'es', 'ja', 'de', 'fr']);

/** isMeasuredLang reports whether a string is one of the ten measured codes. */
export function isMeasuredLang(code: string): code is MeasuredLang {
  return (MEASURED_LANGS as readonly string[]).includes(code);
}
