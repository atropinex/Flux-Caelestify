import { useEffect } from 'react';
import { THEME_IDS, type ThemeId } from '../../../shared/types';

/** Applies the chosen theme. The colors live in styles.css, under [data-theme="..."]. */
export function useTheme(themeId: ThemeId | undefined) {
  useEffect(() => {
    document.documentElement.dataset.theme = themeId && THEME_IDS.includes(themeId) ? themeId : 'dark';
  }, [themeId]);
}
