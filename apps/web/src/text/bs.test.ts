import { expect, it } from 'vitest';
import { csvText } from '../../../api/src/text/bs';
import { bs } from './bs';

it('uses the same category, currency and space names on screen and in the CSV export', () => {
  expect(csvText.categories).toEqual(bs.categories);
  expect(csvText.currencies).toEqual(bs.expenses.currencies);
  expect(csvText.privateSpace).toBe(bs.spaces.private);
});
