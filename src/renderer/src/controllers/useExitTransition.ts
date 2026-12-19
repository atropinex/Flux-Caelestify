import { useEffect, useState } from 'react';

/**
 * Keeps something mounted for a moment after it should disappear, so it can animate out.
 * `isMounted` says whether to render it, `isLeaving` says to play the exit animation.
 */
export function useExitTransition(isOpen: boolean, exitMs: number) {
  const [isMounted, setIsMounted] = useState(isOpen);

  useEffect(() => {
    if (isOpen) return setIsMounted(true);
    const timer = setTimeout(() => setIsMounted(false), exitMs);
    return () => clearTimeout(timer);
  }, [isOpen, exitMs]);

  return { isMounted: isOpen || isMounted, isLeaving: !isOpen && isMounted };
}
