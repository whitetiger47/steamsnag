import { getLocales } from 'expo-localization';

import { de } from './de';
import { en, type Strings } from './en';
import { es } from './es';
import { fr } from './fr';
import { hi } from './hi';
import { it } from './it';
import { pt } from './pt';
import { ru } from './ru';

export type { Strings };

// To add a language: copy en.ts, translate it, list it here, and add the alert texts to checker/src/messages.js.
const ALL = { en, es, pt, fr, de, it, ru, hi };
export type Language = keyof typeof ALL;

/** Each language in its own words, so people can find theirs. */
export const LANGUAGES: { id: Language; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'es', name: 'Español' },
  { id: 'pt', name: 'Português' },
  { id: 'fr', name: 'Français' },
  { id: 'de', name: 'Deutsch' },
  { id: 'it', name: 'Italiano' },
  { id: 'ru', name: 'Русский' },
  { id: 'hi', name: 'हिन्दी' },
];

const isLanguage = (id: unknown): id is Language => typeof id === 'string' && Object.hasOwn(ALL, id);

/** The language to use for a setting; "auto" is the first of the phone's languages that we have. */
export function resolveLanguage(setting: Language | 'auto' | undefined): Language {
  if (isLanguage(setting)) return setting;
  try {
    return getLocales().map((l) => l.languageCode).find(isLanguage) ?? 'en';
  } catch {
    return 'en';
  }
}

export const stringsFor = (language: Language): Strings => ALL[language];
