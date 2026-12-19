// How the bubbles are stacked. The one in the middle is big and lifted; the others tuck in behind it, getting
// smaller, lower and fainter the further they are. Every value is a smooth function of the distance, and the
// distance is a fraction while the row glides, so nothing ever jumps.

const SPREAD = 0.78;       // how far apart neighbours sit (fraction of the middle bubble's size). Smaller = more stacked.
const CURVE = 0.6;         // how quickly bubbles shrink and bunch up with distance
const POP = 0.1;           // the bubble in the middle is this much bigger than its natural size
const LIFT_PX = 12;        // ...and sits this much higher
const SINK = 0.2;          // far bubbles sink by this fraction of the middle bubble's size
const MIN_SCALE = 0.26;
const FADE_START = 2.2;    // bubbles are fully visible up to here, then fade out
const FADE_END = 4.6;

/** How far from the middle a bubble can be and still be drawn. */
export const DRAW_DISTANCE = FADE_END + 0.4;

/** 1 for the bubble in the middle, falling to 0 one step away. */
export const focusOf = (distance: number) => Math.max(0, 1 - distance);

function hide(card: HTMLElement): void {
  if (card.dataset.hidden === '1') return;
  card.dataset.hidden = '1';
  card.style.visibility = 'hidden';
  card.style.pointerEvents = 'none';
  card.style.willChange = '';
}

/**
 * Puts one bubble where it belongs. `offset` is how far it is from the middle (negative = left), and `size` is the
 * middle bubble's diameter in pixels. This writes straight to the element, which is much cheaper than asking React
 * to re-render every bubble 60 times a second.
 */
export function placeBubble(card: HTMLElement, offset: number, size: number): void {
  const distance = Math.abs(offset);
  if (distance > DRAW_DISTANCE) return hide(card);

  const focus = focusOf(distance);
  const natural = Math.max(MIN_SCALE, 1 / (1 + CURVE * distance));
  const scale = natural * (1 + POP * focus * focus * (3 - 2 * focus)); // smoothstep: the pop eases in and out
  const x = Math.sign(offset) * size * SPREAD * (Math.log(1 + CURVE * distance) / CURVE);
  const y = size * SINK * (1 - natural) - LIFT_PX * focus;

  const fade = Math.min(1, Math.max(0, (FADE_END - distance) / (FADE_END - FADE_START)));
  const label = Math.min(1, Math.max(0, 1.3 - distance * 1.7)); // only the bubble in the middle shows its name; the rest are tucked behind it

  if (card.dataset.hidden !== '0') {
    card.dataset.hidden = '0';
    card.style.visibility = '';
    card.style.willChange = 'transform, opacity';
  }

  // Cover art is only loaded for bubbles that come near the middle, not for a whole 300-song playlist at once.
  const source = card.dataset.src ?? '';
  if (card.dataset.applied !== source) {
    card.style.setProperty('--art', source ? `url("${source}")` : 'none');
    card.dataset.applied = source;
  }

  card.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
  card.style.opacity = fade.toFixed(3);
  card.style.zIndex = String(1000 - Math.round(distance * 10));
  card.style.setProperty('--focus', focus.toFixed(3));
  card.style.setProperty('--label', label.toFixed(3));
  card.style.pointerEvents = fade > 0.08 ? 'auto' : 'none';
}
