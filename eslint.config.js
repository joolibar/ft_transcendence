import js from '@eslint/js';
import globals from 'globals';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', '**/src/generated/**'] },
  js.configs.recommended,
  // Type-aware rules: they use TypeScript's types to find real bugs (promises
  // nobody awaits, values that may be undefined, unsafe `any`).
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          // Root config files are not part of any workspace tsconfig.
          allowDefaultProject: ['*.js', '*.ts', 'frontend/scripts/*.mjs'],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // Plain JavaScript has no types to check.
    files: ['**/*.{js,cjs,mjs}'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    files: [
      'backend/**/*.ts',
      'shared/**/*.ts',
      '*.js',
      '{backend,frontend,shared}/*.ts',
      'frontend/scripts/*.mjs',
      '.github/**/*.{js,cjs}',
    ],
    languageOptions: { globals: globals.node },
  },
  {
    // GitHub Actions scripts are CommonJS because actions/github-script loads them with require().
    files: ['.github/**/*.cjs'],
    languageOptions: { sourceType: 'commonjs' },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    files: ['frontend/src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    // Accessibility mistakes you can see in the JSX itself: images without
    // `alt`, clicks without a keyboard equivalent, invalid ARIA. The rendered
    // page is checked by axe in the web tests (docs/guides/testing.md).
    ...jsxA11y.configs.strict,
    files: ['frontend/src/**/*.tsx'],
  },
  {
    // Components use semantic tokens, never literal colours. This also catches
    // colour values in the component's data and test fixtures.
    files: ['frontend/src/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'Literal[value=/#[0-9a-fA-F]{3,8}\\b|\\b(?:rgb|hsl)a?\\s*\\(/], TemplateElement[value.raw=/#[0-9a-fA-F]{3,8}\\b|\\b(?:rgb|hsl)a?\\s*\\(/]',
          message: 'Use a semantic design token instead of a hard-coded colour.',
        },
      ],
    },
  },
);
