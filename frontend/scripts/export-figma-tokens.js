/* global figma, console */
// Exports the variables and styles of "Miga · Design System" as one DTCG JSON
// (ADR 0015). It runs inside Figma, with the Plugin API, not in Node: paste it
// into a plugin that runs scripts (for example Scripter) with the design system
// file open, then copy the printed JSON into
// frontend/src/styles/tokens/tokens.json and open a pull request.

const EXCLUDED_COLLECTIONS = ['Icon']; // icons use currentColor in code
const EXCLUDED_PREFIXES = ['color/icon/']; // same reason

const WEIGHTS = {
  Regular: 'regular',
  Medium: 'medium',
  SemiBold: 'semibold',
  Bold: 'bold',
  Black: 'black',
};

const round = (n) => Math.round(n * 10000) / 10000;

// Figma shows and edits colours as hex, so the components come from the hex
// value (8 bits per channel). Alpha keeps Figma's own value (0.08, not 20/255).
function color(c) {
  const bytes = [c.r, c.g, c.b].map((x) => Math.round(x * 255));
  const value = { colorSpace: 'srgb', components: bytes.map((b) => round(b / 255)) };
  if (c.a !== undefined && c.a < 1) value.alpha = round(c.a);
  value.hex = '#' + bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  return value;
}

const ref = (name) => '{' + name.split('/').join('.') + '}';
const px = (value) => ({ value, unit: 'px' });

// The DTCG type of a variable, from its Figma type and its name.
function typeOf(variable, collection) {
  if (variable.resolvedType === 'COLOR') return 'color';
  if (variable.resolvedType === 'STRING') {
    if (variable.name.startsWith('font/family/')) return 'fontFamily';
    if (variable.name.startsWith('motion/easing/')) return 'cubicBezier';
    return 'string';
  }
  if (variable.name.startsWith('font/weight/')) return 'fontWeight';
  if (variable.name.startsWith('motion/duration/')) return 'duration';
  if (collection === 'Opacity' || variable.name.endsWith('/columns')) return 'number';
  return 'dimension';
}

async function valueOf(raw, type) {
  if (raw && raw.type === 'VARIABLE_ALIAS') {
    const target = await figma.variables.getVariableByIdAsync(raw.id);
    return ref(target.name);
  }
  switch (type) {
    case 'color':
      return color(raw);
    case 'dimension':
      return px(raw);
    case 'duration':
      return { value: raw, unit: 'ms' };
    case 'cubicBezier':
      return raw
        .replace(/^cubic-bezier\(|\)$/g, '')
        .split(',')
        .map(Number);
    default:
      return raw;
  }
}

function put(root, path, token) {
  let node = root;
  for (const key of path.slice(0, -1)) {
    if (!node[key]) node[key] = {};
    node = node[key];
  }
  node[path[path.length - 1]] = token;
}

async function exportTokens() {
  const tokens = {
    $description: 'Miga · Design System, exported from Figma. Do not edit by hand (ADR 0015).',
  };

  for (const collection of await figma.variables.getLocalVariableCollectionsAsync()) {
    if (EXCLUDED_COLLECTIONS.includes(collection.name)) continue;
    for (const id of collection.variableIds) {
      const variable = await figma.variables.getVariableByIdAsync(id);
      if (EXCLUDED_PREFIXES.some((prefix) => variable.name.startsWith(prefix))) continue;
      const $type = typeOf(variable, collection.name);
      const modes = {};
      for (const mode of collection.modes) {
        modes[mode.name] = await valueOf(variable.valuesByMode[mode.modeId], $type);
      }
      const token = { $type, $value: modes[collection.modes[0].name] };
      if (variable.description) token.$description = variable.description;
      token.$extensions = { 'com.figma': { collection: collection.name } };
      if (collection.modes.length > 1) token.$extensions['com.figma'].modes = modes;
      put(tokens, variable.name.split('/'), token);
    }
  }

  // Effect styles: "Elevation/1 · Raised" becomes elevation.1.
  for (const style of await figma.getLocalEffectStylesAsync()) {
    const [group, rest] = style.name.split('/');
    const key = rest.split(' · ')[0];
    const layers = style.effects
      .filter((effect) => effect.type === 'DROP_SHADOW' || effect.type === 'INNER_SHADOW')
      .map((effect) => ({
        color: color(effect.color),
        offsetX: px(effect.offset.x),
        offsetY: px(effect.offset.y),
        blur: px(effect.radius),
        spread: px(effect.spread ?? 0),
        ...(effect.type === 'INNER_SHADOW' ? { inset: true } : {}),
      }));
    const token = { $type: 'shadow', $value: layers };
    if (style.description) token.$description = style.description;
    put(tokens, [group.toLowerCase(), key], token);
  }

  // Text styles: "Heading/1" becomes typography.heading.1. Size, line height
  // and family point to the variables, so they follow the Mobile and Desktop modes.
  for (const style of await figma.getLocalTextStylesAsync()) {
    const bound = {};
    for (const [field, alias] of Object.entries(style.boundVariables ?? {})) {
      bound[field] = ref((await figma.variables.getVariableByIdAsync(alias.id)).name);
    }
    const value = {
      fontFamily: bound.fontFamily ?? style.fontName.family,
      fontSize: bound.fontSize ?? px(style.fontSize),
      fontWeight: ref('font/weight/' + WEIGHTS[style.fontName.style]),
      lineHeight: bound.lineHeight ?? px(style.lineHeight.value),
      letterSpacing:
        style.letterSpacing.unit === 'PERCENT'
          ? { value: round(style.letterSpacing.value / 100), unit: 'em' }
          : px(style.letterSpacing.value),
    };
    const token = { $type: 'typography', $value: value };
    if (style.textCase === 'UPPER') token.$extensions = { 'com.figma': { textCase: 'uppercase' } };
    put(tokens, ['typography', ...style.name.toLowerCase().split('/')], token);
  }

  return JSON.stringify(tokens, null, 2) + '\n';
}

exportTokens().then((json) => console.log(json));
