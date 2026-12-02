# Testing guide

Every change that adds or modifies behaviour comes with tests. CI runs all of them on every pull request, and a PR cannot be merged while a test fails.

## Tools

| Tool                                                                             | Used for                                                  |
| -------------------------------------------------------------------------------- | --------------------------------------------------------- |
| [Vitest](https://vitest.dev/)                                                    | Test runner for every workspace                           |
| Fastify `app.inject()`                                                           | Calling API routes without opening a real network port    |
| [Testing Library](https://testing-library.com/docs/react-testing-library/intro/) | Rendering React components and querying them like a user  |
| jsdom                                                                            | A simulated browser for web tests                         |
| [axe-core](https://github.com/dequelabs/axe-core)                                | Checking the rendered web app for accessibility problems  |
| [jsx-a11y](https://github.com/es-tooling/eslint-plugin-jsx-a11y-x) (ESLint)      | Catching accessibility mistakes in the JSX while you type |

## Running tests

The backend tests need PostgreSQL. Start it once (it stays running in the background):

```bash
make db
```

Then, from the repository root:

| Command              | What it does                                                               |
| -------------------- | -------------------------------------------------------------------------- |
| `pnpm test`          | Run every test once                                                        |
| `pnpm test:watch`    | Re-run affected tests on every file save                                   |
| `pnpm test:coverage` | Run every test and print a coverage report (also in `coverage/index.html`) |

CI runs `pnpm test:coverage` in the `Tests` check, so run that one before pushing. `coverage/` is generated and ignored by Git.

To run a single workspace: `pnpm --filter @miga/backend test` (or `@miga/frontend`, `@miga/shared`).

## Where tests go

A test lives **next to the file it tests**, with the same name plus `.test`:

```
backend/src/modules/reviews/
├── reviews.routes.ts
├── reviews.routes.test.ts
├── reviews.service.ts
└── reviews.service.test.ts
```

Each workspace has its own `vitest.config.ts` (environment, setup). The root `vitest.config.ts` runs them together.

## What to test

| Workspace  | Test                                                                                                                          | Example                                |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `shared`   | Every schema: valid input passes, each kind of invalid input fails                                                            | `health.test.ts`                       |
| `backend`  | Every route: success, validation errors, auth errors, not found. Services with logic                                          | `health.routes.test.ts`, `env.test.ts` |
| `frontend` | What the user sees and does: rendering, interactions, loading and error states, and the [accessibility check](#accessibility) | `App.test.tsx`                         |

For each feature, cover at least:

1. **The happy path:** the normal case works.
2. **Invalid input:** every validation rule rejects bad data.
3. **Failure cases:** the database is down, the API answers an error, the user is not allowed.
4. **Edge cases:** empty lists, limits, duplicates.

## How to write a good test

- **Name it as a sentence** describing the behaviour: `it('rejects a review without a rating')`.
- **One behaviour per test.** If the name needs "and", split it.
- **Arrange, act, assert:** prepare the data, run the code, check the result, separated by blank lines.
- **Test behaviour, not implementation.** In the web app, query elements by role and visible text (`getByRole`, `findByText`), as a user would find them, not by CSS classes.
- **Tests are independent.** Each one creates the data it needs and cleans up after itself; they must pass in any order.
- **Mock only what you do not control.** Mock `fetch` in web tests; use the real database in API tests.

## Accessibility

Miga aims at WCAG 2.1 AA. Accessibility is checked in layers, like the rest of the tests: many fast checks at the bottom that run all the time, and a few slow, thorough ones at the top. Each layer catches what the one below cannot.

| Layer              | Tool                                                                                  | When it runs                         | What it catches                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| 1. Editor          | axe Accessibility Linter (VS Code)                                                    | While you type                       | Mistakes in the JSX, underlined like a spelling error                                                          |
| 2. Lint            | ESLint (`jsx-a11y`)                                                                   | `pnpm lint`, `Format and lint` check | The same kind of mistakes, enforced: images without `alt`, clicks without a keyboard equivalent, invalid ARIA  |
| 3. Component tests | axe and Testing Library                                                               | `pnpm test`, `Tests` check           | What is rendered: fields without a label, buttons without a name, wrong roles; ARIA patterns that change state |
| 4. Browser tests   | Playwright with axe ([#152](https://github.com/joolibar/ft_transcendence/issues/152)) | Planned, with the critical flows     | Colour contrast, keyboard navigation and focus across whole pages                                              |
| 5. Manual          | Keyboard, VoiceOver or NVDA, zoom                                                     | Before a screen is done              | Whether the screen makes sense to a person: reading order, announcements, focus that is never lost             |

Layers 2 and 3 block a pull request. Layer 1 gives the same feedback earlier, so the checks rarely surprise you.

Every web test file checks its component with axe, in each state the user can see (loading, loaded, empty, error). Render it, wait for the state, then call the helper from [`frontend/src/test/axe.ts`](../../frontend/src/test/axe.ts):

```tsx
import { expectNoAccessibilityViolations } from '../test/axe';

it('has no accessibility problems while it shows errors', async () => {
  const { container } = render(<SignUpForm />);
  click('Send');
  await screen.findByText('validation.email.invalid');

  await expectNoAccessibilityViolations(container);
});
```

If it fails, the message lists each problem, a link that explains it and the HTML of the element. Fix the component; do not turn the rule off.

Writing an accessible test helps too: query elements by role and label (`getByRole('button', { name: 'Send' })`, `getByLabelText('Email')`). If a test cannot find an element that way, a screen reader user cannot either.

axe checks that the ARIA is valid at one moment; it does not check that it changes when it should. For an interactive pattern (menu, tabs, dialog, disclosure), test the change too: after the user acts, the state a screen reader announces is updated. For example, `useZodForm.test.tsx` checks that an invalid field gets `aria-invalid` and points to its error with `aria-describedby`; a menu test would check `aria-expanded` before and after a click, and that Escape closes it. The [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/) describe what each pattern must do.

### What the automatic checks cannot catch

Automatic tools find only part of the accessibility problems. The rest is checked by hand before a screen is done:

- **Colour contrast.** jsdom does not paint, so axe cannot measure it and the rule is off in the tests. Contrast is guaranteed by the design tokens: every colour pair passes AA in light and dark mode in Figma, and components use only tokens.
- **Keyboard.** Every action works with the keyboard alone (Tab, Shift+Tab, Enter, Space, Escape), the focus order follows the screen and the focus is always visible.
- **Screen reader.** With VoiceOver (macOS) or NVDA (Windows), the page makes sense when it is read aloud: names, headings, announcements of errors and live updates.
- **Zoom and text size.** At 200 % zoom nothing is cut off or overlaps.

## Coverage

`pnpm test:coverage` reports which lines no test executes. Startup code (`server.ts`, `main.tsx`) and generated code are excluded.

The `Tests` check fails if statements, branches, functions or lines drop below **80 %** (`thresholds` in [`vitest.config.ts`](../../vitest.config.ts)). A PR that adds code without tests will usually fail it. The answer is to write the missing tests, never to lower the numbers; raise them as the project grows. Use the report to find untested logic, not to chase a number: a test that runs a line without checking its result adds coverage but no safety.

## Keeping CI up to date

The CI pipeline grows with the project. Every test file is picked up automatically, but new kinds of checks and new services need a few extra steps, done in the same PR that adds them:

- **A new CI job is a required check.** Add it to both rulesets in [`.github/rulesets/`](../../.github/rulesets/), apply them on GitHub and add a row to the checks table in the [GitHub setup guide](github-setup.md#ruleset-develop). A check that is not required gets ignored the first time it fails.
- **A new Docker service has a health check** in `docker-compose.yml`. The `Stack smoke test` check runs `make` and waits until every service is healthy, then calls `/api/health` over HTTPS. Otherwise `make` can start a broken stack and CI would not notice.
- **Flaky tests are fixed or removed, never retried.** A test that sometimes fails is a bug in the test or in the code. Open a `fix/` issue straight away; until it is fixed, skip it with `it.skip` and a link to that issue, never with a retry.
- **The coverage minimum only goes up** (see [Coverage](#coverage)).
- **Every failing check is explained in [troubleshooting](troubleshooting.md)**, so anyone can fix it without asking.

At the end of each phase, the retrospective reviews the pipeline as a whole: how long CI takes, which tests were flaky, which checks are missing for what was built, and whether the coverage minimum can be raised. Each change becomes an issue, like any other outcome of the retrospective.
