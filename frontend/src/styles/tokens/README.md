# Design tokens

`tokens.json` holds the design tokens of **Miga · Design System** in Figma, in the
[DTCG format](https://www.designtokens.org/tr/drafts/format/). How they go from Figma to the
code is decided in [ADR 0015](../../../../docs/decisions/0015-design-token-pipeline.md).

**Do not edit `tokens.json` by hand.** Change the variable in Figma and export again: Figma is
the source of truth.

## What is in the file

| Group                                                                                                                                | Comes from (Figma)                         | DTCG `$type`                             |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ | ---------------------------------------- |
| `gamba`, `yema`, `menta`, `ube`, `curacao`, `aceituna`, `canela`, `tinta`, `rojo`, `verde`, `ambar`, `azul`, `pan`, `white`, `scrim` | Primitives collection                      | `color`                                  |
| `color.*`                                                                                                                            | Color collection (Light / Dark)            | `color`, aliases of the primitives       |
| `space.*`, `radius.*`, `size.*`, `border.*`, `layout.*`                                                                              | Spacing, Radius, Size, Border, Layout      | `dimension` (px), `number` (columns)     |
| `font.*`                                                                                                                             | Typography collection (Mobile / Desktop)   | `fontFamily`, `fontWeight`, `dimension`  |
| `opacity.*`                                                                                                                          | Opacity collection                         | `number`, as a **percentage** (40 = 0.4) |
| `motion.*`                                                                                                                           | Motion collection                          | `duration` (ms), `cubicBezier`           |
| `elevation.1`–`3`                                                                                                                    | Effect styles _Elevation/…_                | `shadow`                                 |
| `typography.*`                                                                                                                       | Text styles (_Display/XL_, _Heading/1_, …) | `typography`                             |

Names keep the Figma path: `color/text/primary` is `color.text.primary` here and becomes
`--color-text-primary` in CSS.

### Modes

A token whose collection has modes keeps every mode in `$extensions["com.figma"].modes`.
`$value` is the first mode: **Light** for colours, **Mobile** for type.

```json
"primary": {
  "$type": "color",
  "$value": "{tinta.950}",
  "$extensions": {
    "com.figma": { "collection": "Color", "modes": { "Light": "{tinta.950}", "Dark": "{tinta.0}" } }
  }
}
```

### Things to know

- **Aliases.** Semantic tokens point to primitives (`{gamba.500}`), they never copy the value.
- **Opacity** stays as a percentage because that is how Figma stores it. The conversion divides
  it by 100.
- **Letter spacing** in `typography.*` is in `em` (Figma's −2 % is `-0.02em`).
- **Line height** in `typography.*` points to a px token (`{font.line-height.h1}`), not to a
  multiplier.
- **Overline** is uppercase: `$extensions["com.figma"].textCase` is `uppercase`.
- **Icons** are not exported (the _Icon_ collection and `color/icon/*`): they use `currentColor`.

## How to export again

The designer does this every time a variable or style changes in Figma.

1. Open _Miga · Design System_ in Figma.
2. Run [`frontend/scripts/export-figma-tokens.js`](../../../scripts/export-figma-tokens.js) with
   a plugin that runs scripts, such as _Scripter_ (Figma Community).
3. Copy what it prints into `tokens.json`, replacing everything.
4. Open a pull request. The diff shows exactly which tokens changed; a developer reviews it.

`tokens.json` is in `.prettierignore` so that it stays exactly as the script writes it, and the
diff of an export never mixes real changes with formatting.

## Build and review

Run `pnpm tokens` from the repository root after exporting. It uses Style Dictionary to
generate [`tokens.css`](./tokens.css), which contains the CSS custom properties, semantic
Light/Dark and system-theme overrides, responsive type, and the Tailwind 4 `@theme inline`
block. Commit both `tokens.json` and `tokens.css`.

The designer exports from Figma and opens the pull request. The developer reviews the JSON
diff, runs `pnpm tokens:check` and `pnpm lint`, and confirms that the generated CSS is
committed unchanged. Components use semantic tokens such as `--color-text-primary`; they do
not use primitives or hard-coded colours.

Fraunces and Figtree are bundled from Fontsource packages into the app's own assets. The CSP
allows `font-src 'self'`, so no external font service is needed.
