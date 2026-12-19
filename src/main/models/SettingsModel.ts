import { app } from 'electron';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { FLYOUT_POSITIONS, THEME_IDS, type AppSettings } from '../../shared/types';

const DEFAULTS: AppSettings = {
  shortcut: 'CommandOrControl+Alt+M',
  position: 'bottom-right',
  hideOnBlur: true,
  minimizeSpotify: false,
  theme: 'dark',
  canvasVideo: true,
  seenSetupNotice: false
};

/** The flyout's settings, saved on this computer. */
export class SettingsModel {
  private file = join(app.getPath('userData'), 'settings.json');
  private settings: AppSettings = this.load();

  get(): AppSettings {
    return { ...this.settings };
  }

  update(changes: Partial<AppSettings>): void {
    this.settings = { ...this.settings, ...changes };
    writeFileSync(this.file, JSON.stringify(this.settings));
  }

  private load(): AppSettings {
    try {
      const file = JSON.parse(readFileSync(this.file, 'utf8')) as Partial<AppSettings>;
      const saved = { ...DEFAULTS, ...file } as AppSettings;
      // A settings file from before this pop-up existed means the app has run here already: no "first run" notice.
      if (typeof file.seenSetupNotice !== 'boolean') saved.seenSetupNotice = true;
      // Files from older versions can hold values that no longer exist (the old YAML theme ids, for one).
      if (!THEME_IDS.includes(saved.theme)) saved.theme = DEFAULTS.theme;
      if (!FLYOUT_POSITIONS.includes(saved.position)) saved.position = DEFAULTS.position;
      // The app no longer fakes crossfade; forget the old values so they are not saved again.
      delete (saved as unknown as Record<string, unknown>).crossfadeEnabled;
      delete (saved as unknown as Record<string, unknown>).crossfadeSeconds;
      return saved;
    } catch {
      return { ...DEFAULTS };
    }
  }
}
