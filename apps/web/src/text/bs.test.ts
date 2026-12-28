import { describe, expect, it } from 'vitest';
import { csvText } from '../../../api/src/text/bs';
import { bs, legal, site } from './bs';

it('uses the same category, currency and space names on screen and in the CSV export', () => {
  expect(csvText.categories).toEqual(bs.categories);
  expect(csvText.currencies).toEqual(bs.expenses.currencies);
  expect(csvText.privateSpace).toBe(bs.spaces.private);
});

describe('who speaks in the app', () => {
  /** Every text, also the ones inside functions. */
  const texts = (value: unknown): string[] => (typeof value === 'string' ? [value] : typeof value === 'function' ? [String(value)] : value && typeof value === 'object' ? Object.values(value).flatMap(texts) : []);
  const { privacy, ...otherLegal } = legal;
  const { how, ...otherPages } = site;

  it('is the app itself: no text names an AI, a model or the firm that makes it', () => {
    const all = texts([bs, how, otherPages, otherLegal]);
    expect(all.length).toBeGreaterThan(500);
    expect(all.filter((text) => /claude|anthropic|haiku|sonnet|opus|gpt|jezičk\w* model|model\w* umjetn/i.test(text))).toEqual([]);
    expect(texts([bs, otherPages, otherLegal]).filter((text) => /umjetn\w* inteligenc|\bAI\b/i.test(text))).toEqual([]);
  });

  it('but Privatnost says honestly who reads the sentences, and Kako radi that AI helps', () => {
    expect(texts(privacy.short).some((text) => text.includes('Anthropic'))).toBe(true);
    expect(texts(privacy.sections).filter((text) => text.includes('Anthropic')).length).toBeGreaterThanOrEqual(3);
    expect(texts(how).some((text) => /umjetna inteligencija/i.test(text))).toBe(true);
  });
});
