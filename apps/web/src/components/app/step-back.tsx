'use client';

import { useEffect } from 'react';

/**
 * While a panel, a menu or a question is open, the page behind it moves back a little (".stage" in theme.css). It must
 * shrink towards a point that is on the screen, not towards the middle of a long page. On a phone that is the middle
 * of the screen. On a computer it is the thing that was pressed, so the menu under it stays exactly in its place.
 */
export function StepBack() {
  useEffect(() => {
    const remember = ({ target }: Event) => {
      const stage = document.querySelector<HTMLElement>('.stage');
      if (!stage || !(target instanceof Element) || !stage.contains(target)) return;
      const page = stage.getBoundingClientRect();
      const pressed = target.getBoundingClientRect();
      const phone = window.innerWidth < 640;
      const x = phone ? window.innerWidth / 2 : pressed.left + pressed.width / 2;
      const y = phone ? window.innerHeight / 2 : pressed.top + pressed.height / 2;
      stage.style.setProperty('--from', `${Math.round(x - page.left)}px ${Math.round(y - page.top)}px`);
    };
    document.addEventListener('pointerdown', remember, { capture: true, passive: true });
    document.addEventListener('keydown', remember, { capture: true, passive: true });
    return () => {
      document.removeEventListener('pointerdown', remember, { capture: true });
      document.removeEventListener('keydown', remember, { capture: true });
    };
  }, []);
  return null;
}
