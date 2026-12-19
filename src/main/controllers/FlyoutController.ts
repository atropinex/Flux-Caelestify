import { app, BrowserWindow, globalShortcut, screen } from 'electron';
import { join } from 'path';
import { computeFlyoutBounds } from '../../shared/flyout';
import { IPC } from '../../shared/ipc';
import type { SettingsModel } from '../models/SettingsModel';
import type { SpotifyApp } from '../models/SpotifyApp';

const CLOSE_ANIMATION_MS = 240;  // the page animates out before the window is hidden
const BLUR_GRACE_MS = 400;       // focus is unsettled right after opening, so a blur then is not "clicked away"
const RETOGGLE_GUARD_MS = 300;   // see toggle()

/** The small flyout window, the corner it opens in, and the keybind that toggles it. */
export class FlyoutController {
  private window!: BrowserWindow;
  private isOpen = false;
  private hideTimer: NodeJS.Timeout | undefined;
  private openedAt = 0;
  private hiddenByBlurAt = 0;

  constructor(private settings: SettingsModel, private spotifyApp: SpotifyApp) {}

  start(): void {
    this.createWindow();

    const { shortcut } = this.settings.get();
    if (!globalShortcut.register(shortcut, () => this.toggle())) {
      console.warn(`Could not register ${shortcut}. Another app may be using it.`);
    }
    app.on('will-quit', () => globalShortcut.unregisterAll());
  }

  toggle(): void {
    // Clicking the tray icon while the flyout is open first makes the window lose focus (which hides it), and
    // then delivers the click. Without this guard the click would immediately open it again.
    if (!this.isOpen && Date.now() - this.hiddenByBlurAt < RETOGGLE_GUARD_MS) return;
    this.isOpen ? this.hide() : this.show();
  }

  show(): void {
    clearTimeout(this.hideTimer); // cancels a close that is still animating
    this.isOpen = true;
    this.openedAt = Date.now();
    this.reposition();
    this.window.show();
    this.window.focus();
    this.window.webContents.send(IPC.visibility, true);

    if (this.settings.get().minimizeSpotify) {
      // Takes a moment, so the flyout is already visible. Take focus back afterwards.
      this.spotifyApp.minimize().then(() => {
        this.openedAt = Date.now();
        if (this.isOpen) this.window.focus();
      });
    }
  }

  hide(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.window.webContents.send(IPC.visibility, false); // starts the animation out in the page
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => this.window.hide(), CLOSE_ANIMATION_MS);
  }

  /** Moves the window to the chosen corner of the screen the mouse is on. Also used when the setting changes. */
  reposition(): void {
    const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    this.window.setBounds(computeFlyoutBounds(display.workArea, this.settings.get().position));
  }

  /** Changes the keybind. Returns false (and keeps the old one) if it cannot be used. */
  setShortcut(accelerator: string): boolean {
    const previous = this.settings.get().shortcut;
    globalShortcut.unregister(previous);

    let isRegistered = false;
    try {
      isRegistered = globalShortcut.register(accelerator, () => this.toggle());
    } catch {
      // An invalid accelerator ends up here.
    }

    if (!isRegistered) {
      globalShortcut.register(previous, () => this.toggle());
      return false;
    }
    this.settings.update({ shortcut: accelerator });
    return true;
  }

  private createWindow(): void {
    this.window = new BrowserWindow({
      transparent: true,
      frame: false,
      show: false,
      resizable: false,
      maximizable: false,
      minimizable: false,
      hasShadow: false, // the page draws its own shadow inside the transparent margin
      skipTaskbar: true,
      fullscreenable: false,
      backgroundColor: '#00000000',
      webPreferences: { preload: join(__dirname, '../preload/index.js') }
    });

    this.window.setAlwaysOnTop(true, 'screen-saver'); // above other windows
    this.window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

    // Like a system flyout: clicking anywhere else closes it (if the setting is on).
    this.window.on('blur', () => {
      if (!this.isOpen || !this.settings.get().hideOnBlur) return;
      if (Date.now() - this.openedAt < BLUR_GRACE_MS) return;
      if (this.window.webContents.isDevToolsFocused()) return;
      this.hiddenByBlurAt = Date.now();
      this.hide();
    });

    // While developing, electron-vite serves the page from a local dev server.
    const devServerUrl = process.env['ELECTRON_RENDERER_URL'];
    if (!app.isPackaged && devServerUrl) {
      this.window.loadURL(devServerUrl);
    } else {
      this.window.loadFile(join(__dirname, '../renderer/index.html'));
    }
  }
}
