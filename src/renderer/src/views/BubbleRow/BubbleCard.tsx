import { memo, type CSSProperties } from 'react';

interface Props {
  index: number;
  imageUrl?: string;
  label: string;
  itemKey?: string; // identifies the song, so tests (and the row) can follow one bubble
  isSelected: boolean;
  isPlaying: boolean;     // shows the moving bars
  entranceDelay: number;  // bubbles further from the middle appear a little later
  register: (index: number, element: HTMLDivElement | null) => void;
  onClick: (index: number) => void;
}

/**
 * One bubble: a round cover with the name over it. Where it sits, how big it is and how bright its ring glows are
 * set by the row (see bubbleLayout.ts), not here, so this only re-renders when its own content changes.
 */
export const BubbleCard = memo(function BubbleCard({ index, itemKey, imageUrl, label, isSelected, isPlaying, entranceDelay, register, onClick }: Props) {
  return (
    <div
      ref={(element) => register(index, element)}
      role="button"
      title={label}
      data-src={imageUrl}
      data-key={itemKey}
      className={`bubble${isSelected ? ' selected' : ''}${isPlaying ? ' playing' : ''}`}
      style={{ '--d': entranceDelay } as CSSProperties}
      onClick={() => onClick(index)}
    >
      <div className="bubble-art">
        {!imageUrl && <span className="bubble-initial">{label.charAt(0).toUpperCase()}</span>}
        <span className="bubble-shade" />
        {isPlaying && <span className="eq" aria-label="Playing"><i /><i /><i /></span>}
        <span className="bubble-label">{label}</span>
      </div>
    </div>
  );
});
