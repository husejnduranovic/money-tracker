// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { bs } from '@/text/bs';
import { DemoAdd } from './demo-add';
import { DemoProvider, useDemo } from './demo-provider';

vi.mock('next/navigation', () => ({ usePathname: () => '/demo/dodaj' }));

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
});
