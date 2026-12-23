import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import StyleDictionary from 'style-dictionary';

const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(frontendDir, 'src/styles/tokens/tokens.json');
const outputDir = join(frontendDir, 'src/styles/tokens');
const outputFile = join(outputDir, 'tokens.css');
const isCheck = process.argv.includes('--check');

const CSS_FORMAT = 'miga/css';

// Figma stores only the typeface name. The fallbacks for when the font file does
// not load are added here, because an export overwrites tokens.json.
const FONT_FALLBACKS = {
  Figtree: 'system-ui, sans-serif',
  Fraunces: 'Georgia, serif',
};

function withFontFallback(family) {
  const fallback = FONT_FALLBACKS[family];
  if (!fallback) {
    throw new Error(`No fallback fonts for "${family}". Add them to FONT_FALLBACKS.`);
  }
  return `${family}, ${fallback}`;
}

StyleDictionary.registerTransform({
  name: 'figma/opacity-percentage',
  type: 'value',
  filter: (token) => token.$type === 'number' && token.path[0] === 'opacity',
  transform: (token) => Number(token.$value) / 100,
});

StyleDictionary.registerTransform({
  name: 'miga/font-fallback',
  type: 'value',
  filter: (token) => token.$type === 'fontFamily',
  transform: (token) => withFontFallback(token.$value),
});

StyleDictionary.registerTransformGroup({
  name: 'miga/css',
  transforms: [
    'attribute/cti',
    'name/kebab',
    'figma/opacity-percentage',
    'color/css',
    'size/px',
    'miga/font-fallback',
    'cubicBezier/css',
    'time/seconds',
    'shadow/css/shorthand',
  ],
});

function resolveValue(value, dictionary) {
  if (typeof value === 'string' && value.startsWith('{') && value.endsWith('}')) {
    return dictionary.tokenMap.get(value)?.$value ?? value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => resolveValue(item, dictionary));
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, resolveValue(item, dictionary)]),
    );
  }

  return value;
}

function formatValue(value) {
  if (Array.isArray(value)) return value.join(', ');
  if (value && typeof value === 'object') {
    if ('value' in value && 'unit' in value) return `${String(value.value)}${String(value.unit)}`;
    if ('fontFamily' in value) {
      const fontFamily = String(value.fontFamily);
      const fontSize = formatValue(value.fontSize);
      const lineHeight = formatValue(value.lineHeight);
      const fontWeight = String(value.fontWeight);
      return `${fontWeight} ${fontSize}/${lineHeight} ${fontFamily}`;
    }
  }
  return String(value);
}

function formatColor(value) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.components)) {
    return formatValue(value);
  }

  const channels = value.components.map((component) => Math.round(component * 255)).join(', ');
  return value.alpha === undefined || value.alpha === 1
    ? `rgb(${channels})`
    : `rgba(${channels}, ${String(value.alpha)})`;
}

function modeValue(token, mode, dictionary) {
  const modes = token.$extensions?.['com.figma']?.modes;
  if (!modes || !(mode in modes)) return undefined;
  const value = resolveValue(modes[mode], dictionary);
  if (token.$type === 'color') return formatColor(value);
  if (token.$type === 'fontFamily') return withFontFallback(value);
  return formatValue(value);
}

function declarations(tokens, dictionary, format = (token) => formatValue(token.$value)) {
  return tokens
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((token) => `  --${token.name}: ${format(token, dictionary)};`)
    .join('\n');
}

function typographyExtraDeclarations(tokens, dictionary, mode) {
  return tokens
    .filter((token) => token.$type === 'typography')
    .flatMap((token) => {
      const raw = token.$extensions?.['com.figma']?.modes?.[mode];
      if (!raw) return [];

      const value = resolveValue(raw, dictionary);
      if (!value || typeof value !== 'object') return [];

      const entries = [];
      if ('letterSpacing' in value) {
        entries.push(`  --${token.name}-letter-spacing: ${formatValue(value.letterSpacing)};`);
      }
      if (token.$extensions['com.figma'].textCase) {
        entries.push(
          `  --${token.name}-text-transform: ${token.$extensions['com.figma'].textCase};`,
        );
      }
      return entries;
    })
    .join('\n');
}

function themeAliases(tokens) {
  const aliases = new Map();

  for (const token of tokens) {
    aliases.set(`--miga-${token.name}`, `var(--${token.name})`);

    const [group, ...parts] = token.path;
    const suffix = parts.join('-');
    const aliasNames = {
      color: `--color-${suffix}`,
      elevation: `--shadow-${token.name}`,
      opacity: `--opacity-${suffix}`,
      radius: `--radius-${suffix}`,
      space: `--spacing-${suffix}`,
    };

    if (token.$type === 'color' && group !== 'color') {
      aliases.set(`--color-${token.name}`, `var(--${token.name})`);
    } else if (aliasNames[group]) {
      aliases.set(aliasNames[group], `var(--${token.name})`);
    } else if (group === 'font') {
      const [kind, ...rest] = parts;
      const names = {
        family: `--font-${rest.join('-')}`,
        'line-height': `--leading-${rest.join('-')}`,
        size: `--text-${rest.join('-')}`,
        weight: `--font-weight-${rest.join('-')}`,
      };
      if (names[kind]) aliases.set(names[kind], `var(--${token.name})`);
    } else if (group === 'layout' && parts[0] === 'breakpoint') {
      aliases.set(`--breakpoint-${parts.slice(1).join('-')}`, formatValue(token.$value));
    } else if (group === 'motion') {
      const [kind, ...rest] = parts;
      if (kind === 'duration') aliases.set(`--duration-${rest.join('-')}`, `var(--${token.name})`);
      if (kind === 'easing') aliases.set(`--ease-${rest.join('-')}`, `var(--${token.name})`);
    } else if (group === 'border' && parts[0] === 'width') {
      aliases.set(`--border-width-${parts.slice(1).join('-')}`, `var(--${token.name})`);
    }
  }

  aliases.set('--default-font-family', 'var(--font-body)');
  aliases.set('--font-sans', 'var(--font-body)');

  return [...aliases]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n');
}

function renderCss(dictionary) {
  const tokens = dictionary.allTokens;
  const semanticTokens = tokens.filter(
    (token) =>
      token.path[0] === 'color' && token.$extensions?.['com.figma']?.modes?.Dark !== undefined,
  );
  const responsiveTokens = tokens.filter(
    (token) =>
      token.$extensions?.['com.figma']?.modes?.Mobile !== undefined &&
      token.$extensions?.['com.figma']?.modes?.Desktop !== undefined,
  );
  const desktopDeclarations = declarations(
    responsiveTokens,
    dictionary,
    (token, resolvedDictionary) => modeValue(token, 'Desktop', resolvedDictionary),
  );
  const desktopExtras = typographyExtraDeclarations(responsiveTokens, dictionary, 'Desktop');
  const darkDeclarations = declarations(semanticTokens, dictionary, (token, resolvedDictionary) =>
    modeValue(token, 'Dark', resolvedDictionary),
  );

  const mobileExtras = typographyExtraDeclarations(tokens, dictionary, 'Mobile');
  const sidenavBreakpoint = tokens.find(
    (token) => token.path.join('.') === 'layout.breakpoint.sidenav',
  )?.$value;
  const responsiveBreakpoint = sidenavBreakpoint ? formatValue(sidenavBreakpoint) : '1024px';

  return `/* Generated by pnpm tokens. Do not edit. */\n\n:root {\n${declarations(tokens, dictionary)}\n${mobileExtras}\n}\n\nhtml[data-theme='dark'] {\n${darkDeclarations}\n}\n\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {\n${darkDeclarations}\n  }\n}\n\n@media (min-width: ${responsiveBreakpoint}) {\n  :root {\n${desktopDeclarations}\n${desktopExtras}\n  }\n}\n\n@theme inline {\n  /* Some aliases intentionally reference semantic variables with the same
     name in @theme; unlayered :root declarations take precedence here. */
${themeAliases(tokens)}
}\n`;
}

async function buildTokens(buildDir) {
  const styleDictionary = new StyleDictionary({
    source: [source],
    platforms: {
      css: {
        buildPath: `${buildDir}/`,
        transformGroup: 'miga/css',
        files: [{ destination: 'tokens.css', format: CSS_FORMAT }],
      },
    },
  });

  styleDictionary.registerFormat({
    name: CSS_FORMAT,
    format: ({ dictionary }) => renderCss(dictionary),
  });

  await styleDictionary.buildAllPlatforms();
}

async function main() {
  if (!isCheck) {
    await buildTokens(outputDir);
    return;
  }

  const temporaryDir = await mkdtemp(join(tmpdir(), 'miga-tokens-'));
  try {
    await buildTokens(temporaryDir);
    const generated = await readFile(join(temporaryDir, 'tokens.css'), 'utf8');
    const committed = await readFile(outputFile, 'utf8');
    if (generated !== committed) {
      throw new Error(
        'Generated tokens.css is out of date. Run pnpm tokens and commit the result.',
      );
    }
  } finally {
    await rm(temporaryDir, { recursive: true, force: true });
  }
}

await main();
