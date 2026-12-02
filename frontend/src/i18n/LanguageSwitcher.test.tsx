import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from './index';
import { expectNoAccessibilityViolations } from '../test/axe';
import { LanguageSwitcher } from './LanguageSwitcher';

describe('LanguageSwitcher', () => {
  beforeEach(async () => {
    localStorage.clear();
    await i18n.changeLanguage('es');
  });

  it('shows the current language', () => {
    render(<LanguageSwitcher />);
    expect(screen.getByLabelText('Idioma')).toHaveValue('es');
  });

  it('has no accessibility problems', async () => {
    const { container } = render(<LanguageSwitcher />);

    await expectNoAccessibilityViolations(container);
  });

  it('changes and stores a valid language', () => {
    render(<LanguageSwitcher />);

    fireEvent.change(screen.getByLabelText('Idioma'), {
      target: { value: 'ca' },
    });

    expect(i18n.resolvedLanguage).toBe('ca');
    expect(localStorage.getItem('miga-language')).toBe('ca');
  });

  it('restores a saved language', async () => {
    localStorage.setItem('miga-language', 'en');
    await i18n.changeLanguage('en');

    render(<LanguageSwitcher />);

    expect(screen.getByLabelText('Language')).toHaveValue('en');
  });

  it('ignores an invalid language', async () => {
    await i18n.changeLanguage('es');
    render(<LanguageSwitcher />);

    fireEvent.change(screen.getByLabelText('Idioma'), {
      target: { value: 'fr' },
    });

    expect(i18n.resolvedLanguage).toBe('es');
  });
});
