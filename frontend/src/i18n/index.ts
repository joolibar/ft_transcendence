import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ca from './locales/ca.json';
import en from './locales/en.json';
import es from './locales/es.json';

export const resources = {
  es: { translation: es },
  ca: { translation: ca },
  en: { translation: en },
} as const;

export type Language = keyof typeof resources;

export const languages = Object.keys(resources) as Language[];

export function isLanguage(value: string): value is Language {
  return languages.includes(value as Language);
}

export function getInitialLanguage(): Language {
  try {
    const savedLanguage = window.localStorage.getItem('miga-language');

    if (savedLanguage && isLanguage(savedLanguage)) {
      return savedLanguage;
    }
  } catch {
    // Browser storage is unavailable.
  }

  return 'es';
}

export function syncDocumentLanguage(language: string): void {
  const baseLanguage = language.split('-')[0] ?? '';
  const selectedLanguage = isLanguage(baseLanguage) ? baseLanguage : 'es';

  document.documentElement.lang = selectedLanguage;

  try {
    window.localStorage.setItem('miga-language', selectedLanguage);
  } catch {
    // The app still works if browser storage is unavailable.
  }
}

void i18n.use(initReactI18next).init({
  resources,
  lng: getInitialLanguage(),
  fallbackLng: 'es',
  supportedLngs: languages,
  interpolation: {
    escapeValue: false,
  },
});

i18n.on('languageChanged', syncDocumentLanguage);
syncDocumentLanguage(i18n.language);

export default i18n;
