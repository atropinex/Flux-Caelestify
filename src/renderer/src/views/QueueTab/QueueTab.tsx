import './QueueTab.css';
import { useSettled } from '../../controllers/useSettled';
import type { QueueInfo, Track } from '../../models/types';
import { BubbleRow } from '../BubbleRow/BubbleRow';
import { QueueIcon, TrashIcon } from '../Icons';

interface Props {
  queue: QueueInfo | null;
  isLoading: boolean;
  error: string | null;
  contextName: string; // the playlist it is playing from, if known
  selectedIndex: number;
  onSelect: (index: number) => void;
  onClear: () => void;
}

interface QueueEntry {
  track: Track;
  section: string;
  isCurrent: boolean;
}

/** The queue as one list of bubbles: what is playing, then the songs you queued, then what comes next. */
export function toQueueEntries(queue: QueueInfo | null, contextName: string): QueueEntry[] {
  if (!queue) return [];
  return [
    ...(queue.current ? [{ track: queue.current, section: 'Now playing', isCurrent: true }] : []),
    ...queue.queued.map((track) => ({ track, section: 'In your queue', isCurrent: false })),
    ...queue.upNext.map((track) => ({ track, section: contextName ? `Next from ${contextName}` : 'Next up', isCurrent: false }))
  ];
}

/** The Queue tab. "Clear" removes the songs you added by hand; what comes next from the playlist is the playlist's. */
export function QueueTab({ queue, isLoading, error, contextName, selectedIndex, onSelect, onClear }: Props) {
  const entries = toQueueEntries(queue, contextName);
  const selected = useSettled(entries[selectedIndex], 110);
  const queuedCount = queue?.queued.length ?? 0;

  return (
    <>
      <div className="tab-head">
        <h2>Queue{entries.length > 0 && <small>{queuedCount > 0 ? `${queuedCount} queued` : 'nothing queued'}</small>}</h2>
        <button className="pill" onClick={onClear} disabled={queuedCount === 0}><TrashIcon size={14} /> Clear</button>
      </div>

      {error && <p className="note error" style={{ padding: '0 22px' }}>{error}</p>}

      {entries.length === 0 ? (
        <div className="empty">
          <QueueIcon size={34} />
          {!queue && !error && isLoading ? 'Loading…' : 'The queue is empty. Play something and what comes next shows up here.'}
        </div>
      ) : (
        <div className="bubble-stage">
          <BubbleRow
            listKey={entries.map((entry) => entry.track.uri).join('|')}
            selectedIndex={selectedIndex}
            items={entries.map((entry, index) => ({
              key: entry.track.uri + index,
              imageUrl: entry.track.album.images[0]?.url,
              label: entry.track.name,
              isPlaying: entry.isCurrent
            }))}
            onSelect={onSelect}
            onActivate={() => {}} // nothing to do with a queued song, so clicking the middle one does nothing
          />
          <section className="info">
            <div key={selected?.track.uri ?? 'none'} className="fade-in">
              <h1>{selected?.track.name ?? ' '}</h1>
              <p>{selected ? selected.track.artists.map((artist) => artist.name).join(', ') : ' '}</p>
              <p className="queue-section">{selected?.section ?? ' '}</p>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
