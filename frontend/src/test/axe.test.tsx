import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoAccessibilityViolations } from './axe';

describe('expectNoAccessibilityViolations', () => {
  it('passes for accessible markup', async () => {
    const { container } = render(
      <form>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" />
        <button type="submit">Send</button>
      </form>,
    );

    await expectNoAccessibilityViolations(container);
  });

  it('fails and names each problem with the element that has it', async () => {
    const { container } = render(
      <div>
        <button type="button" />
        <input type="text" />
      </div>,
    );

    const check = expectNoAccessibilityViolations(container);

    await expect(check).rejects.toThrow(/button-name/);
    await expect(check).rejects.toThrow(/label: Form elements must have labels/);
    await expect(check).rejects.toThrow('<input type="text">');
  });
});
