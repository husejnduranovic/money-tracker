// @vitest-environment jsdom
import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CountingAmount } from './counting-amount';

const still = window.matchMedia;
afterEach(() => {
  window.matchMedia = still;
  vi.unstubAllGlobals();
});

describe('a number that counts up', () => {
  it('gives a screen reader only the final amount, and ends on it', () => {
    window.matchMedia = ((query: string) => ({ matches: false, media: query })) as unknown as typeof window.matchMedia;
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const { container } = render(<CountingAmount amount={286_916} fit={40} />);
    const heard = () => {
      const copy = container.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('[aria-hidden]').forEach((part) => part.remove());
      return copy.textContent;
    };
    const seen = () => container.querySelector('[aria-hidden]:not(.invisible)')?.textContent;
    expect(heard()).toBe('2.869,16 KM');
    expect(seen()).not.toContain('2.869');
    act(() => frames.at(-1)!(performance.now() + 5000));
    expect(container.textContent).toContain('2.869');
    expect(container.querySelector('.invisible')).toBeNull();
  });

  it('is simply there when people turned movement off', () => {
    const { container } = render(<CountingAmount amount={286_916} fit={40} />);
    expect(container.textContent).toContain('2.869');
    expect(container.querySelector('.invisible')).toBeNull();
  });
});
