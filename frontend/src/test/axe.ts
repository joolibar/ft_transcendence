import axe from 'axe-core';

// The WCAG 2.1 A and AA rules, the level the project commits to.
const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/**
 * Runs axe on what a test rendered and fails with a readable list of the
 * accessibility problems it finds.
 *
 * Colour contrast is turned off: jsdom does not paint, so axe cannot measure
 * it. Contrast is covered by the design tokens (see docs/guides/testing.md).
 */
export async function expectNoAccessibilityViolations(container: Element): Promise<void> {
  const results = await axe.run(container, {
    runOnly: { type: 'tag', values: wcagTags },
    rules: { 'color-contrast': { enabled: false } },
  });

  if (results.violations.length === 0) {
    return;
  }

  const report = results.violations
    .map((violation) => {
      const nodes = violation.nodes.map((node) => `    ${node.html}`).join('\n');
      return `- ${violation.id}: ${violation.help}\n  ${violation.helpUrl}\n${nodes}`;
    })
    .join('\n');
  throw new Error(`Accessibility problems found by axe:\n${report}`);
}
