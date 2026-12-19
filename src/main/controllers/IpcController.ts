import { ipcMain, shell } from 'electron';
import { IPC } from '../../shared/ipc';
import { FLYOUT_POSITIONS, THEME_IDS, type BridgeReply, type UpdatableSettings } from '../../shared/types';
import { BridgeError, type BridgeModel } from '../models/BridgeModel';
import type { SettingsModel } from '../models/SettingsModel';
import type { FlyoutController } from './FlyoutController';

/** Keeps only valid values, since this data comes from the page. */
function cleanSettings(changes: UpdatableSettings): UpdatableSettings {
  const clean: UpdatableSettings = {};
  if (typeof changes.minimizeSpotify === 'boolean') clean.minimizeSpotify = changes.minimizeSpotify;
  if (typeof changes.hideOnBlur === 'boolean') clean.hideOnBlur = changes.hideOnBlur;
  if (typeof changes.theme === 'string' && THEME_IDS.includes(changes.theme)) clean.theme = changes.theme;
  if (typeof changes.position === 'string' && FLYOUT_POSITIONS.includes(changes.position)) clean.position = changes.position;
  if (typeof changes.canvasVideo === 'boolean') clean.canvasVideo = changes.canvasVideo;
  if (typeof changes.seenSetupNotice === 'boolean') clean.seenSetupNotice = changes.seenSetupNotice;
  return clean;
}

/** Answers requests that the page sends through the preload bridge. */
export class IpcController {
  constructor(
    private settings: SettingsModel,
    private flyout: FlyoutController,
    private bridge: BridgeModel
  ) {}

  register(): void {
    ipcMain.handle(IPC.bridgeStatus, () => this.bridge.isConnected());
    ipcMain.handle(IPC.bridgeRequest, (_event, command: string, args: unknown) => this.askSpotify(command, args));

    ipcMain.handle(IPC.getSettings, () => this.settings.get());
    ipcMain.handle(IPC.updateSettings, (_event, changes: UpdatableSettings) => {
      const clean = cleanSettings(changes);
      this.settings.update(clean);
      if (clean.position) this.flyout.reposition(); // the corner changed: move the window now
    });
    ipcMain.handle(IPC.setShortcut, (_event, accelerator: string) => this.flyout.setShortcut(accelerator));

    // Only Spotify links, never anything else.
    ipcMain.on(IPC.openInSpotify, (_event, uri: string) => {
      if (/^spotify:[a-z]+:[A-Za-z0-9]+$/.test(uri)) void shell.openExternal(uri);
    });

    // The one web page this app ever opens by itself: the Spicetify install guide.
    ipcMain.on(IPC.openSpicetifyGuide, () => void shell.openExternal('https://spicetify.app/docs/getting-started'));

    ipcMain.on(IPC.hideFlyout, () => this.flyout.hide());
  }

  /** Errors are returned as data, because Electron would wrap thrown errors in a long technical message. */
  private async askSpotify(command: string, args: unknown): Promise<BridgeReply> {
    if (typeof command !== 'string') return { ok: false, error: { message: 'Bad request.' } };
    try {
      return { ok: true, data: await this.bridge.request(command, args) };
    } catch (error) {
      const failure = error instanceof BridgeError ? error : new BridgeError('Something went wrong.');
      return { ok: false, error: { message: failure.message, status: failure.status } };
    }
  }
}
