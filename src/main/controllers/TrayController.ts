import { app, Menu, nativeImage, Tray } from 'electron';
import { TRAY_ICON } from '../trayIcon';
import type { FlyoutController } from './FlyoutController';

/** The tray icon: opens the flyout, and is the way to quit since the flyout has no taskbar entry. */
export class TrayController {
  private tray: Tray | null = null; // kept so it is not garbage collected

  constructor(private flyout: FlyoutController) {}

  start(): void {
    this.tray = new Tray(nativeImage.createFromDataURL(TRAY_ICON));
    this.tray.setToolTip('Caelestify');
    this.tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: 'Show / hide', click: () => this.flyout.toggle() },
        { type: 'separator' },
        { label: 'Quit', click: () => app.quit() }
      ])
    );
    this.tray.on('click', () => this.flyout.toggle());
  }
}
