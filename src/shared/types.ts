/** The corner of the screen the flyout opens in. */
export const FLYOUT_POSITIONS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;
export type FlyoutPosition = (typeof FLYOUT_POSITIONS)[number];

/** The built-in themes. Their colors live in the page's CSS (styles.css), keyed by these ids. */
export const THEMES = [
  { id: 'dark', name: 'Dark' },
  { id: 'light', name: 'Light' },
  { id: 'midnight', name: 'Midnight Purple' }
] as const;
export type ThemeId = (typeof THEMES)[number]['id'];
export const THEME_IDS: readonly string[] = THEMES.map((theme) => theme.id);

export interface AppSettings {
  shortcut: string;          // Electron accelerator, e.g. "CommandOrControl+Alt+M"
  position: FlyoutPosition;  // which corner the flyout opens in
  hideOnBlur: boolean;       // close the flyout when you click somewhere else
  minimizeSpotify: boolean;  // minimize the Spotify app when the flyout opens
  theme: ThemeId;
  canvasVideo: boolean;      // use the song's looping video as the Player background, when it has one
  seenSetupNotice: boolean;  // the "Spicetify is required" pop-up has been shown (or was not needed) already
}

/** The settings that can change without re-registering the keybind. */
export type UpdatableSettings = Partial<Omit<AppSettings, 'shortcut'>>;

/** What the Spotify side (the Spicetify extension) answered to a request. */
export type BridgeReply = { ok: true; data: unknown } | { ok: false; error: { message: string; status?: number } };

/** Everything the page is allowed to ask the main process to do. */
export interface ElectronApi {
  bridgeRequest: (command: string, args?: unknown) => Promise<BridgeReply>; // asks Spotify, through Spicetify
  isBridgeConnected: () => Promise<boolean>;                                 // is Spotify (with the extension) connected?
  getSettings: () => Promise<AppSettings>;
  updateSettings: (changes: UpdatableSettings) => Promise<void>;
  setShortcut: (accelerator: string) => Promise<boolean>; // false if another app already uses it
  openInSpotify: (uri: string) => void;
  hideFlyout: () => void;
  openSpicetifyGuide: () => void;                                            // opens the Spicetify install guide in the browser
  onVisibilityChange: (callback: (isVisible: boolean) => void) => () => void; // returns "stop listening"
}
