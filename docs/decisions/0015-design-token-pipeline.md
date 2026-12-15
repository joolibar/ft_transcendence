# 0015 — Design tokens from Figma to the code

- **Status:** accepted
- **Date:** 2026-12-15

## Context

The design system lives in Figma as variables (colours, type, spacing, radius, motion) and effect styles (shadows), in light and dark mode (#69). The web app has to use exactly the same values, or design and code drift apart (#78). The design is done by one person in Figma and the pipeline by a developer, so the decision is also about where one job ends and the other starts.

Some values do not map one to one:

- **Shadows** are effect styles in Figma, not variables, and not every export plugin includes them.
- **Opacity** is a percentage in Figma (`40`) and a decimal in CSS (`0.4`).
- **Type** has one size on mobile and another on desktop.
- **Icon colours** use a Figma-only technique; in code an icon takes the colour of its text.

The web app uses Tailwind 4, which reads its theme from CSS (`@theme`) instead of a `tailwind.config.js` file.

## Decision

- **Format:** the tokens are exported as one JSON in the W3C Design Tokens format (DTCG), with a Figma variables export plugin. Figma does not export DTCG on its own.
- **Location:** the JSON and the generated CSS live in `frontend/src/styles/tokens/`, next to `global.css`. Only the web app uses them.
- **Conversion:** [Style Dictionary](https://styledictionary.com) turns the JSON into CSS custom properties and into the `@theme` block Tailwind 4 reads. It runs with `pnpm tokens`. It already reads DTCG and handles shadows, opacity and modes, so we do not write that logic ourselves.
- **Names:** the same as in Figma. `color/text/primary` becomes `--color-text-primary`, so a name means the same thing in design and in code.
- **Responsive type:** media queries, with the mobile and desktop sizes of the design. `clamp()` can come later if we want fluid sizes.
- **Shadows:** they come with the export. If no plugin exports them well, the designer adds the three of them to the JSON by hand, as plan B.
- **Opacity:** the JSON keeps Figma's percentages and Style Dictionary divides by 100, so nobody has to convert by hand.
- **Icons:** no colour tokens. Icons use `currentColor`.
- **Light and dark mode:** semantic tokens (text, surface, border, accent, status) change value with a `data-theme` attribute on `<html>`; without it, they follow `prefers-color-scheme`. Components use only semantic tokens, never the brand palette directly.
- **Checks:**
  - A lint rule rejects hard-coded colours (`#hex`, `rgb()`, `hsl()`) in components.
  - A test fails if the generated CSS does not match the JSON, so nobody edits the output by hand.
- **Who does what:**
  - The designer exports from Figma and opens a pull request for every change to the tokens; the design decides the values and the pull request keeps a record.
  - The developer of #78 builds and maintains the conversion and the checks, and reviews those pull requests.

## Consequences

- Design and code share one source of truth, the JSON, and one vocabulary, the Figma names.
- A change in Figma reaches the code only through a reviewed pull request, so both sides see it.
- Style Dictionary is a new development dependency. Its Tailwind 4 output (the `@theme` block) is a small custom format in our configuration.
- Responsive type matches the design exactly, at the cost of a jump between sizes at the breakpoint.
- #78 can start when #69 is closed and the first JSON is exported; #79 and #80 build on the tokens.
