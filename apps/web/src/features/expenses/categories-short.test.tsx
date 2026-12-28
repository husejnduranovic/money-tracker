// @vitest-environment jsdom
import { categorySchema } from '@money-tracker/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CategoryRing } from '@/components/app/rings';
import { DemoExpenses } from '@/features/demo/demo-expenses';
import { DemoProvider } from '@/features/demo/demo-provider';
import { bs } from '@/text/bs';

vi.mock('next/navigation', () => import('@/test/fake-navigation'));
beforeEach(() => vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })));
afterEach(cleanup);

const ring = (count: number) =>
  render(<CategoryRing categories={categorySchema.options.slice(0, count).map((category, index) => ({ category, amount: 100 * (count - index) }))} hrefOf={(category) => `/troskovi/${category}`} restHref="/troskovi" />).container;

it('the ring has the five largest categories, and the rest as one piece with their sum', () => {
  const nine = ring(9);
  // 900 + 800 + 700 + 600 + 500, and 400 + 300 + 200 + 100 of 4500
  const label = nine.querySelector('[role="img"]')!.getAttribute('aria-label')!;
  expect(label).toMatch(new RegExp(`${bs.home.rest} 22 %$`));
  expect(label.split(', ')).toHaveLength(6);
  expect([...nine.querySelectorAll('a')].map((link) => link.getAttribute('href')).filter((href) => href === '/troskovi')).toHaveLength(1);
});

it('one category more than five keeps its own name', () => {
  expect(ring(6).querySelector('[role="img"]')!.getAttribute('aria-label')).not.toContain(bs.home.rest);
});

it('on a phone Troškovi begins with four categories, and "Prikaži sve" shows the others and stays in the address', () => {
  window.history.replaceState(null, '', '/demo/troskovi');
  render(<DemoProvider><DemoExpenses /></DemoProvider>);
  const cards = () => [...document.querySelectorAll('a[aria-describedby^="k-"]')].map((card) => card.closest('li')!);
  const hidden = () => cards().filter((card) => card.className.split(' ').includes('hidden')).length;
  const all = cards().length;
  expect(hidden()).toBe(all - 4);
  fireEvent.click(screen.getByRole('button', { name: bs.expenses.showAll(all) }));
  expect(hidden()).toBe(0);
  expect(window.location.search).toContain('kategorije=sve');
  expect(screen.queryByRole('button', { name: bs.expenses.showAll(all) })).toBeNull();
});
