import { healthResponseSchema, type HealthResponse } from '@miga/shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import '../i18n';
import { LanguageSwitcher } from '../i18n/LanguageSwitcher';

export function App() {
  const { t } = useTranslation();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    fetch('/api/health')
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Health check failed with ${String(response.status)}`);
        }
        if (response.status === 204) {
          setEmpty(true);
          return null;
        }
        return response.json();
      })
      .then((data: unknown) => {
        if (data !== null) {
          setHealth(healthResponseSchema.parse(data));
        }
      })
      .catch(() => {
        setFailed(true);
      });
  }, []);

  const statusText = failed
    ? t('app.apiUnreachable')
    : empty
      ? t('app.apiEmpty')
      : health
        ? t('app.apiStatus', {
            status: health.status,
            database: health.database,
          })
        : t('app.apiChecking');

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg-canvas p-6 text-text-primary">
      <div className="absolute right-6 top-6">
        <LanguageSwitcher />
      </div>
      <h1 className="text-5xl font-semibold tracking-tight">Miga</h1>
      <p className="text-center text-text-secondary">{t('app.tagline')}</p>
      <p role="status" className="rounded-full bg-bg-surface px-4 py-1 text-sm shadow-elevation-1">
        {statusText}
      </p>
    </main>
  );
}
