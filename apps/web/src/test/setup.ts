import { afterEach } from 'vitest';

// Only for tests that draw something. They start with "@vitest-environment jsdom".
if (typeof window !== 'undefined') {
  const { cleanup } = await import('@testing-library/react');
  const { mutate } = await import('swr');
  // Movement is off, so nothing has to be waited for. jsdom has no layout, so it can't scroll.
  window.matchMedia = ((query: string) => ({ matches: query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  Element.prototype.scrollIntoView ??= () => {};
  afterEach(async () => {
    cleanup();
    // Loaded data never reaches the next test. "revalidate" also forgets requests that SWR would otherwise share for 2 seconds.
    await mutate(() => true, undefined, { revalidate: true });
  });
}
