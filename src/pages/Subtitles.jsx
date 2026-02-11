import React, { useEffect, useState } from 'react';
import { Subtitles as SubtitlesIcon, Tv, Film, Clock, Search, AlertTriangle, CheckCircle, Globe, ChevronDown, ChevronRight, RefreshCw, Loader2, Download } from 'lucide-react';
import { useStore } from '../services/store';
import { bazarr } from '../services/api';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';

function EpisodeRow({ episode, onSearch }) {
  const [searching, setSearching] = useState(false);
  const missing = episode.missing_subtitles || [];
  const existing = episode.subtitles || [];

  const handleSearch = async () => {
    setSearching(true);
    try {
      await onSearch(episode);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 bg-dark-800/50 hover:bg-dark-700/50 transition-colors">
      <div className="w-16 text-xs text-gray-500 shrink-0">
        S{String(episode.season).padStart(2, '0')}E{String(episode.episode).padStart(2, '0')}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-300 truncate">{episode.title || 'TBA'}</p>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          {existing.length > 0 && existing.map((sub, i) => (
            <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-accent-success/20 text-accent-success">
              {sub.name || sub.code2 || sub.code3 || 'Sub'}
            </span>
          ))}
          {missing.length > 0 && missing.map((lang, i) => (
            <span key={`m-${i}`} className="text-[10px] px-1.5 py-0.5 rounded bg-accent-danger/20 text-accent-danger">
              {lang.name || lang.code2 || lang.code3 || 'Missing'}
            </span>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {missing.length > 0 && (
          <button
            onClick={handleSearch}
            disabled={searching}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-accent-primary/20 text-accent-primary hover:bg-accent-primary/30 transition-colors disabled:opacity-50"
          >
            {searching ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3" />}
            Search
          </button>
        )}
        {missing.length === 0 && existing.length > 0 && (
          <span className="text-xs text-accent-success"><CheckCircle className="w-3.5 h-3.5" /></span>
        )}
      </div>
    </div>
  );
}

function SeriesCard({ series, addNotification }) {
  const [expanded, setExpanded] = useState(false);
  const [episodes, setEpisodes] = useState([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [searchingAll, setSearchingAll] = useState(false);
  const missingCount = series.episodeMissingCount || series.missing_subtitles?.length || 0;

  const loadEpisodes = async () => {
    if (episodes.length > 0) {
      setExpanded(!expanded);
      return;
    }
    setExpanded(true);
    setLoadingEpisodes(true);
    try {
      const data = await bazarr.getEpisodes(series.sonarrSeriesId);
      const eps = data?.data || data || [];
      setEpisodes(eps);
    } catch (err) {
      addNotification({ type: 'error', message: `Failed to load episodes for ${series.title}` });
    } finally {
      setLoadingEpisodes(false);
    }
  };

  const handleSearchAll = async (e) => {
    e.stopPropagation();
    setSearchingAll(true);
    try {
      await bazarr.searchWantedSeries();
      addNotification({ type: 'success', message: `Subtitle search triggered for series` });
    } catch (err) {
      addNotification({ type: 'error', message: 'Failed to trigger subtitle search' });
    } finally {
      setSearchingAll(false);
    }
  };

  const handleEpisodeSearch = async (episode) => {
    try {
      const lang = episode.missing_subtitles?.[0];
      await bazarr.searchSubtitles(episode.sonarrEpisodeId, 'episode', lang?.code2 || lang?.code3 || 'en');
      addNotification({ type: 'success', message: `Searching subtitles for ${episode.title || 'episode'}` });
    } catch (err) {
      addNotification({ type: 'error', message: `Subtitle search failed for ${episode.title || 'episode'}` });
    }
  };

  return (
    <div className="rounded-xl border border-dark-600 overflow-hidden bg-dark-800">
      <div
        onClick={loadEpisodes}
        className="flex items-center gap-4 p-4 cursor-pointer hover:bg-dark-700/50 transition-colors"
      >
        <div className="p-2 rounded-lg bg-blue-500/20 shrink-0">
          <Tv className="w-5 h-5 text-blue-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">{series.title}</p>
          <div className="flex items-center gap-3 mt-1">
            {series.profileId && (
              <span className="text-xs text-gray-500">
                <Globe className="w-3 h-3 inline mr-1" />
                {series.languages?.map(l => l.name).join(', ') || 'Default'}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {missingCount > 0 ? (
            <>
              <button
                onClick={handleSearchAll}
                disabled={searchingAll}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-accent-primary/20 text-accent-primary hover:bg-accent-primary/30 transition-colors disabled:opacity-50"
              >
                {searchingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">Search Missing</span>
              </button>
              <span className="badge badge-warning">
                <AlertTriangle className="w-3 h-3 inline mr-1" />
                {missingCount} missing
              </span>
            </>
          ) : (
            <span className="badge badge-success">
              <CheckCircle className="w-3 h-3 inline mr-1" />
              Complete
            </span>
          )}
          {expanded ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-dark-700 divide-y divide-dark-700/50">
          {loadingEpisodes ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="w-5 h-5 animate-spin text-accent-primary" />
              <span className="ml-2 text-sm text-gray-400">Loading episodes...</span>
            </div>
          ) : episodes.length > 0 ? (
            episodes
              .sort((a, b) => {
                if (a.season !== b.season) return b.season - a.season;
                return b.episode - a.episode;
              })
              .map((ep, i) => (
                <EpisodeRow key={ep.sonarrEpisodeId || i} episode={ep} onSearch={handleEpisodeSearch} />
              ))
          ) : (
            <div className="py-4 text-center text-sm text-gray-500">No episodes found</div>
          )}
        </div>
      )}
    </div>
  );
}

function MovieCard({ movie, addNotification }) {
  const [searching, setSearching] = useState(false);
  const missing = movie.missing_subtitles || [];
  const existing = movie.subtitles || [];

  const handleSearch = async (e) => {
    e.stopPropagation();
    setSearching(true);
    try {
      const lang = missing[0];
      await bazarr.searchSubtitles(movie.radarrId, 'movie', lang?.code2 || lang?.code3 || 'en');
      addNotification({ type: 'success', message: `Searching subtitles for ${movie.title}` });
    } catch (err) {
      addNotification({ type: 'error', message: `Subtitle search failed for ${movie.title}` });
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="rounded-xl border border-dark-600 overflow-hidden bg-dark-800">
      <div className="flex items-center gap-4 p-4">
        <div className="p-2 rounded-lg bg-amber-500/20 shrink-0">
          <Film className="w-5 h-5 text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">{movie.title}</p>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {movie.languages?.length > 0 && (
              <span className="text-xs text-gray-500">
                <Globe className="w-3 h-3 inline mr-1" />
                {movie.languages.map(l => l.name).join(', ')}
              </span>
            )}
            {existing.length > 0 && existing.map((sub, i) => (
              <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-accent-success/20 text-accent-success">
                {sub.name || sub.code2 || sub.code3 || 'Sub'}
              </span>
            ))}
            {missing.length > 0 && missing.map((lang, i) => (
              <span key={`m-${i}`} className="text-[10px] px-1.5 py-0.5 rounded bg-accent-danger/20 text-accent-danger">
                {lang.name || lang.code2 || lang.code3 || 'Missing'}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {missing.length > 0 ? (
            <>
              <button
                onClick={handleSearch}
                disabled={searching}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-accent-primary/20 text-accent-primary hover:bg-accent-primary/30 transition-colors disabled:opacity-50"
              >
                {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">Search</span>
              </button>
              <span className="badge badge-warning">
                <AlertTriangle className="w-3 h-3 inline mr-1" />
                {missing.length} missing
              </span>
            </>
          ) : (
            <span className="badge badge-success">
              <CheckCircle className="w-3 h-3 inline mr-1" />
              Complete
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function Subtitles() {
  const { bazarrSeries, bazarrMovies, subtitleHistory, fetchBazarrSeries, fetchBazarrMovies, fetchSubtitleHistory, addNotification } = useStore();
  const [tab, setTab] = useState('series');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [searchingAllSeries, setSearchingAllSeries] = useState(false);
  const [searchingAllMovies, setSearchingAllMovies] = useState(false);

  useEffect(() => {
    fetchBazarrSeries();
    fetchBazarrMovies();
    fetchSubtitleHistory();
  }, []);

  const tabs = [
    { id: 'series', label: 'Series', icon: Tv },
    { id: 'movies', label: 'Movies', icon: Film },
    { id: 'history', label: 'History', icon: Clock }
  ];

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchBazarrSeries(), fetchBazarrMovies(), fetchSubtitleHistory()]);
    setRefreshing(false);
    addNotification({ type: 'success', message: 'Subtitle data refreshed' });
  };

  const handleSearchAllSeries = async () => {
    setSearchingAllSeries(true);
    try {
      await bazarr.searchWantedSeries();
      addNotification({ type: 'success', message: 'Searching missing subtitles for all series...' });
    } catch {
      addNotification({ type: 'error', message: 'Failed to trigger series subtitle search' });
    } finally {
      setSearchingAllSeries(false);
    }
  };

  const handleSearchAllMovies = async () => {
    setSearchingAllMovies(true);
    try {
      await bazarr.searchWantedMovies();
      addNotification({ type: 'success', message: 'Searching missing subtitles for all movies...' });
    } catch {
      addNotification({ type: 'error', message: 'Failed to trigger movie subtitle search' });
    } finally {
      setSearchingAllMovies(false);
    }
  };

  const filteredSeries = (bazarrSeries || []).filter(s => {
    if (search && !s.title?.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === 'missing') return s.episodeMissingCount > 0 || s.missing_subtitles?.length > 0;
    return true;
  });

  const filteredMovies = (bazarrMovies || []).filter(m => {
    if (search && !m.title?.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === 'missing') return m.missing_subtitles?.length > 0;
    return true;
  });

  const seriesMissingTotal = (bazarrSeries || []).reduce((sum, s) => sum + (s.episodeMissingCount || s.missing_subtitles?.length || 0), 0);
  const moviesMissingTotal = (bazarrMovies || []).filter(m => m.missing_subtitles?.length > 0).length;

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Subtitles</h1>
          <p className="text-gray-400 mt-1">Manage subtitles via Bazarr</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-dark-700 text-gray-300 hover:text-white hover:bg-dark-600 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={clsx('w-4 h-4', refreshing && 'animate-spin')} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={clsx(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              tab === id
                ? 'bg-accent-primary text-white'
                : 'bg-dark-700 text-gray-400 hover:text-white'
            )}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Search, Filter, and Bulk Actions */}
      {tab !== 'history' && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="relative flex-1 w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input w-full pl-10"
              placeholder="Search..."
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {['all', 'missing'].map(f => (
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
                {f === 'missing' ? 'Missing Only' : f}
              </button>
            ))}
            {tab === 'series' && seriesMissingTotal > 0 && (
              <button
                onClick={handleSearchAllSeries}
                disabled={searchingAllSeries}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-accent-primary text-white hover:bg-accent-primary/80 transition-colors disabled:opacity-50"
              >
                {searchingAllSeries ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                Search All Missing
              </button>
            )}
            {tab === 'movies' && moviesMissingTotal > 0 && (
              <button
                onClick={handleSearchAllMovies}
                disabled={searchingAllMovies}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-accent-primary text-white hover:bg-accent-primary/80 transition-colors disabled:opacity-50"
              >
                {searchingAllMovies ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                Search All Missing
              </button>
            )}
          </div>
        </div>
      )}

      {/* Series Tab */}
      {tab === 'series' && (
        <div className="space-y-2">
          {filteredSeries.length > 0 ? filteredSeries.map(series => (
            <SeriesCard
              key={series.sonarrSeriesId || series.title}
              series={series}
              addNotification={addNotification}
            />
          )) : (
            <div className="text-center py-12">
              <SubtitlesIcon className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-500">No series found</p>
            </div>
          )}
        </div>
      )}

      {/* Movies Tab */}
      {tab === 'movies' && (
        <div className="space-y-2">
          {filteredMovies.length > 0 ? filteredMovies.map(movie => (
            <MovieCard
              key={movie.radarrId || movie.title}
              movie={movie}
              addNotification={addNotification}
            />
          )) : (
            <div className="text-center py-12">
              <Film className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-500">No movies found</p>
            </div>
          )}
        </div>
      )}

      {/* History Tab */}
      {tab === 'history' && (
        <div className="space-y-2">
          {subtitleHistory.length > 0 ? subtitleHistory.map((item, i) => (
            <div key={item.id || i} className="rounded-xl border border-dark-600 bg-dark-800 p-4">
              <div className="flex items-center gap-4">
                <div className={clsx(
                  'p-2 rounded-lg shrink-0',
                  item.type === 'series' || item.seriesTitle ? 'bg-blue-500/20' : 'bg-amber-500/20'
                )}>
                  {item.type === 'series' || item.seriesTitle ? (
                    <Tv className="w-4 h-4 text-blue-400" />
                  ) : (
                    <Film className="w-4 h-4 text-amber-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {item.seriesTitle || item.title || 'Unknown'}
                  </p>
                  <p className="text-xs text-gray-500">
                    {item.episodeTitle || item.description || ''}
                    {item.language?.name && ` — ${item.language.name}`}
                  </p>
                  {item.provider && (
                    <p className="text-xs text-gray-600 mt-0.5">Provider: {item.provider}</p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <span className="badge badge-success text-xs">Downloaded</span>
                  {item.timestamp && (
                    <p className="text-xs text-gray-500 mt-1">
                      {formatDistanceToNow(new Date(item.timestamp * 1000), { addSuffix: true })}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )) : (
            <div className="text-center py-12">
              <Clock className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-500">No subtitle history</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Subtitles;
