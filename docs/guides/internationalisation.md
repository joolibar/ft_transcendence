# Internationalisation guide

The web app uses i18next and react-i18next. Translation resources are stored
in `frontend/src/i18n/locales/`.

## Adding text

1. Add the key to `es.json`, `ca.json` and `en.json`.
2. Use the same interpolation names in every language.
3. Render the text with `useTranslation()` and `t('key')`.
4. Never write new user-facing text directly in a React component.
5. Run `pnpm test:coverage`. The test fails if the language resources have
   different keys.

## Adding a language

1. Create `frontend/src/i18n/locales/<code>.json`.
2. Add the new resource to `frontend/src/i18n/index.ts`.
3. Add the language code and its display name to every existing locale.
4. Add the corresponding locale to `frontend/src/i18n/formatters.ts`.
5. Run `pnpm lint`, `pnpm typecheck`, `pnpm test:coverage` and `pnpm build`.

## Dates and numbers

Use the helpers in `frontend/src/i18n/formatters.ts`. Do not construct dates
or numbers manually in components.

## Grammatical forms

Prefer neutral wording in Spanish and Catalan. If a string has grammatical
forms, provide neutral, masculine and feminine variants. The profile's
`formOfAddress` value selects the appropriate variant when that feature is
implemented.
