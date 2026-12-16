import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CORE_MAQAMS, THEME_FAMILY_NAMES } from '../src/components/Maqam';
import { ThemeSwitcher } from '../src';

afterEach(() => {
  cleanup();
  try {
    window.localStorage.removeItem('persiana-theme');
  } catch {
    /* ignore */
  }
  const el = document.documentElement;
  el.removeAttribute('data-maqam');
  el.removeAttribute('data-mode');
  el.removeAttribute('data-maqam-scope');
});

describe('ThemeSwitcher — complete Haft-Eghlim palette', () => {
  it('lists every art family and base maqam in two named groups', async () => {
    render(<ThemeSwitcher locale="fa" pageTheme="dark" />);
    fireEvent.click(screen.getByRole('button', { expanded: false }));
    const dialog = await screen.findByRole('dialog');
    const families = within(dialog).getByRole('group', { name: 'خانواده‌های هنری' });
    const core = within(dialog).getByRole('group', { name: 'مقام‌های پایه' });
    expect(within(families).getAllByRole('button')).toHaveLength(THEME_FAMILY_NAMES.length);
    expect(within(core).getAllByRole('button')).toHaveLength(CORE_MAQAMS.length);
  });

  it('applies a base maqam globally and saves it', async () => {
    render(<ThemeSwitcher locale="fa" pageTheme="dark" />);
    fireEvent.click(screen.getByRole('button', { expanded: false }));
    const dialog = await screen.findByRole('dialog');
    const core = within(dialog).getByRole('group', { name: 'مقام‌های پایه' });
    fireEvent.click(within(core).getByRole('button', { name: 'شب لاجوردی' }));
    expect(document.documentElement.getAttribute('data-maqam')).toBe('lapis-night');
    expect(document.documentElement.getAttribute('data-maqam-scope')).toBe('user');
    expect(JSON.parse(window.localStorage.getItem('persiana-theme') as string)).toEqual({
      maqam: 'lapis-night',
      mode: 'cinematic',
    });
  });
});
