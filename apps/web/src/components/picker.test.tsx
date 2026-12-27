// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Picker } from './picker';

it('has its label, shows the chosen option and marks it in the list', async () => {
  render(
    <>
      <label htmlFor="colour">Boja</label>
      <Picker id="colour" title="Boja" value="b" options={[{ value: 'a', label: 'Plava' }, { value: 'b', label: 'Zelena' }]} onChange={vi.fn()} />
    </>,
  );
  const field = screen.getByLabelText('Boja');
  expect(field.textContent).toContain('Zelena');
  field.focus();
  fireEvent.keyDown(field, { key: 'ArrowDown' });
  const chosen = await screen.findByRole('option', { name: 'Zelena' });
  expect(chosen.getAttribute('aria-selected')).toBe('true');
  expect(screen.getByRole('option', { name: 'Plava' }).getAttribute('aria-selected')).toBe('false');
});
