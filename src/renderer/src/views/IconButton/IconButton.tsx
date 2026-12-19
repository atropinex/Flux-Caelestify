import type { ReactNode } from 'react';
import './IconButton.css';

interface Props {
  label: string;      // shown as a tooltip and read by screen readers
  onClick: () => void;
  isActive?: boolean; // highlighted, e.g. shuffle is on
  disabled?: boolean;
  children: ReactNode;
}

export function IconButton({ label, onClick, isActive = false, disabled = false, children }: Props) {
  return (
    <button className={`icon-button${isActive ? ' active' : ''}`} onClick={onClick} title={label} aria-label={label} disabled={disabled}>
      {children}
    </button>
  );
}
