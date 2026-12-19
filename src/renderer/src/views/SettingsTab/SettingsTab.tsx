import { useEffect, useState } from 'react';
import { FLYOUT_POSITIONS, THEMES, type AppSettings, type FlyoutPosition, type UpdatableSettings } from '../../../../shared/types';
import type { AccountInfo } from '../../models/types';
import { describeAccelerator, toAccelerator } from '../../utils/accelerator';
import { Avatar } from '../Avatar/Avatar';
import './SettingsTab.css';

interface Props {
  settings: AppSettings;
  account: AccountInfo | null;
  accountError: string | null;
  onShortcut: (accelerator: string) => Promise<boolean>;
  onUpdate: (changes: UpdatableSettings) => void;
  onError: (message: string) => void;
}

const POSITION_LABELS: Record<FlyoutPosition, string> = {
  'top-left': 'Top left',
  'top-right': 'Top right',
  'bottom-left': 'Bottom left',
  'bottom-right': 'Bottom right'
};

export function SettingsTab({ settings, account, accountError, onShortcut, onUpdate, onError }: Props) {
  const [isRecording, setIsRecording] = useState(false);

  /** Takes the Spotify window to its settings page. The Spotify window itself still has to be brought up by you. */
  async function openSpotifySettings() {
    const reply = await window.api.bridgeRequest('openSpotifySettings');
    onError(reply.ok ? 'Spotify’s settings are open in the Spotify window. Look under Playback.' : reply.error.message);
  }

  // While recording, the next key combination becomes the new keybind.
  useEffect(() => {
    if (!isRecording) return;

    const handleKey = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Escape') return setIsRecording(false);

      const accelerator = toAccelerator(event);
      if (!accelerator) return; // keep waiting for a full combination
      setIsRecording(false);
      onShortcut(accelerator).then((isAccepted) => {
        if (!isAccepted) onError('That keybind is taken by another app. Try a different one.');
      });
    };

    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [isRecording, onShortcut, onError]);

  return (
    <div className="settings">
      <section>
        <h3>Account</h3>
        {accountError && <p className="note error">{accountError}</p>}
        {!account && !accountError && <p className="note">Loading…</p>}
        {account && (
          <>
            <div className="account">
              <Avatar url={account.avatarUrl} name={account.name || account.username || '?'} size={42} />
              <div className="account-name">{account.name || account.username || 'Unknown user'}</div>
              <span className={`plan-badge ${account.plan}`}>{account.planLabel || 'Unknown plan'}</span>
            </div>
            {account.name && account.username && <p className="note">{account.username}</p>}
            {Object.keys(account.details).length > 0 && (
              <details className="account-details">
                <summary>Account details</summary>
                <dl>
                  {Object.entries(account.details).map(([key, value]) => (
                    <div key={key}><dt>{key}</dt><dd>{value}</dd></div>
                  ))}
                </dl>
              </details>
            )}
          </>
        )}
      </section>

      <section>
        <h3>Position</h3>
        <div className="positions" role="radiogroup" aria-label="Flyout position">
          {FLYOUT_POSITIONS.map((position) => (
            <button
              key={position}
              role="radio"
              aria-checked={settings.position === position}
              className={`position${settings.position === position ? ' active' : ''}`}
              data-position={position}
              onClick={() => onUpdate({ position })}
            >
              <span className="screen"><i /></span>
              {POSITION_LABELS[position]}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3>Theme</h3>
        <div className="themes" role="radiogroup" aria-label="Theme">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              role="radio"
              aria-checked={settings.theme === theme.id}
              className={`theme-choice${settings.theme === theme.id ? ' active' : ''}`}
              data-theme-swatch={theme.id}
              onClick={() => onUpdate({ theme: theme.id })}
            >
              <span className="swatch"><i /></span>
              {theme.name}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3>Open / close keybind</h3>
        <button className={`shortcut${isRecording ? ' recording' : ''}`} onClick={() => setIsRecording(true)}>
          {isRecording ? 'Press the new keys…' : describeAccelerator(settings.shortcut)}
        </button>
        <p className="note">Click, then press the keys you want. It needs Ctrl, Alt or Shift. Esc cancels.</p>
        <label className="switch">
          Close when I click somewhere else
          <input type="checkbox" checked={settings.hideOnBlur} onChange={(event) => onUpdate({ hideOnBlur: event.target.checked })} />
        </label>
        <label className="switch">
          Minimize Spotify when this opens
          <input type="checkbox" checked={settings.minimizeSpotify} onChange={(event) => onUpdate({ minimizeSpotify: event.target.checked })} />
        </label>
      </section>

      <section>
        <h3>Player background</h3>
        <label className="switch">
          Show the song's video when it has one
          <input type="checkbox" checked={settings.canvasVideo} onChange={(event) => onUpdate({ canvasVideo: event.target.checked })} />
        </label>
        <p className="note">
          Many songs have a short looping video (Spotify calls it Canvas). It plays muted behind the record and pauses with the
          music. Songs without one keep the plain theme background.
        </p>
      </section>

      <section>
        <h3>Song transitions</h3>
        <p className="note" style={{ marginTop: 0 }}>
          Crossfade is Spotify's own, so it only happens at the end of one song and the start of the next. Spotify does not let
          other apps switch it on, so turn it on there: <b>Settings → Playback → Crossfade songs</b>.
        </p>
        <button className="pill" style={{ marginTop: 10 }} onClick={openSpotifySettings}>Open Spotify's settings</button>
      </section>
    </div>
  );
}
