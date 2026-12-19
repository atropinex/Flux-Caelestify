import type { ReactNode } from 'react';
import { TABS, type Tab } from '../../controllers/useTabs';
import { DiscIcon, LibraryIcon, QueueIcon, SearchIcon, SettingsIcon } from '../Icons';

const LABELS: Record<Tab, { text: string; icon: ReactNode }> = {
  player: { text: 'Player', icon: <DiscIcon size={19} /> },
  search: { text: 'Search', icon: <SearchIcon size={19} /> },
  queue: { text: 'Queue', icon: <QueueIcon size={19} /> },
  playlists: { text: 'Playlists', icon: <LibraryIcon size={19} /> },
  settings: { text: 'Settings', icon: <SettingsIcon size={19} /> }
};

interface Props {
  tab: Tab;
  onChange: (tab: Tab) => void;
}

/** The five tabs along the top of the flyout. The line under the open one slides between them. */
export function TabBar({ tab, onChange }: Props) {
  return (
    <nav className="tabbar" role="tablist">
      {TABS.map((id) => (
        <button key={id} role="tab" aria-selected={tab === id} className={`tab${tab === id ? ' active' : ''}`} onClick={() => onChange(id)}>
          {LABELS[id].icon}
          {LABELS[id].text}
        </button>
      ))}
      <span className="tab-indicator" style={{ '--index': TABS.indexOf(tab) } as React.CSSProperties} />
    </nav>
  );
}
