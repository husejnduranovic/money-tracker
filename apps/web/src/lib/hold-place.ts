let letGo: (() => void) | null = null;

/**
 * Keeps what was just tapped in its place on the screen while the page above it changes, for example when a tap on a
 * month loads other numbers. It ends as soon as the person scrolls, taps or types, and after three seconds at the latest.
 */
export function holdPlace(element: Element) {
  letGo?.();
  if (typeof ResizeObserver !== 'function' || element.closest('.sheet')) return; // a panel doesn't move with the page
  const { top } = element.getBoundingClientRect();
  const observer = new ResizeObserver(() => {
    const moved = element.isConnected ? element.getBoundingClientRect().top - top : 0;
    if (Math.abs(moved) >= 1) window.scrollBy({ top: moved, behavior: 'instant' });
  });
  observer.observe(document.body);
  const events = ['wheel', 'touchmove', 'pointerdown', 'keydown'];
  const timer = setTimeout(() => letGo?.(), 3000);
  letGo = () => {
    letGo = null;
    observer.disconnect();
    clearTimeout(timer);
    events.forEach((name) => window.removeEventListener(name, letGoNow));
  };
  const letGoNow = () => letGo?.();
  events.forEach((name) => window.addEventListener(name, letGoNow, { passive: true }));
}
