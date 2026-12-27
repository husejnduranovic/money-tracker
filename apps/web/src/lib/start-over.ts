/** Loads the page again, so that nothing stays in memory. In its own file because a test can't replace a reload. */
export function startOver(): void {
  window.location.reload();
}
