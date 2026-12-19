import { app } from 'electron';
import { BridgeModel } from './models/BridgeModel';
import { SettingsModel } from './models/SettingsModel';
import { SpotifyApp } from './models/SpotifyApp';
import { ensureSpicetifyReady } from './models/SpicetifySetup';
import { FlyoutController } from './controllers/FlyoutController';
import { IpcController } from './controllers/IpcController';
import { TrayController } from './controllers/TrayController';

// Only one copy may run, otherwise two flyouts would fight over the keybind.
if (!app.requestSingleInstanceLock()) app.quit();

app.whenReady().then(async () => {
  app.dock?.hide(); // macOS: no Dock icon, like a flyout

  // Windows: installs Spicetify and keeps fluxBridge.js up to date (asks first). Quits if the user declines.
  if (!(await ensureSpicetifyReady())) return app.quit();

  const settings = new SettingsModel();
  const flyout = new FlyoutController(settings, new SpotifyApp());

  // The Spicetify extension inside the Spotify app connects here. All Spotify requests go through it.
  const bridge = new BridgeModel();
  bridge.start();
  app.on('will-quit', () => bridge.stop());

  new IpcController(settings, flyout, bridge).register();
  flyout.start();
  new TrayController(flyout).start();

  flyout.show(); // open once on launch so you can see it works
});
