import { afterEach, describe, expect, it } from 'vitest';
import i18n from './index';
import { formatDate, formatNumber, getLocale } from './formatters';

afterEach(async () => {
  await i18n.changeLanguage('es');
});

describe('localized formatters', () => {
  it('formats dates with the selected language', async () => {
    const date = new Date('2026-03-04T12:00:00.000Z');

    await i18n.changeLanguage('es');
    expect(formatDate(date)).toBe(new Intl.DateTimeFormat('es-ES').format(date));

    await i18n.changeLanguage('en');
    expect(formatDate(date)).toBe(new Intl.DateTimeFormat('en').format(date));
  });

  it('formats numbers with the selected language', async () => {
    const number = 12345.6;

    await i18n.changeLanguage('ca');
    expect(formatNumber(number)).toBe(new Intl.NumberFormat('ca-ES').format(number));

    await i18n.changeLanguage('en');
    expect(formatNumber(number)).toBe(new Intl.NumberFormat('en').format(number));
  });

  it('uses Spanish for a missing or unsupported language', () => {
    expect(getLocale()).toBe('es-ES');
    expect(getLocale('fr-FR')).toBe('es-ES');
  });

  it('uses the base locale for regional language codes', () => {
    expect(getLocale('es-ES')).toBe('es-ES');
    expect(getLocale('ca-ES')).toBe('ca-ES');
  });
});
