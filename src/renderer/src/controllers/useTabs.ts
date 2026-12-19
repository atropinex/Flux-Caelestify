import { useState } from 'react';

export const TABS = ['player', 'search', 'queue', 'playlists', 'settings'] as const;
export type Tab = (typeof TABS)[number];

/**
 * Which tab is open, and whether a playlist is opened in front of the Playlists tab.
 * Opening a playlist puts its songs in front of the playlist list, and "back" returns to the list.
 */
export function useTabs() {
  const [tab, setTab] = useState<Tab>('player');
  const [isPlaylistOpen, setIsPlaylistOpen] = useState(false);

  return {
    tab,
    isPlaylistOpen,
    goTo: (next: Tab) => {
      // Tapping the Playlists tab again while a playlist is open is the same as pressing back.
      if (next === 'playlists' && tab === 'playlists') setIsPlaylistOpen(false);
      setTab(next);
    },
    openPlaylist: () => setIsPlaylistOpen(true),
    closePlaylist: () => setIsPlaylistOpen(false)
  };
}
