import { useEffect, useRef } from 'react';

interface Handlers {
  onMove: (step: number) => void; // ← → move the bubbles of the open tab
  onActivate: () => void;         // Enter plays / opens the centered bubble
  onTogglePlay: () => void;       // Space pauses and resumes
  onEscape: () => void;           // Esc closes the top-most thing first, and the flyout last
}

/** Keyboard for the flyout. Ignored while typing in a text box. */
export function useCarouselInput(handlers: Handlers) {
  // Always the newest handlers, without re-attaching the listener.
  const latest = useRef(handlers);
  latest.current = handlers;

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const { onEscape, onMove, onActivate, onTogglePlay } = latest.current;
      if (event.key === 'Escape') return onEscape();
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
      const isButton = event.target instanceof HTMLButtonElement;

      if (event.key === 'ArrowRight') onMove(1);
      if (event.key === 'ArrowLeft') onMove(-1);
      if (event.key === 'Enter' && !isButton) onActivate();
      if (event.key === ' ' && !isButton) {
        event.preventDefault();
        onTogglePlay();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);
}
