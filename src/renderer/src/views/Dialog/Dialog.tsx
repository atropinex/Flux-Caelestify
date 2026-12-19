import type { ReactNode } from 'react';
import './Dialog.css';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  onTop?: boolean; // above everything, even the "Waiting for Spotify" screen
}

/** A small window in the middle of the screen. Clicking outside it closes it. */
export function Dialog({ title, onClose, children, onTop }: Props) {
  return (
    <div className={`dialog-backdrop${onTop ? ' on-top' : ''}`} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}
