import React, { useEffect, useState } from 'react';
import {
  Download,
  Pause,
  Play,
  Trash2,
  RefreshCw,
  CheckSquare,
  Square,
  Filter
} from 'lucide-react';
import { useStore } from '../services/store';
import clsx from 'clsx';

const stateLabels = {
  downloading: 'Downloading',
  uploading: 'Seeding',
  stalledDL: 'Stalled (DL)',
  stalledUP: 'Stalled (UP)',
  pausedDL: 'Paused',
  pausedUP: 'Paused',
  queuedDL: 'Queued',
  queuedUP: 'Queued',
  checking: 'Checking',
  error: 'Error',
  missingFiles: 'Missing Files',
  completed: 'Completed'
};

const stateColors = {
  downloading: 'badge-info',
  uploading: 'badge-success',
  stalledDL: 'badge-warning',
  stalledUP: 'badge-warning',
  pausedDL: 'bg-gray-500/20 text-gray-400',
  pausedUP: 'bg-gray-500/20 text-gray-400',
  queuedDL: 'bg-gray-500/20 text-gray-400',
  queuedUP: 'bg-gray-500/20 text-gray-400',
  checking: 'badge-info',
  error: 'badge-danger',
  missingFiles: 'badge-danger',
  completed: 'badge-success'
};

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatSpeed(bytesPerSec) {
  return formatBytes(bytesPerSec) + '/s';
}

function formatEta(seconds) {
  if (seconds === 8640000 || seconds <= 0) return '∞';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function Torrents() {
  const { torrents, loading, fetchTorrents, pauseTorrents, resumeTorrents, deleteTorrents } = useStore();
  const [selected, setSelected] = useState([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    // Initial fetch only — WebSocket handles real-time updates
    fetchTorrents();
  }, []);

  const filteredTorrents = torrents.filter(t => {
    if (filter === 'all') return true;
    if (filter === 'downloading') return t.state === 'downloading' || t.state === 'stalledDL';
    if (filter === 'seeding') return t.state === 'uploading' || t.state === 'stalledUP';
    if (filter === 'paused') return t.state === 'pausedDL' || t.state === 'pausedUP';
    if (filter === 'completed') return t.progress === 1;
    return true;
  });

  const toggleSelect = (hash) => {
    setSelected(prev =>
      prev.includes(hash)
        ? prev.filter(h => h !== hash)
        : [...prev, hash]
    );
  };

  const selectAll = () => {
    if (selected.length === filteredTorrents.length) {
      setSelected([]);
    } else {
      setSelected(filteredTorrents.map(t => t.hash));
    }
  };

  const handlePause = () => {
    if (selected.length > 0) {
      pauseTorrents(selected.join('|'));
      setSelected([]);
    }
  };

  const handleResume = () => {
    if (selected.length > 0) {
      resumeTorrents(selected.join('|'));
      setSelected([]);
    }
  };

  const handleDelete = (deleteFiles = false) => {
    if (selected.length > 0 && confirm(`Delete ${selected.length} torrent(s)?`)) {
      deleteTorrents(selected.join('|'), deleteFiles);
      setSelected([]);
    }
  };

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Torrents</h1>
          <p className="text-gray-400 mt-1">Manage your downloads</p>
        </div>
        <button
          onClick={fetchTorrents}
          className="btn-secondary"
          disabled={loading.torrents}
        >
          <RefreshCw className={clsx('w-4 h-4', loading.torrents && 'animate-spin')} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-gray-400" />
        {['all', 'downloading', 'seeding', 'paused', 'completed'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={clsx(
              'px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors',
              filter === f
                ? 'bg-accent-primary text-white'
                : 'bg-dark-700 text-gray-400 hover:text-white'
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Actions Bar */}
      {selected.length > 0 && (
        <div className="flex items-center gap-2 p-3 bg-dark-700 rounded-lg border border-dark-500 flex-wrap">
          <span className="text-sm text-gray-400 mr-4">
            {selected.length} selected
          </span>
          <button onClick={handleResume} className="btn-success text-sm py-1.5">
            <Play className="w-4 h-4" />
            Resume
          </button>
          <button onClick={handlePause} className="btn-secondary text-sm py-1.5">
            <Pause className="w-4 h-4" />
            Pause
          </button>
          <button onClick={() => handleDelete(false)} className="btn-danger text-sm py-1.5">
            <Trash2 className="w-4 h-4" />
            Remove
          </button>
          <button onClick={() => handleDelete(true)} className="btn-danger text-sm py-1.5">
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Delete with Files</span>
            <span className="sm:hidden">+ Files</span>
          </button>
        </div>
      )}

      {/* Mobile Card Layout */}
      <div className="md:hidden space-y-3">
        {filteredTorrents.map(torrent => {
          const progress = Math.round(torrent.progress * 100);
          const isSelected = selected.includes(torrent.hash);

          return (
            <div
              key={torrent.hash}
              onClick={() => toggleSelect(torrent.hash)}
              className={clsx(
                'card-hover cursor-pointer',
                isSelected && 'border-accent-primary/50'
              )}
            >
              <div className="flex items-start gap-3">
                <div className="pt-0.5">
                  {isSelected ? (
                    <CheckSquare className="w-4 h-4 text-accent-primary" />
                  ) : (
                    <Square className="w-4 h-4 text-gray-500" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{torrent.name}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className={clsx('badge text-xs', stateColors[torrent.state])}>
                      {stateLabels[torrent.state] || torrent.state}
                    </span>
                    <span className="text-xs text-gray-500">{formatBytes(torrent.size)}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex-1 h-2 bg-dark-600 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent-primary rounded-full transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-400 w-10 text-right">{progress}%</span>
                  </div>
                  <div className="flex items-center gap-4 mt-1.5 text-xs">
                    <span className="text-accent-info">↓ {formatSpeed(torrent.dlspeed)}</span>
                    <span className="text-accent-success">↑ {formatSpeed(torrent.upspeed)}</span>
                    <span className="text-gray-500">ETA: {formatEta(torrent.eta)}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {filteredTorrents.length === 0 && (
          <div className="text-center py-12">
            <Download className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-500">No torrents found</p>
          </div>
        )}
      </div>

      {/* Desktop Table Layout */}
      <div className="card overflow-hidden hidden md:block">
        <table className="w-full">
          <thead className="bg-dark-700/50">
            <tr>
              <th className="px-4 py-3 text-left">
                <button onClick={selectAll} className="text-gray-400 hover:text-white">
                  {selected.length === filteredTorrents.length && filteredTorrents.length > 0 ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>
              </th>
              <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-400">Name</th>
              <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-400">Size</th>
              <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-400">Progress</th>
              <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-400">Status</th>
              <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-400">Speed</th>
              <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-400">ETA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-600">
            {filteredTorrents.map(torrent => {
              const progress = Math.round(torrent.progress * 100);
              const isSelected = selected.includes(torrent.hash);

              return (
                <tr
                  key={torrent.hash}
                  className={clsx(
                    'hover:bg-dark-700/50 transition-colors cursor-pointer',
                    isSelected && 'bg-accent-primary/10'
                  )}
                  onClick={() => toggleSelect(torrent.hash)}
                >
                  <td className="px-4 py-3">
                    {isSelected ? (
                      <CheckSquare className="w-4 h-4 text-accent-primary" />
                    ) : (
                      <Square className="w-4 h-4 text-gray-500" />
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="max-w-md">
                      <p className="text-sm font-medium text-white truncate">{torrent.name}</p>
                      <p className="text-xs text-gray-500">{torrent.category || 'No category'}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-300">
                    {formatBytes(torrent.size)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 bg-dark-600 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-accent-primary rounded-full transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-400 w-10">{progress}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={clsx('badge', stateColors[torrent.state])}>
                      {stateLabels[torrent.state] || torrent.state}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div>
                      <span className="text-accent-info">↓ {formatSpeed(torrent.dlspeed)}</span>
                    </div>
                    <div>
                      <span className="text-accent-success">↑ {formatSpeed(torrent.upspeed)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-300">
                    {formatEta(torrent.eta)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filteredTorrents.length === 0 && (
          <div className="text-center py-12">
            <Download className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-500">No torrents found</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Torrents;
