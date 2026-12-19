import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type MouseEvent } from 'react';
import type { PlaybackState, Track } from '../../models/types';
import { useProgress } from '../../controllers/useProgress';
import { formatTime } from '../../utils/formatTime';
import { BubbleRow, type BubbleItem } from '../BubbleRow/BubbleRow';
import { CardVideo } from '../CardVideo/CardVideo';
import { IconButton } from '../IconButton/IconButton';
import { NextIcon, NoteIcon, PauseIcon, PlayIcon, PreviousIcon, RepeatIcon, ShuffleIcon, VolumeIcon } from '../Icons';
import './PlayerTab.css';

const VOLUME_DELAY_MS = 150;

interface Props {
  playback: PlaybackState | null;
  showVideo: boolean; // the "video background" setting
  isActive: boolean;  // this tab is open and the flyout is on screen, so a video may play
  previous: Track[];  // songs that played before, oldest first
  upcoming: Track[];  // what plays next, in order
  onSkipBy: (steps: number) => void; // go several songs forward (or back, when negative) in one go
  onTogglePlay: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onShuffle: () => void;
  onLoop: () => void;
  onSeek: (fraction: number) => void;
  onVolume: (percent: number) => void;
}

const SETTLE_MS = 2000; // how long the middle must stay put before that song starts (so you can browse first)

/**
 * The same bubbles as the Queue: songs that played before, the one playing now in the middle, and what comes next.
 * Bring another song to the middle (scroll, arrow keys or click) and it starts playing by itself.
 * Clicking the middle one pauses or resumes.
 */
function SongBubbles({ isActive, playback, previous, upcoming, onTogglePlay, onSkipBy }: { isActive: boolean; playback: PlaybackState | null; previous: Track[]; upcoming: Track[]; onTogglePlay: () => void; onSkipBy: (steps: number) => void }) {
  const current = playback?.track ?? null;
  const area = useRef<HTMLDivElement>(null);
  const items: BubbleItem[] = useMemo(() => {
    // The same song can show up twice (queued twice, repeat), so every bubble gets its own key.
    const seen = new Map<string, number>();
    const toItem = (track: Track, isPlaying?: boolean): BubbleItem => {
      const count = seen.get(track.uri) ?? 0;
      seen.set(track.uri, count + 1);
      return { key: count ? `${track.uri}#${count}` : track.uri, imageUrl: track.album.images[0]?.url, label: '', isPlaying };
    };
    // The playing song is added first so it always owns the plain key, whichever side a copy of it is on.
    const now = current ? toItem(current, playback?.isPlaying) : null;
    return [...previous.map((track) => toItem(track)), ...(now ? [now] : []), ...upcoming.map((track) => toItem(track))];
  }, [previous, upcoming, current, playback?.isPlaying]);

  const currentIndex = current ? previous.length : 0;
  // The selection is remembered as a SONG, not a position, so when the list slides (a song ended, the queue refreshed)
  // the middle stays on the same song and the row glides instead of jumping.
  const [selectedUri, setSelectedUri] = useState<string | null>(current?.uri ?? null);
  const found = selectedUri ? items.findIndex((item) => item.key === selectedUri) : -1;
  const selected = found >= 0 ? found : currentIndex;
  const waiting = useRef(false); // a skip was sent and the new song has not shown up yet
  const skip = useRef(onSkipBy);
  skip.current = onSkipBy;       // so the timer below is not restarted by every re-render

  // The song changed (it ended, or our skip arrived): the middle follows it.
  useEffect(() => {
    waiting.current = false;
    setSelectedUri(current?.uri ?? null);
  }, [current?.uri]);

  // Every action (a scroll tick, key, click) counts as "still busy": the timer below starts over each time.
  const [activity, setActivity] = useState(0);
  const touch = () => setActivity((value) => value + 1);
  const select = (index: number) => { touch(); setSelectedUri(items[index]?.key ?? null); };
  useEffect(() => {
    const element = area.current;
    if (!element) return;
    // Wheel ticks that do not move the row (at either end, or too small for a step) still mean "still scrolling".
    element.addEventListener('wheel', touch, { passive: true });
    element.addEventListener('pointerdown', touch);
    return () => { element.removeEventListener('wheel', touch); element.removeEventListener('pointerdown', touch); };
  }, []);

  // Once the middle has settled on another song, play it.
  useEffect(() => {
    if (selected === currentIndex || waiting.current || !current) return;
    const steps = selected - currentIndex;
    const timer = window.setTimeout(() => {
      waiting.current = true;
      skip.current(steps);
      // If nothing changed (the skip failed), go back to the real song.
      window.setTimeout(() => {
        if (waiting.current) { waiting.current = false; setSelectedUri(current.uri); }
      }, 4000);
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [selected, currentIndex, current?.uri, activity]);

  // Arrow keys move the middle while this tab is open.
  useEffect(() => {
    if (!isActive) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === 'ArrowLeft') select(Math.max(0, selected - 1));
      else if (event.key === 'ArrowRight') select(Math.min(items.length - 1, selected + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isActive, items, selected]);

  return (
    <div ref={area} className="song-bubbles" aria-label={current ? `Now playing: ${current.name}` : 'Nothing playing'}>
      {items.length === 0 ? (
        <div className="song-bubbles-empty"><NoteIcon size={44} /></div>
      ) : (
        <BubbleRow items={items} selectedIndex={selected} wheelTarget={area} onSelect={select} onActivate={onTogglePlay} />
      )}
    </div>
  );
}

/** The Player tab: the record, the song, the controls and the progress. */
export function PlayerTab({ playback, showVideo, isActive, previous, upcoming, onSkipBy, onTogglePlay, onNext, onPrevious, onShuffle, onLoop, onSeek, onVolume }: Props) {
  const positionMs = useProgress(playback); // only this tab re-renders as the time moves
  const [volume, setVolume] = useState(60);
  const volumeBeforeMute = useRef(50);
  const isDraggingVolume = useRef(false);
  const volumeTimer = useRef(0);

  // Follow the real volume, unless the user is moving the slider.
  useEffect(() => {
    if (playback && !isDraggingVolume.current) setVolume(playback.volume);
  }, [playback]);

  function handleVolumeChange(event: ChangeEvent<HTMLInputElement>) {
    const percent = Number(event.target.value);
    setVolume(percent);
    isDraggingVolume.current = true;

    // Wait a moment after the slider stops so we don't spam Spotify.
    window.clearTimeout(volumeTimer.current);
    volumeTimer.current = window.setTimeout(() => {
      onVolume(percent);
      isDraggingVolume.current = false;
    }, VOLUME_DELAY_MS);
  }

  /** Clicking the speaker mutes, clicking again goes back to the previous volume. */
  function toggleMute() {
    if (volume > 0) volumeBeforeMute.current = volume;
    const next = volume > 0 ? 0 : volumeBeforeMute.current || 50;
    setVolume(next);
    onVolume(next);
  }

  function handleSeekClick(event: MouseEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    onSeek(Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)));
  }

  const track = playback?.track;
  const durationMs = playback?.durationMs ?? 0;
  const progress = durationMs ? (positionMs / durationMs) * 100 : 0;
  const isPlaying = playback?.isPlaying ?? false;
  const repeat = playback?.repeatState ?? 'off';
  const loopLabel = repeat === 'context' ? 'Loop 1: playlist' : repeat === 'track' ? 'Loop 2: song' : 'Loop off';
  const volumeLevel = volume === 0 ? 'mute' : volume < 50 ? 'low' : 'high';
  const videoUrl = showVideo ? playback?.canvasUrl ?? null : null;

  return (
    <div className="player-tab">
      {/* The background: the song's looping video when it has one (and the setting is on), otherwise the plain theme. */}
      <div className={`player-bg${videoUrl ? ' with-video' : ''}`}>
        {videoUrl && <CardVideo key={videoUrl} url={videoUrl} isActive={isActive && isPlaying} />}
      </div>

      <SongBubbles isActive={isActive} playback={playback} previous={previous} upcoming={upcoming} onTogglePlay={onTogglePlay} onSkipBy={onSkipBy} />

      <div key={`meta-${track?.id}`} className="player-meta fade-in">
        <div className="track-title" title={track?.name}>{track?.name ?? 'Nothing playing'}</div>
        <div className="track-artist">
          {track ? track.artists.map((artist) => artist.name).join(', ') : 'Pick a song in Search or Playlists'}
        </div>
      </div>

      <div className="seek-row">
        <span>{formatTime(positionMs)}</span>
        <div className="seek" onClick={handleSeekClick}>
          <div className="seek-track">
            <div className="seek-progress" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <span>{formatTime(durationMs)}</span>
      </div>

      <div className="controls">
        <IconButton label="Shuffle" isActive={playback?.isShuffled} onClick={onShuffle}><ShuffleIcon size={19} /></IconButton>
        <IconButton label="Previous" onClick={onPrevious}><PreviousIcon size={24} /></IconButton>
        <button className="play-pause" onClick={onTogglePlay} title={isPlaying ? 'Pause' : 'Play'} aria-label={isPlaying ? 'Pause' : 'Play'}>
          <span key={isPlaying ? 'pause' : 'play'} className="pop">
            {isPlaying ? <PauseIcon size={26} /> : <PlayIcon size={26} />}
          </span>
        </button>
        <IconButton label="Next" onClick={onNext}><NextIcon size={24} /></IconButton>
        <IconButton label={loopLabel} isActive={repeat !== 'off'} onClick={onLoop}>
          <RepeatIcon size={19} />
          {repeat !== 'off' && <span className="loop-badge">{repeat === 'context' ? '1' : '2'}</span>}
        </IconButton>
      </div>

      <div className="volume">
        <IconButton label={volume === 0 ? 'Unmute' : 'Mute'} onClick={toggleMute}><VolumeIcon level={volumeLevel} size={18} /></IconButton>
        <input
          className="volume-slider"
          type="range"
          min={0}
          max={100}
          value={volume}
          style={{ '--value': `${volume}%` } as CSSProperties}
          onChange={handleVolumeChange}
          aria-label="Volume"
        />
      </div>
    </div>
  );
}
