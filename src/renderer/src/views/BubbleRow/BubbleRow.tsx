import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { useWheelSteps } from '../../controllers/useWheelSteps';
import { BubbleCard } from './BubbleCard';
import { placeBubble } from './bubbleLayout';
import './BubbleRow.css';

export interface BubbleItem {
  key: string;
  imageUrl?: string;
  label: string;
  isPlaying?: boolean;
}

interface Props {
  items: BubbleItem[];
  selectedIndex: number;
  listKey?: string;    // when this changes, all bubbles are replaced and animate in
  isLoading?: boolean; // dims the current bubbles while the next list is on its way
  onSelect: (index: number) => void;
  wheelTarget?: React.RefObject<HTMLElement>; // listen for the wheel on this element instead of the row (a bigger area)
  onActivate: (index: number) => void; // clicking the bubble that is already in the middle
}

// The row is driven by a spring: the position is pulled toward the selected bubble and settles with a very small
// overshoot, which is what makes the bubble in the middle feel like it pops into place.
const STIFFNESS = 240;
const DAMPING = 25;
const MAX_FRAME_S = 1 / 30;  // a long frame (a busy moment) must not make the spring blow up
const REST_DISTANCE = 0.0015;
const SNAP_WINDOW_MS = 150;  // right after a new list arrives, jump instead of gliding

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A row of round bubbles with one in the middle. Scroll, use the arrow keys, or click a bubble to bring it to the
 * middle; click the one in the middle to use it.
 *
 * The row keeps ONE number, its position, and moves it with a spring every frame. Each frame only touches the few
 * bubbles in view. Many quick wheel ticks just change the target, so they never make bubbles stutter or restart.
 */
export function BubbleRow({ items, selectedIndex, listKey = 'static', isLoading = false, wheelTarget, onSelect, onActivate }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const position = useRef(selectedIndex); // where the row is right now (can be a fraction)
  const velocity = useRef(0);
  const target = useRef(selectedIndex);   // where it is heading
  const frame = useRef(0);
  const lastTime = useRef(0);
  const snapUntil = useRef(0);
  const size = useRef(120);               // the middle bubble's diameter, read from the CSS

  // The newest props, so handlers can stay the same function and bubbles are not re-rendered for them.
  const latest = useRef({ selectedIndex, count: items.length, onSelect, onActivate });
  latest.current = { selectedIndex, count: items.length, onSelect, onActivate };

  // Bubbles appear starting from the middle of a new list.
  const entrance = useRef({ key: listKey, center: selectedIndex });
  if (entrance.current.key !== listKey) entrance.current = { key: listKey, center: selectedIndex };

  const register = useCallback((index: number, element: HTMLDivElement | null) => {
    cards.current[index] = element;
  }, []);

  // First click selects a bubble, clicking the selected one uses it.
  const handleClick = useCallback((index: number) => {
    const current = latest.current;
    if (index === current.selectedIndex) current.onActivate(index);
    else current.onSelect(index);
  }, []);

  useWheelSteps(wheelTarget ?? root, (step) => {
    const { selectedIndex: current, count, onSelect: select } = latest.current;
    select(Math.max(0, Math.min(count - 1, current + step)));
  });

  const paint = useCallback(() => {
    const list = cards.current;
    for (let index = 0; index < list.length; index++) {
      const card = list[index];
      if (card) placeBubble(card, index - position.current, size.current);
    }
  }, []);

  const step = useCallback(
    (time: number) => {
      const seconds = Math.min(MAX_FRAME_S, (time - lastTime.current) / 1000 || 0.016);
      lastTime.current = time;

      // Small fixed sub-steps keep the spring stable whatever the frame rate is.
      const steps = Math.max(1, Math.ceil(seconds / 0.008));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        const force = STIFFNESS * (target.current - position.current) - DAMPING * velocity.current;
        velocity.current += force * dt;
        position.current += velocity.current * dt;
      }

      if (Math.abs(target.current - position.current) < REST_DISTANCE && Math.abs(velocity.current) < 0.01) {
        position.current = target.current;
        velocity.current = 0;
        frame.current = 0;
        paint();
        return;
      }
      paint();
      frame.current = requestAnimationFrame(step);
    },
    [paint]
  );

  // When the list slides (a new song is added at one end and one dropped at the other) the selected bubble keeps its
  // place on screen: shift the position by the same amount, so nothing jumps.
  const lastSelected = useRef<{ key: string | undefined; index: number }>({ key: items[selectedIndex]?.key, index: selectedIndex });
  useLayoutEffect(() => {
    const { key, index } = lastSelected.current;
    const moved = key === undefined ? -1 : items.findIndex((item) => item.key === key);
    if (moved >= 0 && moved !== index && entrance.current.key === listKey) {
      position.current += moved - index;
    }
    // Whatever moved the position, make sure the spring is running so the row always ends up on the selected bubble
    // (otherwise a shifted row could stay stuck off-centre, with the neighbours piled up on one side).
    target.current = selectedIndex;
    if (Math.abs(target.current - position.current) > REST_DISTANCE && !frame.current && entrance.current.key === listKey) {
      if (prefersReducedMotion()) position.current = selectedIndex;
      else { lastTime.current = performance.now(); frame.current = requestAnimationFrame(step); }
    }
    lastSelected.current = { key: items[selectedIndex]?.key, index: selectedIndex };
  }, [items, selectedIndex, listKey, step]);

  // A new list: place the bubbles straight away, with no glide across the new songs.
  useLayoutEffect(() => {
    position.current = target.current = latest.current.selectedIndex;
    velocity.current = 0;
    snapUntil.current = performance.now() + SNAP_WINDOW_MS;
    const diameter = root.current && parseFloat(getComputedStyle(root.current).getPropertyValue('--size'));
    if (diameter) size.current = diameter;
  }, [listKey]);

  // Selecting another bubble: spring to it.
  useEffect(() => {
    target.current = selectedIndex;
    if (performance.now() < snapUntil.current || prefersReducedMotion()) {
      position.current = selectedIndex;
      velocity.current = 0;
      paint();
      return;
    }
    if (!frame.current) {
      lastTime.current = performance.now();
      frame.current = requestAnimationFrame(step);
    }
  }, [selectedIndex, paint, step]);

  // Bubbles that were just added or changed get their place before the screen is drawn.
  useLayoutEffect(() => {
    paint();
  });

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return (
    <div ref={root} className={`bubble-row${isLoading ? ' loading' : ''}`}>
      <div className="bubble-set" key={listKey}>
        {items.map((item, index) => (
          <BubbleCard
            key={item.key}
            itemKey={item.key}
            index={index}
            imageUrl={item.imageUrl}
            label={item.label}
            isSelected={index === selectedIndex}
            isPlaying={item.isPlaying ?? false}
            entranceDelay={Math.min(Math.abs(index - entrance.current.center), 6)}
            register={register}
            onClick={handleClick}
          />
        ))}
      </div>
    </div>
  );
}
