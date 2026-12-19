import { Dialog } from '../Dialog/Dialog';

interface Props {
  isConnected: boolean;  // is Spotify (with the extension) connected right now?
  onOpenGuide: () => void;
  onClose: () => void;
}

/** Shown once, the first time the app runs: Caelestify cannot talk to Spotify without Spicetify. */
export function SetupDialog({ isConnected, onOpenGuide, onClose }: Props) {
  return (
    <Dialog title="Spicetify is required" onClose={onClose} onTop>
      <p className="lead">
        Caelestify controls the Spotify desktop app through <strong>Spicetify</strong>. Without it nothing here can play, search or
        show your queue.
      </p>
      <ol className="setup-steps">
        <li>Install Spicetify (the guide below shows how).</li>
        <li>Start the Spotify desktop app.</li>
        <li>This app adds its small extension, <code>fluxBridge.js</code>, for you (Windows). Restart Spotify once if it asks.</li>
      </ol>

      <div className={`setup-status${isConnected ? ' ok' : ''}`} role="status">
        <i />
        {isConnected ? 'Spotify is connected. You are all set.' : 'Waiting for Spotify with Spicetify…'}
      </div>

      <div className="dialog-actions">
        <button className="ghost" onClick={onOpenGuide}>Open Spicetify guide</button>
        <button className="primary" autoFocus onClick={onClose}>Got it</button>
      </div>
    </Dialog>
  );
}
