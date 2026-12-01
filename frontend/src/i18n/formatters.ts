import i18n, { isLanguage, type Language } from './index';

const locales: Record<Language, string> = {
  es: 'es-ES',
  ca: 'ca-ES',
  en: 'en',
};

export function getLocale(language?: string): string {
  const baseLanguage = (language ?? 'es').split('-')[0] ?? '';

  return isLanguage(baseLanguage) ? locales[baseLanguage] : locales.es;
}

export function formatDate(value: Date): string {
  return new Intl.DateTimeFormat(getLocale(i18n.resolvedLanguage)).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(getLocale(i18n.resolvedLanguage)).format(value);
}
