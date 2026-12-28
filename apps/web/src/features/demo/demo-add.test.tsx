// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { bs } from '@/text/bs';
import { DemoAdd } from './demo-add';
import { DemoProvider, useDemo } from './demo-provider';

vi.mock('next/navigation', () => import('@/test/fake-navigation'));

function Other() {
  const { openSpace } = useDemo();
  return <button onClick={() => openSpace('dvoje')}>otvori Kuću</button>;
}

describe('the demo', () => {
  it('the message after saving stays in the space where it was saved', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    render(
      <DemoProvider>
        <DemoAdd />
        <Other />
      </DemoProvider>,
    );
    fireEvent.click(await screen.findByRole('button', { name: bs.common.save }));
    const title = await screen.findByText(bs.add.monthNow(bs.spaces.private));
    const total = () => title.parentElement?.querySelector('.sr-only')?.textContent;
    const before = total();
    expect(before).toMatch(/\d,\d\d KM$/);
    fireEvent.click(screen.getByText('otvori Kuću'));
    expect(screen.getByText(bs.add.monthNow(bs.spaces.private))).toBeTruthy();
    expect(total()).toBe(before);
    expect(fetch).not.toHaveBeenCalled(); // the demo never calls the API
  });

  it('adds an expense for the chosen day, and nothing is sent', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    window.history.replaceState(null, '', '/demo/dodaj?datum=2026-12-21');
    render(
      <DemoProvider>
        <DemoAdd />
      </DemoProvider>,
    );
    expect((await screen.findByLabelText<HTMLInputElement>(bs.expenses.date)).value).toBe('21.12.2026.');
    fireEvent.change(screen.getByLabelText(bs.expenses.item), { target: { value: 'Burek' } });
    fireEvent.click(screen.getByRole('button', { name: bs.common.save })); // the amount is missing
    expect(screen.getByLabelText<HTMLInputElement>(bs.expenses.item).value).toBe('Burek');
    expect(screen.queryByText(bs.add.monthNow(bs.spaces.private))).toBeNull();
    fireEvent.change(screen.getByLabelText(bs.expenses.amount), { target: { value: '6' } });
    fireEvent.click(screen.getByLabelText(bs.expenses.category));
    const food = await screen.findByRole('option', { name: bs.categories.food });
    fireEvent.pointerDown(food);
    fireEvent.click(food);
    fireEvent.click(screen.getByRole('button', { name: bs.common.save }));
    expect(await screen.findByText(bs.add.monthNow(bs.spaces.private))).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });
});
