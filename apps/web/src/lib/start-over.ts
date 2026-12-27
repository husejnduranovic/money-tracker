/**
 * Hides the page and loads it again, so that nothing stays in memory. Hidden first, because on a slow connection the
 * old page would stay visible until the new one arrives. In its own file because a test can't replace a reload.
 */
export function startOver(): void {
  document.body.hidden = true;
  window.location.reload();
}
