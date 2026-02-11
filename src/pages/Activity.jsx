import React, { useEffect, useState } from 'react';
import {
  Activity as ActivityIcon,
  Heart,
  Download,
  MessageSquare,
  Subtitles,
  Server,
  RefreshCw
} from 'lucide-react';
import { useStore } from '../services/store';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';

const typeConfig = {
  health: { icon: Heart, color: 'text-red-400', bg: 'bg-red-500/20' },
  download: { icon: Download, color: 'text-sky-400', bg: 'bg-sky-500/20' },
  request: { icon: MessageSquare, color: 'text-purple-400', bg: 'bg-purple-500/20' },
  subtitle: { icon: Subtitles, color: 'text-green-400', bg: 'bg-green-500/20' },
  default: { icon: Server, color: 'text-gray-400', bg: 'bg-gray-500/20' }
};

const filters = [
  { id: 'all', label: 'All' },
  { id: 'health', label: 'Health' },
  { id: 'download', label: 'Downloads' },
  { id: 'request', label: 'Requests' },
  { id: 'subtitle', label: 'Subtitles' }
];

function Activity() {
  const { activityEvents, fetchActivity } = useStore();
  const [activeFilter, setActiveFilter] = useState('all');

  useEffect(() => {
    fetchActivity();
  }, []);

  const filtered = activeFilter === 'all'
    ? activityEvents
    : activityEvents.filter(e => e.type === activeFilter);

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Activity</h1>
          <p className="text-gray-400 mt-1">Recent events across all services</p>
        </div>
        <button onClick={fetchActivity} className="btn-secondary">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2">
        {filters.map(f => (
          <button
            key={f.id}
            onClick={() => setActiveFilter(f.id)}
            className={clsx(
              'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
              activeFilter === f.id
                ? 'bg-accent-primary text-white'
                : 'bg-dark-700 text-gray-400 hover:text-white'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Events List */}
      <div className="space-y-2">
        {filtered.length > 0 ? filtered.map(event => {
          const config = typeConfig[event.type] || typeConfig.default;
          const Icon = config.icon;

          return (
            <div key={event.id} className="card-hover">
              <div className="flex items-center gap-4">
                <div className={clsx('p-2 rounded-lg', config.bg)}>
                  <Icon className={clsx('w-4 h-4', config.color)} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white">{event.title}</p>
                  <p className="text-xs text-gray-500">{event.message}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs text-gray-500 capitalize">{event.service}</span>
                  {event.timestamp && (
                    <p className="text-xs text-gray-600">
                      {formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        }) : (
          <div className="text-center py-12">
            <ActivityIcon className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-500">No activity events yet</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Activity;
