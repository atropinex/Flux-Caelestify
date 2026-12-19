import { useEffect, useRef } from 'react';
import { useSettled } from '../../controllers/useSettled';
import type { Track } from '../../models/types';
import { BubbleRow } from '../BubbleRow/BubbleRow';
import { CloseIcon, PlusIcon, PlayIcon, SearchIcon } from '../Icons';
import './SearchTab.css';

interface Props {
  isActive: boolean; // this tab is open
  query: string;
  onQueryChange: (query: string) => void;
  tracks: Track[];
  selectedIndex: number;
  listKey: string;
  playingTrackUri: string | null;
  isLoading: boolean;
  hasFailed: boolean;
  onSelect: (index: number) => void;
  onPlay: (index: number) => void;
  onAddToPlaylist: () => void;
}

/** The Search tab: type, and the songs found appear as bubbles. Click the one in the middle to play it. */
export function SearchTab({ isActive, query, onQueryChange, tracks, selectedIndex, listKey, playingTrackUri, isLoading, hasFailed, onSelect, onPlay, onAddToPlaylist }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const selected = useSettled(tracks[selectedIndex], 110); // the text waits until you stop scrolling
  const hasQuery = query.trim() !== '';

  // Opening the tab is the moment you want to type.
  useEffect(() => {
    if (isActive) input.current?.focus();
  }, [isActive]);

  let message = '';
  if (!hasQuery) message = 'Search for a song, an artist or an album.';
  else if (!isLoading && hasFailed) message = 'Search failed. Check the Spotify connection and the app logs.';
  else if (!isLoading && tracks.length === 0) message = 'No songs found.';

  return (
    <>
      <div className="tab-head search-head">
        <label className="search">
          <SearchIcon size={17} />
          <input
            ref={input}
            type="text"
            placeholder="Search songs"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') input.current?.blur(); // so the arrow keys move the bubbles
              if (event.key === 'Escape' && query) {
                onQueryChange('');
                event.stopPropagation(); // clears the search first, a second Esc closes the flyout
              }
            }}
          />
          {query && (
            <button className="search-clear" onClick={() => { onQueryChange(''); input.current?.focus(); }} aria-label="Clear search">
              <CloseIcon size={14} />
            </button>
          )}
        </label>
      </div>

      {message && tracks.length === 0 ? (
        <div className="empty"><SearchIcon size={34} />{isLoading ? 'Searching…' : message}</div>
      ) : (
        <div className="bubble-stage">
          <BubbleRow
            listKey={listKey}
            isLoading={isLoading}
            selectedIndex={selectedIndex}
            items={tracks.map((track, index) => ({
              key: track.id + index,
              imageUrl: track.album.images[0]?.url,
              label: track.name,
              isPlaying: track.uri === playingTrackUri
            }))}
            onSelect={onSelect}
            onActivate={onPlay}
          />
          <section className="info">
            <div key={selected?.id ?? 'none'} className="fade-in">
              <h1>{selected?.name ?? ' '}</h1>
              <p>{selected ? selected.artists.map((artist) => artist.name).join(', ') : ' '}</p>
            </div>
            <div className="info-actions">
              {selected && (
                <>
                  <button className="pill primary" onClick={() => onPlay(selectedIndex)}><PlayIcon size={13} /> Play</button>
                  <button className="pill" onClick={onAddToPlaylist}><PlusIcon size={14} /> Add to playlist</button>
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
