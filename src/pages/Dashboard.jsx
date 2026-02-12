import React, { useEffect } from 'react';
import {
  Download,
  Upload,
  Tv,
  Film,
  Clock,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Play,
  Monitor,
  Sparkles,
  Star
} from 'lucide-react';
import { useStore } from '../services/store';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';

function StatCard({ icon: Icon, label, value, color, subtext }) {
  return (
    <div className="card-hover">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-400 text-sm mb-1">{label}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
          {subtext && <p className="text-xs text-gray-500 mt-1">{subtext}</p>}
        </div>
        <div className={clsx('p-3 rounded-lg', color)}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}

function QueueItem({ item, type }) {
  const progress = item.sizeleft
    ? Math.round((1 - item.sizeleft / item.size) * 100)
    : 0;

  return (
    <div className="flex items-center gap-4 p-3 rounded-lg bg-dark-700/50 hover:bg-dark-700 transition-colors">
      <div className={clsx(
        'p-2 rounded-lg',
        type === 'tv' ? 'bg-blue-500/20' : 'bg-amber-500/20'
      )}>
        {type === 'tv' ? (
          <Tv className="w-4 h-4 text-blue-400" />
        ) : (
          <Film className="w-4 h-4 text-amber-400" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate">
          {item.title || item.series?.title || item.movie?.title}
        </p>
        <p className="text-xs text-gray-500">
          {item.quality?.quality?.name || 'Unknown quality'}
        </p>
      </div>
      <div className="text-right">
        <p className="text-sm font-medium text-accent-primary">{progress}%</p>
        <p className="text-xs text-gray-500">{item.status}</p>
      </div>
    </div>
  );
}

function TorrentItem({ torrent }) {
  const progress = Math.round(torrent.progress * 100);
  const stateColors = {
    downloading: 'text-accent-info',
    uploading: 'text-accent-success',
    stalledDL: 'text-accent-warning',
    stalledUP: 'text-accent-warning',
    pausedDL: 'text-gray-500',
    pausedUP: 'text-gray-500',
    queuedDL: 'text-gray-400',
    completed: 'text-accent-success'
  };

  return (
    <div className="flex items-center gap-4 p-3 rounded-lg bg-dark-700/50 hover:bg-dark-700 transition-colors">
      <div className="p-2 rounded-lg bg-sky-500/20">
        <Download className="w-4 h-4 text-sky-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate">{torrent.name}</p>
        <div className="flex items-center gap-2 mt-1">
          <div className="flex-1 h-1.5 bg-dark-600 rounded-full overflow-hidden">
            <div
              className="h-full bg-accent-primary rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs text-gray-400">{progress}%</span>
        </div>
      </div>
      <div className="text-right">
        <p className={clsx('text-sm font-medium capitalize', stateColors[torrent.state] || 'text-gray-400')}>
          {torrent.state}
        </p>
        <p className="text-xs text-gray-500">
          ↓ {formatBytes(torrent.dlspeed)}/s
        </p>
      </div>
    </div>
  );
}

function CalendarItem({ item, type }) {
  const airDate = item.airDateUtc || item.inCinemas || item.digitalRelease;

  return (
    <div className="flex items-center gap-4 p-3 rounded-lg bg-dark-700/50 hover:bg-dark-700 transition-colors">
      <div className={clsx(
        'p-2 rounded-lg',
        type === 'tv' ? 'bg-blue-500/20' : 'bg-amber-500/20'
      )}>
        {type === 'tv' ? (
          <Tv className="w-4 h-4 text-blue-400" />
        ) : (
          <Film className="w-4 h-4 text-amber-400" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        {type === 'tv' ? (
          <>
            <p className="text-sm font-medium text-white truncate">
              {item.series?.title || 'Unknown Series'}
            </p>
            <p className="text-xs text-gray-500">
              S{String(item.seasonNumber).padStart(2, '0')}E{String(item.episodeNumber).padStart(2, '0')} - {item.title}
            </p>
          </>
        ) : (
          <p className="text-sm font-medium text-white truncate">{item.title}</p>
        )}
      </div>
      <div className="text-right">
        <p className="text-xs text-gray-400">
          {airDate && formatDistanceToNow(new Date(airDate), { addSuffix: true })}
        </p>
      </div>
    </div>
  );
}

function PlexSessionItem({ session }) {
  const progress = session.duration
    ? Math.round((session.viewOffset / session.duration) * 100)
    : 0;
  const isTranscoding = session.TranscodeSession != null;
  const user = session.User?.title || 'Unknown';
  const title = session.grandparentTitle
    ? `${session.grandparentTitle} - ${session.title}`
    : session.title;
  const quality = session.Media?.[0]?.videoResolution
    ? `${session.Media[0].videoResolution}p`
    : '';

  return (
    <div className="flex items-center gap-4 p-3 rounded-lg bg-dark-700/50 hover:bg-dark-700 transition-colors">
      <div className="p-2 rounded-lg bg-orange-500/20">
        <Play className="w-4 h-4 text-orange-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate">{title}</p>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-gray-500">{user}</span>
          {quality && <span className="text-xs text-gray-600">{quality}</span>}
          {isTranscoding && <span className="badge badge-warning text-[10px]">Transcode</span>}
        </div>
      </div>
      <div className="text-right">
        <p className="text-sm font-medium text-orange-400">{progress}%</p>
      </div>
    </div>
  );
}

function DiscoverItem({ item, type }) {
  const title = item.title || item.name || 'Unknown';
  const date = item.releaseDate || item.firstAirDate;
  const year = date ? new Date(date).getFullYear() : '';
  const rating = item.voteAverage ? item.voteAverage.toFixed(1) : null;
  const posterUrl = item.posterPath
    ? `https://image.tmdb.org/t/p/w92${item.posterPath}`
    : null;

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-dark-700/50 hover:bg-dark-700 transition-colors">
      {posterUrl ? (
        <img src={posterUrl} alt={title} className="w-10 h-14 rounded object-cover shrink-0" />
      ) : (
        <div className={clsx(
          'w-10 h-14 rounded flex items-center justify-center shrink-0',
          type === 'tv' ? 'bg-blue-500/20' : 'bg-amber-500/20'
        )}>
          {type === 'tv' ? <Tv className="w-4 h-4 text-blue-400" /> : <Film className="w-4 h-4 text-amber-400" />}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate">{title}</p>
        <p className="text-xs text-gray-500">{year}</p>
      </div>
      {rating && (
        <div className="flex items-center gap-1 shrink-0">
          <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
          <span className="text-xs text-gray-400">{rating}</span>
        </div>
      )}
    </div>
  );
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function Dashboard() {
  const { dashboard, loading, plexSessions, discoverMovies, discoverTv, fetchDiscoverMovies, fetchDiscoverTv } = useStore();
  const { queues, calendar, torrents, requests } = dashboard;

  useEffect(() => {
    fetchDiscoverMovies();
    fetchDiscoverTv();
  }, []);

  const activeTorrents = torrents.filter(t =>
    t.state === 'downloading' || t.state === 'uploading'
  );

  const pendingRequests = requests.filter(r => r.status === 1);

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <h1 className="text-3xl font-display font-bold text-white">Dashboard</h1>
        <p className="text-gray-400 mt-1">Overview of your media server</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Download}
          label="Active Downloads"
          value={activeTorrents.length}
          color="bg-accent-info"
          subtext={`${torrents.length} total torrents`}
        />
        <StatCard
          icon={Tv}
          label="TV Queue"
          value={queues.sonarr.length}
          color="bg-blue-500"
          subtext={`${calendar.tv.length} upcoming episodes`}
        />
        <StatCard
          icon={Film}
          label="Movie Queue"
          value={queues.radarr.length}
          color="bg-amber-500"
          subtext={`${calendar.movies.length} upcoming movies`}
        />
        <StatCard
          icon={Clock}
          label="Pending Requests"
          value={pendingRequests.length}
          color="bg-purple-500"
          subtext={`${requests.length} total requests`}
        />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Torrents */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Download className="w-5 h-5 text-accent-primary" />
              Active Downloads
            </h2>
            {loading.dashboard && (
              <span className="text-xs text-gray-500 animate-pulse">Updating...</span>
            )}
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {activeTorrents.length > 0 ? (
              activeTorrents.slice(0, 5).map(torrent => (
                <TorrentItem key={torrent.hash} torrent={torrent} />
              ))
            ) : (
              <p className="text-gray-500 text-sm text-center py-8">No active downloads</p>
            )}
          </div>
        </div>

        {/* Now Streaming (Plex) */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Monitor className="w-5 h-5 text-orange-400" />
              Now Streaming
            </h2>
            <span className="text-xs text-gray-500">{plexSessions.length} active</span>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {plexSessions.length > 0 ? (
              plexSessions.map((session, i) => (
                <PlexSessionItem key={session.sessionKey || i} session={session} />
              ))
            ) : (
              <p className="text-gray-500 text-sm text-center py-8">No active streams</p>
            )}
          </div>
        </div>

        {/* Queue */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-accent-primary" />
              Download Queue
            </h2>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {queues.sonarr.map(item => (
              <QueueItem key={item.id} item={item} type="tv" />
            ))}
            {queues.radarr.map(item => (
              <QueueItem key={item.id} item={item} type="movie" />
            ))}
            {queues.sonarr.length === 0 && queues.radarr.length === 0 && (
              <p className="text-gray-500 text-sm text-center py-8">Queue is empty</p>
            )}
          </div>
        </div>

        {/* Upcoming TV */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Tv className="w-5 h-5 text-blue-400" />
              Upcoming Episodes
            </h2>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {calendar.tv.length > 0 ? (
              calendar.tv.slice(0, 5).map(item => (
                <CalendarItem key={item.id} item={item} type="tv" />
              ))
            ) : (
              <p className="text-gray-500 text-sm text-center py-8">No upcoming episodes</p>
            )}
          </div>
        </div>

        {/* Upcoming Movies */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Film className="w-5 h-5 text-amber-400" />
              Upcoming Movies
            </h2>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {calendar.movies.length > 0 ? (
              calendar.movies.slice(0, 5).map(item => (
                <CalendarItem key={item.id} item={item} type="movie" />
              ))
            ) : (
              <p className="text-gray-500 text-sm text-center py-8">No upcoming movies</p>
            )}
          </div>
        </div>

        {/* Discover Movies */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              Discover Movies
            </h2>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {discoverMovies.length > 0 ? (
              discoverMovies.slice(0, 8).map(item => (
                <DiscoverItem key={item.id} item={item} type="movie" />
              ))
            ) : (
              <p className="text-gray-500 text-sm text-center py-8">No movies to discover</p>
            )}
          </div>
        </div>

        {/* Discover TV */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              Discover TV
            </h2>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {discoverTv.length > 0 ? (
              discoverTv.slice(0, 8).map(item => (
                <DiscoverItem key={item.id} item={item} type="tv" />
              ))
            ) : (
              <p className="text-gray-500 text-sm text-center py-8">No TV shows to discover</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
