import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Download,
  Tv,
  Film,
  MessageSquare,
  Search,
  Activity,
  Subtitles,
  Clock,
  CheckCircle,
  XCircle,
  X
} from 'lucide-react';
import { useStore } from '../services/store';
import clsx from 'clsx';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/torrents', label: 'Torrents', icon: Download },
  { path: '/series', label: 'TV Series', icon: Tv },
  { path: '/movies', label: 'Movies', icon: Film },
  { path: '/requests', label: 'Requests', icon: MessageSquare },
  { path: '/search', label: 'Search', icon: Search },
  { path: '/subtitles', label: 'Subtitles', icon: Subtitles },
  { path: '/activity', label: 'Activity', icon: Clock }
];

const services = [
  { key: 'sonarr', label: 'Sonarr', color: 'bg-blue-500' },
  { key: 'radarr', label: 'Radarr', color: 'bg-amber-500' },
  { key: 'overseerr', label: 'Overseerr', color: 'bg-purple-500' },
  { key: 'qbittorrent', label: 'qBittorrent', color: 'bg-sky-500' },
  { key: 'bazarr', label: 'Bazarr', color: 'bg-green-500' },
  { key: 'plex', label: 'Plex', color: 'bg-orange-500' }
];

function Sidebar({ isOpen, onClose }) {
  const { health, loading } = useStore();

  return (
    <>
      {/* Backdrop for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      <aside className={clsx(
        'fixed left-0 top-0 w-64 h-screen bg-dark-800 border-r border-dark-600 flex flex-col z-50 transition-transform duration-300',
        'md:translate-x-0',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        {/* Logo */}
        <div className="p-6 border-b border-dark-600 flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-white flex items-center gap-2">
            <Activity className="w-7 h-7 text-accent-primary" />
            Media Hub
          </h1>
          <button
            onClick={onClose}
            className="md:hidden p-1 rounded text-gray-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              onClick={onClose}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200',
                  isActive
                    ? 'bg-accent-primary/20 text-accent-primary border border-accent-primary/30'
                    : 'text-gray-400 hover:text-white hover:bg-dark-700'
                )
              }
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Service Status */}
        <div className="p-4 border-t border-dark-600">
          <h2 className="text-xs uppercase tracking-wider text-gray-500 mb-3 px-2">
            Services {loading.health && <span className="animate-pulse">•</span>}
          </h2>
          <div className="space-y-2">
            {services.map(({ key, label, color }) => (
              <div
                key={key}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-dark-700/50"
              >
                <div className="flex items-center gap-2">
                  <div className={clsx('w-2 h-2 rounded-full', color)} />
                  <span className="text-sm text-gray-300">{label}</span>
                </div>
                {health[key] ? (
                  <CheckCircle className="w-4 h-4 text-accent-success" />
                ) : (
                  <XCircle className="w-4 h-4 text-accent-danger" />
                )}
              </div>
            ))}
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
