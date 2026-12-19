import { useEffect, useState } from 'react';

/** True while the flyout is on screen. The main process tells us when it opens and closes. */
export function useFlyoutVisible(): boolean {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => window.api.onVisibilityChange(setIsVisible), []);

  return isVisible;
}
