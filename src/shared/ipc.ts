// Message names shared by the main process and the preload bridge.
export const IPC = {
  bridgeRequest: 'bridge:request',
  bridgeStatus: 'bridge:status',
  getSettings: 'settings:get',
  updateSettings: 'settings:update',
  setShortcut: 'settings:set-shortcut',
  openInSpotify: 'spotify:open',
  openSpicetifyGuide: 'spicetify:guide',
  hideFlyout: 'flyout:hide',
  visibility: 'flyout:visibility' // sent from main to the page when the flyout shows or hides
} as const;
