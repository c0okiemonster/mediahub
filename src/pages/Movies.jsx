import React, { useEffect, useState } from 'react';
import { 
  Film, 
  Search, 
  RefreshCw, 
  HardDrive,
  CheckCircle,
  XCircle,
  Download,
  Star
} from 'lucide-react';
import { useStore } from '../services/store';
import { radarr } from '../services/api';
import clsx from 'clsx';

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function MovieCard({ movie, onSearch, onRefresh }) {
  const hasFile = movie.hasFile;

  return (
    <div className="card-hover">
      <div className="flex gap-4">
        {/* Poster */}
        <div className="w-24 h-36 bg-dark-700 rounded-lg overflow-hidden flex-shrink-0">
          {movie.images?.find(i => i.coverType === 'poster') ? (
            <img
              src={movie.images.find(i => i.coverType === 'poster').remoteUrl}
              alt={movie.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Film className="w-8 h-8 text-gray-600" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-white truncate">{movie.title}</h3>
              <p className="text-sm text-gray-400">{movie.year} • {movie.runtime} min</p>
            </div>
            <div className="flex items-center gap-2">
              {movie.ratings?.imdb?.value && (
                <div className="flex items-center gap-1 text-amber-400">
                  <Star className="w-3 h-3 fill-current" />
                  <span className="text-xs">{movie.ratings.imdb.value.toFixed(1)}</span>
                </div>
              )}
              {movie.monitored ? (
                <CheckCircle className="w-4 h-4 text-accent-success" />
              ) : (
                <XCircle className="w-4 h-4 text-gray-500" />
              )}
            </div>
          </div>

          {/* Genres */}
          <div className="flex flex-wrap gap-1 mt-2">
            {movie.genres?.slice(0, 3).map(genre => (
              <span key={genre} className="px-2 py-0.5 text-xs bg-dark-600 text-gray-400 rounded">
                {genre}
              </span>
            ))}
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 mt-3 text-sm">
            <div className="flex items-center gap-1 text-gray-400">
              <HardDrive className="w-4 h-4" />
              <span>{formatBytes(movie.sizeOnDisk)}</span>
            </div>
            {hasFile ? (
              <span className="badge-success">Downloaded</span>
            ) : movie.monitored ? (
              <span className="badge-warning">Missing</span>
            ) : (
              <span className="badge bg-gray-500/20 text-gray-400">Not Monitored</span>
            )}
          </div>

          {/* Quality */}
          {movie.movieFile && (
            <p className="text-xs text-gray-500 mt-2">
              {movie.movieFile.quality?.quality?.name} • {movie.movieFile.mediaInfo?.videoCodec}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 mt-3">
            <button
              onClick={() => onSearch(movie.id)}
              className="btn-primary text-xs py-1.5"
              disabled={hasFile}
            >
              <Search className="w-3 h-3" />
              {hasFile ? 'Downloaded' : 'Search'}
            </button>
            <button
              onClick={() => onRefresh(movie.id)}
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

function Movies() {
  const { movies, loading, fetchMovies, searchMovie, addNotification } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchMovies();
  }, []);

  const handleSearch = async (movieId) => {
    searchMovie(movieId);
  };

  const handleRefresh = async (movieId) => {
    try {
      await radarr.refreshMovie([movieId]);
      addNotification({ type: 'success', message: 'Refresh started' });
    } catch (error) {
      addNotification({ type: 'error', message: 'Failed to refresh' });
    }
  };

  const filteredMovies = movies.filter(m => {
    const matchesSearch = m.title.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;
    
    if (filter === 'all') return true;
    if (filter === 'monitored') return m.monitored;
    if (filter === 'unmonitored') return !m.monitored;
    if (filter === 'missing') return !m.hasFile && m.monitored;
    if (filter === 'downloaded') return m.hasFile;
    return true;
  });

  const stats = {
    total: movies.length,
    downloaded: movies.filter(m => m.hasFile).length,
    missing: movies.filter(m => !m.hasFile && m.monitored).length,
    totalSize: movies.reduce((acc, m) => acc + (m.sizeOnDisk || 0), 0)
  };

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Movies</h1>
          <p className="text-gray-400 mt-1">
            {stats.downloaded} downloaded • {stats.missing} missing • {formatBytes(stats.totalSize)}
          </p>
        </div>
        <button
          onClick={fetchMovies}
          className="btn-secondary"
          disabled={loading.movies}
        >
          <RefreshCw className={clsx('w-4 h-4', loading.movies && 'animate-spin')} />
          Refresh
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search movies..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input w-full pl-10"
          />
        </div>
        <div className="flex items-center gap-2">
          {['all', 'monitored', 'missing', 'downloaded'].map(f => (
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

      {/* Movies Grid */}
      {loading.movies ? (
        <div className="text-center py-12">
          <RefreshCw className="w-8 h-8 text-accent-primary mx-auto animate-spin" />
          <p className="text-gray-400 mt-4">Loading movies...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredMovies.map(movie => (
            <MovieCard
              key={movie.id}
              movie={movie}
              onSearch={handleSearch}
              onRefresh={handleRefresh}
            />
          ))}
        </div>
      )}

      {!loading.movies && filteredMovies.length === 0 && (
        <div className="text-center py-12">
          <Film className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-500">No movies found</p>
        </div>
      )}
    </div>
  );
}

export default Movies;
