/**
 * Google refuses login in browsers built into other apps, such as Viber or Instagram.
 * Returns which phone it is, so we can say where to open the page, or null in a normal browser.
 */
export function detectInAppBrowser(userAgent: string): 'ios' | 'android' | null {
  const ios = /iPhone|iPad|iPod/.test(userAgent);
  const android = /Android/.test(userAgent);
  if (!ios && !android) return null;
  const knownApp = /Viber|Instagram|FBAN|FBAV|FB_IAB|Messenger|WhatsApp|TikTok|musical_ly|Snapchat|Line\//.test(
    userAgent,
  );
  // Browsers built into apps: Android marks them with "; wv", and on iPhone "Safari/" is missing.
  const embedded = android ? /; wv\)/.test(userAgent) : !/Safari\//.test(userAgent);
  if (!knownApp && !embedded) return null;
  return ios ? 'ios' : 'android';
}
