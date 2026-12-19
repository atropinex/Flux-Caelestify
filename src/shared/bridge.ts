// Shared between the main process and the Spicetify extension (spicetify/fluxBridge.js repeats these two values,
// because an extension cannot import TypeScript). `npm run check:bridge` fails if they ever drift apart.

/** The port the Spicetify extension connects to. */
export const BRIDGE_PORT = 52701;

/** Bumped whenever fluxBridge.js gains a command the app depends on. An older extension is refused those commands. */
export const BRIDGE_BUILD = 'flyout-v6';

/** Commands an older extension cannot do. They are refused with a clear message instead of failing in odd ways. */
export const COMMANDS_NEEDING_CURRENT_BUILD: ReadonlySet<string> = new Set(['searchTracks', 'clearQueue', 'openSpotifySettings', 'skipBy']);
