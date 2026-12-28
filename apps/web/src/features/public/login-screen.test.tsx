// @vitest-environment jsdom
import type { LoginProblem } from '@money-tracker/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { site } from '@/text/bs';
import { LoginScreen } from './login-screen';

vi.mock('next/navigation', () => import('@/test/fake-navigation'));
beforeEach(() => vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })));
afterEach(cleanup);

it('somebody who is not on the list learns that, and is not told to try again', () => {
  render(<LoginScreen problem={'nije-na-spisku' satisfies LoginProblem} />);
  const message = screen.getByRole('alert').textContent;
  expect(message).toContain('nema pristup');
  expect(message).not.toContain('Pokušaj ponovo');
});

it('an unknown reason in the address shows only our own general text', () => {
  render(<LoginScreen problem="<b>zlo</b>" />);
  expect(screen.getByRole('alert').textContent).toContain(site.login.problems.greska);
});
