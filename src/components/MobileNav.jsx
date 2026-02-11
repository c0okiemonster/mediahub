import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Download, Search, Subtitles, MoreHorizontal } from 'lucide-react';
import clsx from 'clsx';

const items = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/torrents', label: 'Torrents', icon: Download },
  { path: '/search', label: 'Search', icon: Search },
  { path: '/subtitles', label: 'Subtitles', icon: Subtitles }
];

function MobileNav({ onMoreClick }) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-dark-800 border-t border-dark-600 safe-area-bottom">
      <div className="flex items-center justify-around h-16">
        {items.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              clsx(
                'flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors min-w-0',
                isActive
                  ? 'text-accent-primary'
                  : 'text-gray-500'
              )
            }
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-medium">{label}</span>
          </NavLink>
        ))}
        <button
          onClick={onMoreClick}
          className="flex flex-col items-center gap-1 px-3 py-2 rounded-lg text-gray-500 transition-colors"
        >
          <MoreHorizontal className="w-5 h-5" />
          <span className="text-[10px] font-medium">More</span>
        </button>
      </div>
    </nav>
  );
}

export default MobileNav;
