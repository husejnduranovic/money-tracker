/**
 * Adds the dots while a date is typed: "27" becomes "27.", and "27.12" becomes "27.12.". So a phone keyboard with
 * only digits is enough. Nothing is added while deleting, and dots that were typed too aren't doubled.
 */
export function withDots(before: string, after: string): string {
  const text = after.replace(/[^\d.\s]/g, '').replace(/\.{2,}/g, '.');
  if (after.length <= before.length || !after.startsWith(before)) return text;
  return /^\d{2}$|^\d{1,2}\.\s*\d{2}$/.test(text) ? `${text}.` : text;
}
