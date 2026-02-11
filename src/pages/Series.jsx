import React, { useEffect, useState } from 'react';
import { 
  Tv, 
  Search, 
  RefreshCw, 
  Play,
  Trash2,
  Calendar,
  HardDrive,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { useStore } from '../services/store';
import { sonarr } from '../services/api';
import clsx from 'clsx';

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function SeriesCard({ series, onSearch, onRefresh }) {
  const [expanded, setExpanded] = useState(false);
  const hasFile = series.statistics?.percentOfEpisodes > 0;
  const percentage = Math.round(series.statistics?.percentOfEpisodes || 0);

  return (
    <div className="card-hover">
      <div className="flex gap-4">
        {/* Poster */}
        <div className="w-24 h-36 bg-dark-700 rounded-lg overflow-hidden flex-shrink-0">
          {series.images?.find(i => i.coverType === 'poster') ? (
            <img
              src={series.images.find(i => i.coverType === 'poster').remoteUrl}
              alt={series.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Tv className="w-8 h-8 text-gray-600" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-white truncate">{series.title}</h3>
              <p className="text-sm text-gray-400">{series.year} • {series.network}</p>
            </div>
            <div className="flex items-center gap-1">
              {series.monitored ? (
                <CheckCircle className="w-4 h-4 text-accent-success" />
              ) : (
                <XCircle className="w-4 h-4 text-gray-500" />
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 mt-3 text-sm">
            <div className="flex items-center gap-1 text-gray-400">
              <Calendar className="w-4 h-4" />
              <span>{series.statistics?.seasonCount || 0} seasons</span>
            </div>
            <div className="flex items-center gap-1 text-gray-400">
              <HardDrive className="w-4 h-4" />
              <span>{formatBytes(series.statistics?.sizeOnDisk)}</span>
            </div>
          </div>

          {/* Progress */}
          <div className="mt-3">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-gray-400">
                {series.statistics?.episodeFileCount || 0} / {series.statistics?.episodeCount || 0} episodes
              </span>
              <span className={percentage === 100 ? 'text-accent-success' : 'text-accent-primary'}>
                {percentage}%
              </span>
            </div>
            <div className="h-1.5 bg-dark-600 rounded-full overflow-hidden">
              <div
                className={clsx(
                  'h-full rounded-full transition-all',
                  percentage === 100 ? 'bg-accent-success' : 'bg-accent-primary'
                )}
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 mt-3">
            <button
              onClick={() => onSearch(series.id)}
              className="btn-primary text-xs py-1.5"
            >
              <Search className="w-3 h-3" />
              Search
            </button>
            <button
              onClick={() => onRefresh(series.id)}
              className="btn-secondary text-xs py-1.5"
            >
              <RefreshCw className="w-3 h-3" />
              Refresh
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Series() {
  const { series, loading, fetchSeries, searchSeriesEpisodes, addNotification } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchSeries();
  }, []);

  const handleSearch = async (seriesId) => {
    searchSeriesEpisodes(seriesId);
  };

  const handleRefresh = async (seriesId) => {
    try {
      await sonarr.refreshSeries(seriesId);
      addNotification({ type: 'success', message: 'Refresh started' });
    } catch (error) {
      addNotification({ type: 'error', message: 'Failed to refresh' });
    }
  };

  const filteredSeries = series.filter(s => {
    const matchesSearch = s.title.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;
    
    if (filter === 'all') return true;
    if (filter === 'monitored') return s.monitored;
    if (filter === 'unmonitored') return !s.monitored;
    if (filter === 'missing') return (s.statistics?.episodeFileCount || 0) < (s.statistics?.episodeCount || 0);
    if (filter === 'complete') return s.statistics?.percentOfEpisodes === 100;
    return true;
  });

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">TV Series</h1>
          <p className="text-gray-400 mt-1">{series.length} shows in library</p>
        </div>
        <button
          onClick={fetchSeries}
          className="btn-secondary"
          disabled={loading.series}
        >
          <RefreshCw className={clsx('w-4 h-4', loading.series && 'animate-spin')} />
          Refresh
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search series..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input w-full pl-10"
          />
        </div>
        <div className="flex items-center gap-2">
          {['all', 'monitored', 'missing', 'complete'].map(f => (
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
      </div>

      {/* Series Grid */}
      {loading.series ? (
        <div className="text-center py-12">
          <RefreshCw className="w-8 h-8 text-accent-primary mx-auto animate-spin" />
          <p className="text-gray-400 mt-4">Loading series...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredSeries.map(s => (
            <SeriesCard
              key={s.id}
              series={s}
              onSearch={handleSearch}
              onRefresh={handleRefresh}
            />
          ))}
        </div>
      )}

      {!loading.series && filteredSeries.length === 0 && (
        <div className="text-center py-12">
          <Tv className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-500">No series found</p>
        </div>
      )}
    </div>
  );
}

export default Series;
