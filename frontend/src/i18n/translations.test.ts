import { afterEach, describe, expect, it, vi } from 'vitest';
import i18n, { getInitialLanguage, isLanguage, resources, syncDocumentLanguage } from './index';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.lang = 'es';
});

function sortedKeys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return prefix ? [prefix] : [];
  }

  return Object.entries(value)
    .flatMap(([key, child]) => sortedKeys(child, prefix ? `${prefix}.${key}` : key))
    .sort();
}

describe('translation resources', () => {
  it('has the same translation keys in Spanish, Catalan and English', () => {
    const spanishKeys = sortedKeys(resources.es.translation);

    expect(sortedKeys(resources.ca.translation)).toEqual(spanishKeys);
    expect(sortedKeys(resources.en.translation)).toEqual(spanishKeys);
  });

  it('includes all grammatical forms for Spanish and Catalan', () => {
    for (const language of ['es', 'ca'] as const) {
      const appTranslations = resources[language].translation.app;

      expect(appTranslations).toHaveProperty('welcome_neutral');
      expect(appTranslations).toHaveProperty('welcome_masculine');
      expect(appTranslations).toHaveProperty('welcome_feminine');
    }
  });

  it('recognizes only supported languages', () => {
    expect(isLanguage('es')).toBe(true);
    expect(isLanguage('ca')).toBe(true);
    expect(isLanguage('en')).toBe(true);
    expect(isLanguage('fr')).toBe(false);
  });

  it('uses Spanish when no saved language is valid', () => {
    localStorage.removeItem('miga-language');
    expect(getInitialLanguage()).toBe('es');

    localStorage.setItem('miga-language', 'fr');
    expect(getInitialLanguage()).toBe('es');
  });

  it('uses a supported saved language', () => {
    localStorage.setItem('miga-language', 'ca');
    expect(getInitialLanguage()).toBe('ca');
  });

  it('uses Spanish when reading storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });

    expect(getInitialLanguage()).toBe('es');
  });

  it('sets the document language for valid and unsupported codes', () => {
    syncDocumentLanguage('ca-ES');
    expect(document.documentElement.lang).toBe('ca');

    syncDocumentLanguage('fr-FR');
    expect(document.documentElement.lang).toBe('es');
  });

  it('does not throw when saving the document language fails', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });

    expect(() => {
      syncDocumentLanguage('en');
    }).not.toThrow();
    expect(document.documentElement.lang).toBe('en');
  });

  it('loads the initialized i18n instance', () => {
    expect(i18n.languages.length).toBeGreaterThan(0);
  });
});
