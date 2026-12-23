import { spawnSync } from 'node:child_process';
/* eslint-disable no-restricted-syntax -- This test verifies generated literal token values. */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const frontendDir = join(dirname(fileURLToPath(import.meta.url)), '../../..');

describe('design tokens', () => {
  it('keeps the generated CSS in sync with the DTCG JSON', () => {
    const result = spawnSync(process.execPath, ['scripts/build-tokens.mjs', '--check'], {
      cwd: frontendDir,
      encoding: 'utf8',
    });

    expect(result.status, result.stderr || result.stdout).toBe(0);
  });

  it('exports modes, responsive type, opacity, shadows and the Tailwind theme', () => {
    const css = readFileSync(join(frontendDir, 'src/styles/tokens/tokens.css'), 'utf8');

    expect(css).toContain('--opacity-disabled: 0.4;');
    expect(css).toContain('--elevation-1:');
    expect(css).toContain('--color-state-hover: rgba(255, 255, 255, 0.08);');
    expect(css).not.toContain('[object Object]');
    expect(css).toContain("html[data-theme='dark']");
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain('@media (min-width: 1024px)');
    expect(css).toContain('--default-font-family: var(--font-body);');
    expect(css).toContain('--font-sans: var(--font-body);');
    expect(css).toContain('--font-family-body: Figtree, system-ui, sans-serif;');
    expect(css).toContain('--font-family-display: Fraunces, Georgia, serif;');
    expect(css).toContain('@theme inline');
  });

  it('loads both typefaces from the app origin', () => {
    const css = readFileSync(join(frontendDir, 'src/styles/global.css'), 'utf8');

    expect(css).toContain("font-family: 'Fraunces'");
    expect(css).toContain("font-family: 'Figtree'");
    expect(css).toContain('@fontsource-variable/fraunces/files/');
    expect(css).toContain('@fontsource-variable/figtree/files/');
    expect(css).not.toMatch(/@font-face[^}]*url\(['"]?https?:\/\//);
  });
});
