import type { FlyoutPosition } from './types';

// The window is the panel plus a transparent margin that holds its shadow. styles.css uses the same margin (--room).
export const FLYOUT_ROOM = 14;
export const FLYOUT_WIDTH = 400;
export const FLYOUT_HEIGHT = 660;

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Where the flyout window goes: against the chosen corner of the screen's work area (the part the taskbar
 * does not cover). On a short screen it gets shorter instead of running off it.
 */
export function computeFlyoutBounds(workArea: Rect, position: FlyoutPosition): Rect {
  const width = Math.min(FLYOUT_WIDTH, workArea.width);
  const height = Math.min(FLYOUT_HEIGHT, workArea.height);
  const x = position.endsWith('left') ? workArea.x : workArea.x + workArea.width - width;
  const y = position.startsWith('top') ? workArea.y : workArea.y + workArea.height - height;
  return { x, y, width, height };
}
