import { useEffect, useState } from 'react';
import type { Playlist, Track } from '../models/types';
import { fetchPlaylistTracks, searchTracks } from '../models/libraryService';
import { describeError } from '../models/spotifyApi';

const SEARCH_DELAY_MS = 400;   // wait until the user stops typing
const PLAYLIST_DELAY_MS = 120; // a tiny pause so a quick open-and-back does not load anything
const CACHE_LIMIT = 40;

/** Where a list of songs comes from. */
export type TrackSource = { kind: 'playlist'; playlist: Playlist } | { kind: 'search'; query: string } | null;

// Songs that were already loaded, so coming back to a playlist is instant. Cleared when songs are added.
const cache = new Map<string, Track[]>();
let cacheVersion = 0;

function remember(playlistId: string, tracks: Track[]): void {
  cache.delete(playlistId);
  cache.set(playlistId, tracks);
  if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value as string); // forget the oldest
}

/**
 * A list of songs: the songs of one playlist, or search results. `listKey` changes exactly when a new list
 * arrives, which is what triggers the entrance animation of the bubbles.
 * A null source (nothing opened, empty search box) gives an empty list and loads nothing.
 */
export function useTrackList(source: TrackSource, onError: (message: string) => void, version = 0) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [listKey, setListKey] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const query = source?.kind === 'search' ? source.query.trim() : '';
  const playlistId = source?.kind === 'playlist' ? source.playlist.id : '';
  const key = query ? `search:${query}` : playlistId ? `playlist:${playlistId}` : '';

  useEffect(() => {
    if (version !== cacheVersion) {
      cache.clear();
      cacheVersion = version;
    }
    if (!key) {
      setTracks([]);
      setListKey('');
      setIsLoading(false);
      setHasFailed(false);
      return;
    }

    let isCancelled = false;
    if (query) setIsLoading(true); // typing shows "Searching…" right away

    const timer = setTimeout(() => {
      const cached = playlistId ? cache.get(playlistId) : undefined;
      if (cached) {
        setTracks(cached);
        setListKey(key);
        setIsLoading(false);
        setHasFailed(false);
        return;
      }

      setIsLoading(true);
      setHasFailed(false);
      const request = query ? searchTracks(query) : fetchPlaylistTracks(playlistId);
      request
        .then((loaded) => {
          if (isCancelled) return;
          if (playlistId) remember(playlistId, loaded);
          setTracks(loaded);
          setListKey(key);
        })
        .catch((error) => {
          if (isCancelled) return;
          setTracks([]);
          setListKey(key);
          setHasFailed(true);
          onError(describeError(error));
        })
        .finally(() => !isCancelled && setIsLoading(false));
    }, query ? SEARCH_DELAY_MS : PLAYLIST_DELAY_MS);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [key, onError, version]); // version changes when songs were added

  return { tracks, listKey, isLoading, hasFailed };
}
