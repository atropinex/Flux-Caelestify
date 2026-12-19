import { useEffect, useRef, type RefObject } from 'react';

const STEP_PX = 50;        // how far the wheel must turn for one step. A mouse notch is about 100.
const MIN_STEP_MS = 70;    // never faster than this, so trackpad inertia cannot fling through the list
const IDLE_RESET_MS = 250; // a pause this long forgets a half-finished turn

/**
 * Turns the mouse wheel (or a trackpad swipe) over an element into whole steps, -1 or +1.
 * A trackpad sends dozens of tiny wheel events per swipe. They are added up into whole steps, and steps are limited
 * in speed, so the bubbles move one deliberate step at a time instead of jittering.
 */
export function useWheelSteps(target: RefObject<HTMLElement>, onStep: (step: number) => void) {
  const latest = useRef(onStep);
  latest.current = onStep;

  useEffect(() => {
    const element = target.current;
    if (!element) return;

    let total = 0;
    let lastEventAt = 0;
    let lastStepAt = 0;

    const handleWheel = (event: WheelEvent) => {
      const raw = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (!raw) return;
      event.preventDefault();
      // Some mice report lines or pages instead of pixels.
      const pixels = event.deltaMode === 1 ? raw * 33 : event.deltaMode === 2 ? raw * 400 : raw;

      const now = performance.now();
      if (now - lastEventAt > IDLE_RESET_MS) total = 0;
      lastEventAt = now;

      total += pixels;
      if (Math.abs(total) < STEP_PX) return;

      const direction = Math.sign(total);
      total = 0;
      if (now - lastStepAt < MIN_STEP_MS) return;
      lastStepAt = now;
      latest.current(direction);
    };

    element.addEventListener('wheel', handleWheel, { passive: false });
    return () => element.removeEventListener('wheel', handleWheel);
  }, [target]);
}
