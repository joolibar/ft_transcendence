import { useTranslation } from 'react-i18next';
import { isLanguage, languages } from './index';

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const currentLanguage = isLanguage(i18n.resolvedLanguage ?? '') ? i18n.resolvedLanguage : 'es';

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const nextLanguage = event.currentTarget.value;
    if (isLanguage(nextLanguage)) {
      void i18n.changeLanguage(nextLanguage);
    }
  }

  return (
    <label className="flex items-center gap-2 text-sm">
      <span>{t('language.label')}</span>
      <select
        aria-label={t('language.label')}
        className="rounded border border-stone-300 bg-white px-2 py-1"
        value={currentLanguage}
        onChange={handleChange}
      >
        {languages.map((language) => (
          <option key={language} value={language}>
            {t(`language.${language}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
