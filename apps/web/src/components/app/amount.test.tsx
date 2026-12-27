// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BigAmount, Km } from './amount';

describe('amounts', () => {
  it('a long amount can continue in a new line after every dot, and stays whole', () => {
    const { container } = render(<Km amount={123_456_789} />);
    expect(container.textContent).toBe('1.234.567,89 KM');
    expect(container.innerHTML).toContain('1.<wbr>234.<wbr>567,89 KM');
  });

  it('the large amount too', () => {
    const { container } = render(<BigAmount amount={123_456_789} fit={56} />);
    expect(container.textContent).toBe('1.234.567,89 KM');
    expect(container.querySelectorAll('wbr')).toHaveLength(2);
  });
});
