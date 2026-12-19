import { useEffect, useMemo, useRef, useState } from 'react';
import { useAccount } from './controllers/useAccount';
import { useAuth } from './controllers/useAuth';
import { useCarouselInput } from './controllers/useCarouselInput';
import { useExitTransition } from './controllers/useExitTransition';
import { useFlyoutVisible } from './controllers/useFlyoutVisible';
import { usePlayback } from './controllers/usePlayback';
import { usePlaylists } from './controllers/usePlaylists';
import { useQueue } from './controllers/useQueue';
import { useSelection } from './controllers/useSelection';
import { useSettings } from './controllers/useSettings';
import { useTabs } from './controllers/useTabs';
import { useTheme } from './controllers/useTheme';
import { useToast } from './controllers/useToast';
import { useTrackList } from './controllers/useTrackList';
import { indexOfTrack } from './utils/trackIndex';
import type { Track } from './models/types';
import { AddToPlaylistDialog } from './views/AddToPlaylistDialog/AddToPlaylistDialog';
import { CreatePlaylistDialog } from './views/CreatePlaylistDialog/CreatePlaylistDialog';
import { LoginScreen } from './views/LoginScreen/LoginScreen';
import { SetupDialog } from './views/SetupDialog/SetupDialog';
import { PlayerTab } from './views/PlayerTab/PlayerTab';
import { PlaylistsTab } from './views/PlaylistsTab/PlaylistsTab';
import { QueueTab, toQueueEntries } from './views/QueueTab/QueueTab';
import { SearchTab } from './views/SearchTab/SearchTab';
import { SettingsTab } from './views/SettingsTab/SettingsTab';
import { TabBar } from './views/TabBar/TabBar';
import { Toast } from './views/Toast/Toast';
import './App.css';

// Which dialog is open. A song can travel along, so "New playlist" can start with it.
type DialogState = { kind: 'create'; track: Track | null } | { kind: 'add'; track: Track } | null;

/** Connects the controllers (hooks) to the views (components). */
export default function App() {
  const toast = useToast();
  const auth = useAuth();
  const isConnected = auth.status === 'logged-in';
  const isVisible = useFlyoutVisible();

  const { settings, changeShortcut, update: updateSettings } = useSettings();
  useTheme(settings?.theme);
  const tabs = useTabs();
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState<DialogState>(null);

  const library = usePlaylists(isConnected, toast.show);
  const player = usePlayback(isConnected && isVisible, toast.show);
  const account = useAccount(isVisible);

  // Search
  const search = useTrackList(query.trim() ? { kind: 'search', query } : null, toast.show);
  const searchSelection = useSelection(search.tracks.length, search.tracks);

  // The open playlist's songs. They stay loaded while the view slides away.
  const detail = useExitTransition(tabs.isPlaylistOpen, 260);
  const songs = useTrackList(
    detail.isMounted && library.selected ? { kind: 'playlist', playlist: library.selected } : null,
    toast.show,
    library.version
  );
  const songSelection = useSelection(songs.tracks.length, songs.tracks);
  // When a playlist's songs load, put the song that is playing in the middle.
  useEffect(() => {
    const index = indexOfTrack(songs.tracks, player.playback?.track.uri);
    if (index >= 0) songSelection.select(index);
  }, [songs.tracks]);

  // Queue
  // The Player tab needs it too, for the previous and next songs.
  const queue = useQueue(isVisible && (tabs.tab === 'queue' || tabs.tab === 'player'), player.playback?.track.uri);
  // The song that is playing and the queue come from two separate checks, so for a moment they can disagree (the song
  // just changed, the queue has not been refreshed yet). Slide the list ourselves to match the song that is playing, so
  // the Player's bubbles always move as one row.
  const playingUri = player.playback?.track.uri;
  const { previousTracks, upcomingTracks } = useMemo(() => {
    const info = queue.queue;
    let before: Track[] = info?.previous ?? [];
    let after: Track[] = [...(info?.queued ?? []), ...(info?.upNext ?? [])];
    if (info?.current && playingUri && info.current.uri !== playingUri) {
      const ahead = after.findIndex((track) => track.uri === playingUri);
      const behind = before.map((track) => track.uri).lastIndexOf(playingUri);
      if (ahead >= 0) {
        before = [...before, info.current, ...after.slice(0, ahead)];
        after = after.slice(ahead + 1);
      } else if (behind >= 0) {
        after = [...before.slice(behind + 1), info.current, ...after];
        before = before.slice(0, behind);
      }
    }
    return { previousTracks: before.slice(-5), upcomingTracks: after.slice(0, 8) };
  }, [queue.queue, playingUri]);
  const contextName = library.playlists.find((playlist) => playlist.uri === player.playback?.contextUri)?.name ?? '';
  const queueSelection = useSelection(toQueueEntries(queue.queue, contextName).length, queue.queue);

  // Starting something to play shows the record spinning.
  const showPlayer = () => tabs.goTo('player');

  function playSearchResult(index: number) {
    if (!search.tracks[index]) return;
    player.play({ uris: search.tracks.map((track) => track.uri), offset: { position: index } });
    showPlayer();
  }

  /** A song of the open playlist. Starting a different playlist clears the queue first (the bridge does that). */
  function playPlaylistSong(index: number) {
    const track = songs.tracks[index];
    if (!track || !library.selected) return;
    player.play({ context_uri: library.selected.uri, offset: { uri: track.uri } });
    showPlayer();
  }

  /** A whole playlist, from its first song. Always starts with an empty queue. */
  function playPlaylist() {
    if (!library.selected) return;
    player.play({ context_uri: library.selected.uri, clearQueue: true });
    showPlayer();
  }

  async function clearQueue() {
    if (await queue.clear()) toast.show('Queue cleared');
  }

  const isOnSongs = tabs.tab === 'playlists' && tabs.isPlaylistOpen;
  const selectedTrack = tabs.tab === 'search' ? search.tracks[searchSelection.index] : songs.tracks[songSelection.index];

  useCarouselInput({
    onMove: (step) => {
      if (dialog) return;
      if (tabs.tab === 'search') searchSelection.move(step);
      else if (tabs.tab === 'queue') queueSelection.move(step);
      else if (isOnSongs) songSelection.move(step);
      else if (tabs.tab === 'playlists') library.move(step);
    },
    onActivate: () => {
      if (dialog) return;
      if (tabs.tab === 'search') playSearchResult(searchSelection.index);
      else if (isOnSongs) playPlaylistSong(songSelection.index);
      else if (tabs.tab === 'playlists' && library.selected) tabs.openPlaylist();
    },
    onTogglePlay: () => !dialog && player.togglePlay(),
    onEscape: () => {
      // Esc closes the top-most thing first, and the flyout last.
      if (showSetupNotice) closeSetupNotice();
      else if (dialog) setDialog(null);
      else if (isOnSongs) tabs.closePlaylist();
      else window.api.hideFlyout();
    }
  });

  // The "Spicetify is required" pop-up: once, on the first run. If Spotify is already connected there is nothing to explain.
  // Once it is open it stays until closed, and turns green if Spotify connects meanwhile.
  const [setupOpen, setSetupOpen] = useState(false);
  const needsSetupNotice = settings !== null && !settings.seenSetupNotice;
  useEffect(() => {
    if (!needsSetupNotice || setupOpen) return;
    if (auth.status === 'logged-out') setSetupOpen(true);
    else if (auth.status === 'logged-in') void updateSettings({ seenSetupNotice: true });
  }, [needsSetupNotice, setupOpen, auth.status]);
  const closeSetupNotice = () => { setSetupOpen(false); void updateSettings({ seenSetupNotice: true }); };
  const showSetupNotice = setupOpen && needsSetupNotice;

  const isPaused = !player.playback?.isPlaying;
  const hasSyncedThisOpening = useRef(false);
  useEffect(() => {
    // Each time the flyout opens, the playlist list starts on the playlist that is playing.
    if (!isVisible) {
      hasSyncedThisOpening.current = false;
      return;
    }
    const contextUri = player.playback?.contextUri;
    if (hasSyncedThisOpening.current || !contextUri || library.playlists.length === 0) return;
    hasSyncedThisOpening.current = true;
    const index = library.playlists.findIndex((playlist) => playlist.uri === contextUri);
    if (index >= 0) library.select(index);
  }, [isVisible, player.playback?.contextUri, library.playlists]);

  return (
    // Clicking the transparent margin around the panel counts as clicking away.
    <div
      className={`stage${isVisible ? ' shown' : ''}${isPaused ? ' paused' : ''}`}
      data-position={settings?.position ?? 'bottom-right'}
      onMouseDown={(event) => event.target === event.currentTarget && window.api.hideFlyout()}
    >
      <div className="flyout">
        <TabBar tab={tabs.tab} onChange={tabs.goTo} />

        <div className="panels">
          <section className={`panel${tabs.tab === 'player' ? ' active' : ''}`}>
            <PlayerTab
              playback={player.playback}
              showVideo={settings?.canvasVideo ?? false}
              isActive={isVisible && tabs.tab === 'player'}
              previous={previousTracks}
              upcoming={upcomingTracks}
              onSkipBy={player.skipBy}
              onTogglePlay={player.togglePlay}
              onNext={player.next}
              onPrevious={player.previous}
              onShuffle={player.toggleShuffle}
              onLoop={player.cycleRepeat}
              onSeek={player.seekToFraction}
              onVolume={player.setVolume}
            />
          </section>

          <section className={`panel${tabs.tab === 'search' ? ' active' : ''}`}>
            <SearchTab
              isActive={isVisible && tabs.tab === 'search'}
              query={query}
              onQueryChange={setQuery}
              tracks={search.tracks}
              selectedIndex={searchSelection.index}
              listKey={search.listKey}
              playingTrackUri={player.playback?.track.uri ?? null}
              isLoading={search.isLoading}
              hasFailed={search.hasFailed}
              onSelect={searchSelection.select}
              onPlay={playSearchResult}
              onAddToPlaylist={() => selectedTrack && setDialog({ kind: 'add', track: selectedTrack })}
            />
          </section>

          <section className={`panel${tabs.tab === 'queue' ? ' active' : ''}`}>
            <QueueTab
              queue={queue.queue}
              isLoading={queue.isLoading}
              error={queue.error}
              contextName={contextName}
              selectedIndex={queueSelection.index}
              onSelect={queueSelection.select}
              onClear={clearQueue}
            />
          </section>

          <section className={`panel${tabs.tab === 'playlists' ? ' active' : ''}`}>
            <PlaylistsTab
              playlists={library.playlists}
              selectedIndex={library.selectedIndex}
              playingUri={player.playback?.contextUri ?? null}
              isOpen={detail.isMounted}
              isLeaving={detail.isLeaving}
              onSelect={library.select}
              onOpen={tabs.openPlaylist}
              onBack={tabs.closePlaylist}
              onPlay={playPlaylist}
              onCreate={() => setDialog({ kind: 'create', track: null })}
              songs={{
                tracks: songs.tracks,
                selectedIndex: songSelection.index,
                listKey: songs.listKey,
                playingTrackUri: player.playback?.track.uri ?? null,
                isLoading: songs.isLoading,
                hasFailed: songs.hasFailed,
                onSelect: songSelection.select,
                onPlay: playPlaylistSong,
                onPlayPlaylist: playPlaylist,
                onAddToPlaylist: () => selectedTrack && setDialog({ kind: 'add', track: selectedTrack })
              }}
            />
          </section>

          <section className={`panel${tabs.tab === 'settings' ? ' active' : ''}`}>
            {settings && (
              <SettingsTab
                settings={settings}
                account={account.account}
                accountError={account.error}
                onShortcut={changeShortcut}
                onUpdate={updateSettings}
                onError={toast.show}
              />
            )}
          </section>
        </div>

        {dialog?.kind === 'create' && (
          <CreatePlaylistDialog
            track={dialog.track}
            onCreate={(name) => library.create(name, dialog.track?.uri)}
            onClose={() => setDialog(null)}
          />
        )}

        {dialog?.kind === 'add' && (
          <AddToPlaylistDialog
            track={dialog.track}
            playlists={library.editable}
            onPick={(playlist) => library.addTrack(playlist, dialog.track).then((isAdded) => isAdded && setDialog(null))}
            onNew={() => setDialog({ kind: 'create', track: dialog.track })}
            onClose={() => setDialog(null)}
          />
        )}

        {auth.status === 'logged-out' && <LoginScreen />}
        {showSetupNotice && (
          <SetupDialog
            isConnected={auth.status === 'logged-in'}
            onOpenGuide={window.api.openSpicetifyGuide}
            onClose={closeSetupNotice}
          />
        )}
        <Toast message={toast.message} isVisible={toast.isVisible} />
      </div>
    </div>
  );
}
