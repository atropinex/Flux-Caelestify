import { useSettled } from '../../controllers/useSettled';
import type { Playlist, Track } from '../../models/types';
import { BubbleRow } from '../BubbleRow/BubbleRow';
import { ChevronLeftIcon, LibraryIcon, PlayIcon, PlusIcon } from '../Icons';
import { IconButton } from '../IconButton/IconButton';

interface SongsProps {
  tracks: Track[];
  selectedIndex: number;
  listKey: string;
  playingTrackUri: string | null;
  isLoading: boolean;
  hasFailed: boolean;
  onSelect: (index: number) => void;
  onPlay: (index: number) => void;
  onPlayPlaylist: () => void;
  onAddToPlaylist: () => void;
}

interface Props {
  playlists: Playlist[];
  selectedIndex: number;
  playingUri: string | null; // the playlist that is playing gets the moving bars
  isOpen: boolean;           // a playlist is open in front (stays true while it slides away)
  isLeaving: boolean;        // ...and it is sliding away
  onSelect: (index: number) => void;
  onOpen: () => void;
  onBack: () => void;
  onPlay: () => void;        // plays the whole selected playlist
  onCreate: () => void;
  songs: SongsProps;         // the songs of the open playlist
}

const trackCountOf = (playlist: Playlist | undefined) => playlist?.items?.total ?? playlist?.tracks?.total ?? 0;

/** The songs of the open playlist, in front of the playlist list. */
function PlaylistSongs({ playlist, isLeaving, onBack, songs }: { playlist: Playlist; isLeaving: boolean; onBack: () => void; songs: SongsProps }) {
  const selected = useSettled(songs.tracks[songs.selectedIndex], 110);

  let message = '';
  if (songs.isLoading) message = 'Loading songs…';
  else if (songs.hasFailed) message = 'Spotify only shares the songs of playlists you own or collaborate on.';
  else if (songs.tracks.length === 0) message = 'This playlist has no songs yet.';

  return (
    <div className={`front${isLeaving ? ' leaving' : ''}`}>
      <div className="tab-head">
        <IconButton label="Back to playlists" onClick={onBack}><ChevronLeftIcon size={20} /></IconButton>
        <h2 title={playlist.name}>{playlist.name}<small>{trackCountOf(playlist)} songs</small></h2>
        <button className="pill primary" onClick={songs.onPlayPlaylist}><PlayIcon size={13} /> Play</button>
      </div>

      {songs.tracks.length === 0 ? (
        <div className="empty">
          <LibraryIcon size={34} />
          {message}
          {songs.hasFailed && <button className="pill" style={{ margin: '8px auto 0' }} onClick={songs.onPlayPlaylist}>Play playlist anyway</button>}
        </div>
      ) : (
        <div className="bubble-stage">
          <BubbleRow
            listKey={songs.listKey}
            isLoading={songs.isLoading}
            selectedIndex={songs.selectedIndex}
            items={songs.tracks.map((track, index) => ({
              key: track.id + index,
              imageUrl: track.album.images[0]?.url,
              label: track.name,
              isPlaying: track.uri === songs.playingTrackUri
            }))}
            onSelect={songs.onSelect}
            onActivate={songs.onPlay}
          />
          <section className="info">
            <div key={selected?.id ?? 'none'} className="fade-in">
              <h1>{selected?.name ?? ' '}</h1>
              <p>{selected ? selected.artists.map((artist) => artist.name).join(', ') : ' '}</p>
            </div>
            <div className="info-actions">
              {selected && (
                <>
                  <button className="pill primary" onClick={() => songs.onPlay(songs.selectedIndex)}><PlayIcon size={13} /> Play</button>
                  <button className="pill" onClick={songs.onAddToPlaylist}><PlusIcon size={14} /> Add to playlist</button>
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

/** The Playlists tab: your playlists as bubbles. Open one to see its songs in front, with a back button. */
export function PlaylistsTab({ playlists, selectedIndex, playingUri, isOpen, isLeaving, onSelect, onOpen, onBack, onPlay, onCreate, songs }: Props) {
  const shown = useSettled(playlists[selectedIndex], 110);

  return (
    <>
      <div className="tab-head">
        <h2>Playlists{playlists.length > 0 && <small>{playlists.length}</small>}</h2>
        <button className="pill" onClick={onCreate}><PlusIcon size={14} /> New</button>
      </div>

      {playlists.length === 0 ? (
        <div className="empty"><LibraryIcon size={34} />No playlists yet. Make one with “New”.</div>
      ) : (
        <div className="bubble-stage">
          <BubbleRow
            selectedIndex={selectedIndex}
            items={playlists.map((playlist) => ({
              key: playlist.id,
              imageUrl: playlist.images?.[0]?.url,
              label: playlist.name,
              isPlaying: playlist.uri === playingUri
            }))}
            onSelect={onSelect}
            onActivate={onOpen}
          />
          <section className="info">
            <div key={shown?.id ?? 'none'} className="fade-in">
              <h1>{shown?.name ?? ' '}</h1>
              <p>{shown ? `${trackCountOf(shown)} songs` : ' '}</p>
            </div>
            <div className="info-actions">
              {shown && (
                <>
                  <button className="pill primary" onClick={onPlay}><PlayIcon size={13} /> Play</button>
                  <button className="pill" onClick={onOpen}>View songs</button>
                </>
              )}
            </div>
          </section>
        </div>
      )}

      {isOpen && playlists[selectedIndex] && (
        <PlaylistSongs playlist={playlists[selectedIndex]} isLeaving={isLeaving} onBack={onBack} songs={songs} />
      )}
    </>
  );
}
