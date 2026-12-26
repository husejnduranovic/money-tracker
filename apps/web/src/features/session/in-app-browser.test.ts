import { describe, expect, it } from 'vitest';
import { detectInAppBrowser } from './in-app-browser';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9';
const CHROME = 'AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36';

describe('detectInAppBrowser', () => {
  it.each([
    ['Instagram on iPhone', `${IPHONE} Mobile/15E148 Instagram 390.0.0.0`, 'ios'],
    ['Facebook on iPhone', `${IPHONE} Mobile/15E148 [FBAN/FBIOS;FBAV/500.0]`, 'ios'],
    ['an unknown app on iPhone', `${IPHONE} Mobile/15E148`, 'ios'],
    ['an unknown app on Android', `${ANDROID}; wv) ${CHROME}`, 'android'],
    ['Viber on Android', `${ANDROID}) ${CHROME} Viber/25.1`, 'android'],
  ])('recognises %s', (_name, userAgent, expected) => {
    expect(detectInAppBrowser(userAgent)).toBe(expected);
  });

  it.each([
    ['Safari on iPhone', `${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`],
    ['Chrome on iPhone', `${IPHONE} CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`],
    ['Chrome on Android', `${ANDROID}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36`],
    ['Chrome on Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'],
  ])('leaves %s alone', (_name, userAgent) => {
    expect(detectInAppBrowser(userAgent)).toBeNull();
  });
});
