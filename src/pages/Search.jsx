import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Search as SearchIcon,
  Tv,
  Film,
  Plus,
  Check,
  Loader,
  TrendingUp,
  Clock,
  Star,
  ChevronLeft,
  ChevronRight,
  Tag,
  SlidersHorizontal,
  X,
  Globe,
  Users,
  ThumbsUp,
  Calendar,
  FolderOpen,
  Settings2,
  Play,
  Info
} from 'lucide-react';
import { overseerr } from '../services/api';
import { useStore } from '../services/store';
import clsx from 'clsx';

const MEDIA_STATUS = {
  UNKNOWN: 1,
  PENDING: 2,
  PROCESSING: 3,
  PARTIALLY_AVAILABLE: 4,
  AVAILABLE: 5
};

const GENRES = [
  { id: 28,    name: 'Action',             type: 'movie' },
  { id: 10759, name: 'Action & Adventure', type: 'tv' },
  { id: 12,    name: 'Adventure',          type: 'movie' },
  { id: 16,    name: 'Animation',          type: 'both' },
  { id: 35,    name: 'Comedy',             type: 'both' },
  { id: 80,    name: 'Crime',              type: 'both' },
  { id: 99,    name: 'Documentary',        type: 'both' },
  { id: 18,    name: 'Drama',              type: 'both' },
  { id: 10751, name: 'Family',             type: 'both' },
  { id: 14,    name: 'Fantasy',            type: 'movie' },
  { id: 36,    name: 'History',            type: 'movie' },
  { id: 27,    name: 'Horror',             type: 'movie' },
  { id: 9648,  name: 'Mystery',            type: 'both' },
  { id: 10749, name: 'Romance',            type: 'movie' },
  { id: 878,   name: 'Sci-Fi',             type: 'movie' },
  { id: 10765, name: 'Sci-Fi & Fantasy',   type: 'tv' },
  { id: 53,    name: 'Thriller',           type: 'movie' },
  { id: 10752, name: 'War',                type: 'movie' },
  { id: 10768, name: 'War & Politics',     type: 'tv' },
  { id: 37,    name: 'Western',            type: 'both' },
];

const SORT_OPTIONS = [
  { value: 'popularity.desc',    label: 'Popularity' },
  { value: 'vote_average.desc',  label: 'Rating (High to Low)' },
  { value: 'vote_average.asc',   label: 'Rating (Low to High)' },
  { value: 'primary_release_date.desc', label: 'Newest First' },
  { value: 'primary_release_date.asc',  label: 'Oldest First' },
  { value: 'vote_count.desc',    label: 'Most Voted' },
];

const LANGUAGES = [
  { code: '',   name: 'Any Language' },
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'zh', name: 'Chinese' },
  { code: 'hi', name: 'Hindi' },
  { code: 'ru', name: 'Russian' },
  { code: 'ar', name: 'Arabic' },
  { code: 'nl', name: 'Dutch' },
  { code: 'sv', name: 'Swedish' },
  { code: 'da', name: 'Danish' },
  { code: 'no', name: 'Norwegian' },
  { code: 'fi', name: 'Finnish' },
  { code: 'pl', name: 'Polish' },
  { code: 'tr', name: 'Turkish' },
  { code: 'th', name: 'Thai' },
];

const LANG_MAP = {
  en: 'English', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian',
  pt: 'Portuguese', ja: 'Japanese', ko: 'Korean', zh: 'Chinese', hi: 'Hindi',
  ru: 'Russian', ar: 'Arabic', nl: 'Dutch', sv: 'Swedish', da: 'Danish',
  no: 'Norwegian', fi: 'Finnish', pl: 'Polish', tr: 'Turkish', th: 'Thai',
  id: 'Indonesian', uk: 'Ukrainian', cs: 'Czech', el: 'Greek', he: 'Hebrew',
  hu: 'Hungarian', ro: 'Romanian', vi: 'Vietnamese', ms: 'Malay', tl: 'Filipino',
  bn: 'Bengali', ta: 'Tamil', te: 'Telugu', ml: 'Malayalam', kn: 'Kannada',
  cn: 'Cantonese', nb: 'Norwegian', af: 'Afrikaans', sr: 'Serbian', hr: 'Croatian',
  bg: 'Bulgarian', sk: 'Slovak', sl: 'Slovenian', lt: 'Lithuanian', lv: 'Latvian',
  et: 'Estonian', ca: 'Catalan', eu: 'Basque', gl: 'Galician', is: 'Icelandic',
};

function countryFlag(code) {
  if (!code) return '';
  const upper = code.toUpperCase();
  return String.fromCodePoint(...[...upper].map(c => 0x1F1E6 + c.charCodeAt(0) - 65));
}

const GENRE_MAP = Object.fromEntries(GENRES.map(g => [g.id, g.name]));
function getGenreNames(genreIds = []) {
  return genreIds.slice(0, 3).map(id => GENRE_MAP[id]).filter(Boolean);
}

function getMediaStatus(item) {
  const status = item.mediaInfo?.status;
  if (status === MEDIA_STATUS.AVAILABLE) return { label: 'Available', style: 'badge-success', icon: Check };
  if (status === MEDIA_STATUS.PARTIALLY_AVAILABLE) return { label: 'Partial', style: 'badge-info', icon: Check };
  if (status === MEDIA_STATUS.PROCESSING) return { label: 'Processing', style: 'badge-info', icon: Loader };
  if (status === MEDIA_STATUS.PENDING) return { label: 'Requested', style: 'badge-warning', icon: Clock };
  return null;
}

function ResultCard({ item, onRequest, onDetail, requesting }) {
  const mediaType = item.mediaType;
  const title = item.title || item.name;
  const year = (item.releaseDate || item.firstAirDate || '')?.slice(0, 4);
  const status = getMediaStatus(item);
  const canRequest = !status;
  const langName = LANG_MAP[item.originalLanguage] || item.originalLanguage?.toUpperCase();
  const genres = getGenreNames(item.genreIds);
  const countries = item.originCountry || [];
  const voteCount = item.voteCount || 0;

  return (
    <div
      className="group relative rounded-xl overflow-hidden bg-dark-800 border border-dark-600 transition-all duration-300 hover:border-accent-primary/50 hover:scale-[1.03] hover:shadow-xl hover:shadow-accent-primary/10 hover:z-10 cursor-pointer"
      onClick={() => onDetail(item)}
    >
      {/* Poster */}
      <div className="relative aspect-[2/3] bg-dark-700">
        {item.posterPath ? (
          <img
            src={`https://image.tmdb.org/t/p/w500${item.posterPath}`}
            alt={title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            {mediaType === 'movie' ? (
              <Film className="w-12 h-12 text-gray-700" />
            ) : (
              <Tv className="w-12 h-12 text-gray-700" />
            )}
          </div>
        )}

        {/* Top badges row */}
        <div className="absolute top-2 left-2 right-2 flex items-start justify-between pointer-events-none">
          <span className={clsx(
            'px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide backdrop-blur-sm',
            mediaType === 'movie' ? 'bg-amber-500/80 text-white' : 'bg-blue-500/80 text-white'
          )}>
            {mediaType === 'movie' ? 'Movie' : 'TV'}
          </span>
          {item.voteAverage > 0 && (
            <span className="flex items-center gap-0.5 bg-black/70 backdrop-blur-sm text-amber-400 text-xs font-semibold px-1.5 py-0.5 rounded">
              <Star className="w-3 h-3 fill-current" />
              {item.voteAverage.toFixed(1)}
            </span>
          )}
        </div>

        {/* Status badge */}
        {status && (
          <div className="absolute top-9 right-2 pointer-events-none">
            <span className={clsx('badge flex items-center gap-1 text-[10px]', status.style)}>
              <status.icon className={clsx('w-3 h-3', status.label === 'Processing' && 'animate-spin')} />
              {status.label}
            </span>
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/85 to-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3 pointer-events-none group-hover:pointer-events-auto">
          {genres.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {genres.map(g => (
                <span key={g} className="px-1.5 py-0.5 bg-white/10 backdrop-blur-sm rounded text-[10px] text-gray-300 font-medium">
                  {g}
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 flex-wrap mb-2 text-[10px] text-gray-400">
            {year && (
              <span className="flex items-center gap-0.5">
                <Calendar className="w-3 h-3" />
                {year}
              </span>
            )}
            {langName && (
              <span className="flex items-center gap-0.5">
                <Globe className="w-3 h-3" />
                {langName}
              </span>
            )}
            {countries.length > 0 && (
              <span className="flex items-center gap-0.5">
                {countries.slice(0, 2).map(c => countryFlag(c)).join(' ')}
              </span>
            )}
            {voteCount > 0 && (
              <span className="flex items-center gap-0.5">
                <Users className="w-3 h-3" />
                {voteCount >= 1000 ? `${(voteCount / 1000).toFixed(1)}k` : voteCount}
              </span>
            )}
          </div>

          <p className="text-[11px] text-gray-300 line-clamp-3 leading-relaxed mb-2">{item.overview}</p>

          <div className="flex gap-2">
            <button
              onClick={(e) => { e.stopPropagation(); onDetail(item); }}
              className="flex-1 bg-dark-600 hover:bg-dark-500 text-white text-xs font-semibold py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
            >
              <Info className="w-3.5 h-3.5" />
              Details
            </button>
            {canRequest && (
              <button
                onClick={(e) => { e.stopPropagation(); onRequest(item); }}
                className="flex-1 bg-accent-primary hover:bg-accent-primary/80 text-white text-xs font-semibold py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
                disabled={requesting}
              >
                {requesting ? (
                  <Loader className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                Request
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Title bar */}
      <div className="p-2.5">
        <h3 className="font-semibold text-sm text-white truncate leading-tight">{title}</h3>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-xs text-gray-500">{year}</span>
          {langName && (
            <>
              <span className="text-gray-700 text-[10px]">&bull;</span>
              <span className="text-[10px] text-gray-500">{countries.length > 0 ? countries.slice(0, 1).map(c => countryFlag(c)) : ''} {langName}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============ DETAIL MODAL ============
function DetailModal({ item, onClose, onRequest }) {
  const [details, setDetails] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const overlayRef = useRef(null);

  const mediaType = item.mediaType;
  const title = item.title || item.name;

  useEffect(() => {
    loadDetails();
  }, [item.id]);

  const loadDetails = async () => {
    setLoading(true);
    try {
      const data = mediaType === 'movie'
        ? await overseerr.getMovie(item.id)
        : await overseerr.getTv(item.id);
      setDetails(data);

      // Load similar content
      try {
        const simData = mediaType === 'movie'
          ? await overseerr.discoverMovies({ sortBy: 'popularity.desc', page: 1 })
          : await overseerr.discoverTv({ sortBy: 'popularity.desc', page: 1 });
        const simItems = (simData.results || [])
          .filter(s => s.id !== item.id)
          .slice(0, 6)
          .map(s => ({ ...s, mediaType }));
        setSimilar(simItems);
      } catch {}
    } catch (err) {
      console.error('Failed to load details:', err);
    } finally {
      setLoading(false);
    }
  };

  const status = getMediaStatus(item);
  const canRequest = !status;

  const year = details
    ? (details.releaseDate || details.firstAirDate || '')?.slice(0, 4)
    : (item.releaseDate || item.firstAirDate || '')?.slice(0, 4);

  const runtime = details?.runtime;
  const genres = details?.genres || [];
  const cast = (details?.credits?.cast || []).slice(0, 12);
  const directors = (details?.credits?.crew || []).filter(c => c.job === 'Director').slice(0, 3);
  const seasons = details?.seasons?.filter(s => s.seasonNumber > 0) || [];
  const networks = details?.networks || [];
  const tagline = details?.tagline;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-start justify-center p-4 pt-8 md:pt-16 overflow-y-auto"
      onClick={e => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="bg-dark-800 border border-dark-600 rounded-xl w-full max-w-3xl overflow-hidden animate-slide-up mb-8">
        {/* Backdrop header */}
        <div className="relative h-48 md:h-64 bg-dark-700 overflow-hidden">
          {(details?.backdropPath || item.backdropPath) && (
            <img
              src={`https://image.tmdb.org/t/p/w1280${details?.backdropPath || item.backdropPath}`}
              alt=""
              className="w-full h-full object-cover opacity-40"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-dark-800 via-dark-800/60 to-transparent" />
          <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-black/50 rounded-lg hover:bg-black/70 transition-colors z-10">
            <X className="w-5 h-5 text-white" />
          </button>

          {/* Poster + Title overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6 flex gap-4 md:gap-6 items-end">
            <div className="w-24 md:w-32 shrink-0 rounded-lg overflow-hidden shadow-2xl border border-dark-600 -mb-8 md:-mb-12 relative z-10">
              {(details?.posterPath || item.posterPath) ? (
                <img
                  src={`https://image.tmdb.org/t/p/w500${details?.posterPath || item.posterPath}`}
                  alt={title}
                  className="w-full aspect-[2/3] object-cover"
                />
              ) : (
                <div className="w-full aspect-[2/3] bg-dark-700 flex items-center justify-center">
                  <Film className="w-8 h-8 text-gray-600" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0 pb-1">
              <div className="flex items-center gap-2 mb-1">
                <span className={clsx(
                  'px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide',
                  mediaType === 'movie' ? 'bg-amber-500/80 text-white' : 'bg-blue-500/80 text-white'
                )}>
                  {mediaType === 'movie' ? 'Movie' : 'TV'}
                </span>
                {status && (
                  <span className={clsx('badge flex items-center gap-1 text-[10px]', status.style)}>
                    <status.icon className={clsx('w-3 h-3', status.label === 'Processing' && 'animate-spin')} />
                    {status.label}
                  </span>
                )}
              </div>
              <h2 className="text-xl md:text-2xl font-display font-bold text-white truncate">{title}</h2>
              <div className="flex items-center gap-3 mt-1 text-sm text-gray-400 flex-wrap">
                {year && <span>{year}</span>}
                {runtime && <span>{Math.floor(runtime / 60)}h {runtime % 60}m</span>}
                {item.voteAverage > 0 && (
                  <span className="flex items-center gap-1 text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {item.voteAverage.toFixed(1)}
                  </span>
                )}
                {seasons.length > 0 && <span>{seasons.length} season{seasons.length > 1 ? 's' : ''}</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 md:p-6 pt-12 md:pt-16 space-y-6">
          {loading ? (
            <div className="text-center py-8">
              <Loader className="w-6 h-6 text-accent-primary mx-auto animate-spin" />
              <p className="text-sm text-gray-400 mt-2">Loading details...</p>
            </div>
          ) : (
            <>
              {/* Tagline */}
              {tagline && (
                <p className="text-sm text-gray-400 italic">"{tagline}"</p>
              )}

              {/* Description */}
              {(details?.overview || item.overview) && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-300 mb-2">Overview</h3>
                  <p className="text-sm text-gray-400 leading-relaxed">{details?.overview || item.overview}</p>
                </div>
              )}

              {/* Genres */}
              {genres.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {genres.map(g => (
                    <span key={g.id} className="px-3 py-1 bg-dark-700 rounded-full text-xs text-gray-300 font-medium">
                      {g.name}
                    </span>
                  ))}
                </div>
              )}

              {/* Meta info row */}
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                {directors.length > 0 && (
                  <div>
                    <span className="text-gray-500">Director: </span>
                    <span className="text-gray-300">{directors.map(d => d.name).join(', ')}</span>
                  </div>
                )}
                {networks.length > 0 && (
                  <div>
                    <span className="text-gray-500">Network: </span>
                    <span className="text-gray-300">{networks.map(n => n.name).join(', ')}</span>
                  </div>
                )}
                {details?.originalLanguage && (
                  <div>
                    <span className="text-gray-500">Language: </span>
                    <span className="text-gray-300">{LANG_MAP[details.originalLanguage] || details.originalLanguage}</span>
                  </div>
                )}
                {details?.budget > 0 && (
                  <div>
                    <span className="text-gray-500">Budget: </span>
                    <span className="text-gray-300">${(details.budget / 1000000).toFixed(0)}M</span>
                  </div>
                )}
                {details?.revenue > 0 && (
                  <div>
                    <span className="text-gray-500">Revenue: </span>
                    <span className="text-gray-300">${(details.revenue / 1000000).toFixed(0)}M</span>
                  </div>
                )}
              </div>

              {/* Cast */}
              {cast.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-300 mb-3">Cast</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {cast.map(person => (
                      <div key={person.id} className="flex items-center gap-2 p-2 rounded-lg bg-dark-700/50">
                        {person.profilePath ? (
                          <img
                            src={`https://image.tmdb.org/t/p/w185${person.profilePath}`}
                            alt={person.name}
                            className="w-9 h-9 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-dark-600 flex items-center justify-center">
                            <Users className="w-4 h-4 text-gray-600" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white truncate">{person.name}</p>
                          <p className="text-[10px] text-gray-500 truncate">{person.character}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Seasons (TV only) */}
              {seasons.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-300 mb-3">Seasons</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {seasons.map(s => (
                      <div key={s.id} className="flex items-center gap-3 p-2 rounded-lg bg-dark-700/50">
                        {s.posterPath ? (
                          <img
                            src={`https://image.tmdb.org/t/p/w185${s.posterPath}`}
                            alt={s.name}
                            className="w-10 h-14 rounded object-cover"
                          />
                        ) : (
                          <div className="w-10 h-14 rounded bg-dark-600 flex items-center justify-center">
                            <Tv className="w-4 h-4 text-gray-600" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white truncate">{s.name}</p>
                          <p className="text-[10px] text-gray-500">{s.episodeCount} episodes</p>
                          {s.airDate && <p className="text-[10px] text-gray-600">{s.airDate.slice(0, 4)}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Similar */}
              {similar.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-300 mb-3">You Might Also Like</h3>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                    {similar.map(s => {
                      const sTitle = s.title || s.name;
                      const sYear = (s.releaseDate || s.firstAirDate || '')?.slice(0, 4);
                      return (
                        <div key={s.id} className="rounded-lg overflow-hidden bg-dark-700 border border-dark-600">
                          {s.posterPath ? (
                            <img
                              src={`https://image.tmdb.org/t/p/w300${s.posterPath}`}
                              alt={sTitle}
                              className="w-full aspect-[2/3] object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full aspect-[2/3] bg-dark-600 flex items-center justify-center">
                              <Film className="w-6 h-6 text-gray-700" />
                            </div>
                          )}
                          <div className="p-1.5">
                            <p className="text-[10px] font-medium text-white truncate">{sTitle}</p>
                            <p className="text-[9px] text-gray-500">{sYear}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex gap-3 pt-2 border-t border-dark-600">
                <button onClick={onClose} className="btn-secondary flex-1 justify-center">
                  Close
                </button>
                {canRequest && (
                  <button
                    onClick={() => { onClose(); onRequest(item); }}
                    className="btn-primary flex-1 justify-center"
                  >
                    <Plus className="w-4 h-4" />
                    Request
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============ REQUEST MODAL ============
function RequestModal({ item, onClose, onSubmit, submitting }) {
  const [profiles, setProfiles] = useState([]);
  const [rootFolders, setRootFolders] = useState([]);
  const [servers, setServers] = useState([]);
  const [selectedServer, setSelectedServer] = useState(null);
  const [selectedProfile, setSelectedProfile] = useState('');
  const [selectedRootFolder, setSelectedRootFolder] = useState('');
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [is4k, setIs4k] = useState(false);
  const overlayRef = useRef(null);

  const mediaType = item.mediaType;
  const title = item.title || item.name;
  const year = (item.releaseDate || item.firstAirDate || '')?.slice(0, 4);

  useEffect(() => {
    loadServiceConfig();
  }, []);

  const loadServiceConfig = async () => {
    setLoadingProfiles(true);
    try {
      const serviceList = mediaType === 'movie'
        ? await overseerr.getRadarrServices()
        : await overseerr.getSonarrServices();

      if (serviceList && serviceList.length > 0) {
        setServers(serviceList);
        const defaultServer = serviceList.find(s => s.isDefault) || serviceList[0];
        setSelectedServer(defaultServer);
        await loadServerDetails(defaultServer.id, mediaType);
      }
    } catch (error) {
      console.error('Failed to load service config:', error);
    } finally {
      setLoadingProfiles(false);
    }
  };

  const loadServerDetails = async (serverId, type) => {
    try {
      const details = type === 'movie'
        ? await overseerr.getRadarrServiceById(serverId)
        : await overseerr.getSonarrServiceById(serverId);

      setProfiles(details.profiles || []);
      setRootFolders(details.rootFolders || []);
      if (details.profiles?.length > 0) {
        const defaultProfile = details.profiles.find(p => p.id === details.activeProfileId);
        setSelectedProfile(defaultProfile?.id || details.profiles[0].id);
      }
      if (details.rootFolders?.length > 0) {
        const defaultRoot = details.rootFolders.find(f => f.path === details.activeDirectory);
        setSelectedRootFolder(defaultRoot?.path || details.rootFolders[0].path);
      }
    } catch (error) {
      console.error('Failed to load server details:', error);
    }
  };

  const handleServerChange = async (serverId) => {
    const server = servers.find(s => s.id === Number(serverId));
    if (server) {
      setSelectedServer(server);
      await loadServerDetails(server.id, mediaType);
    }
  };

  const handleSubmit = () => {
    const opts = {};
    if (selectedServer) opts.serverId = selectedServer.id;
    if (selectedProfile) opts.profileId = Number(selectedProfile);
    if (selectedRootFolder) opts.rootFolder = selectedRootFolder;
    if (is4k) opts.is4k = true;
    onSubmit(item, opts);
  };

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={e => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="bg-dark-800 border border-dark-600 rounded-xl w-full max-w-md overflow-hidden animate-slide-up">
        {/* Header with backdrop */}
        <div className="relative h-32 bg-dark-700 overflow-hidden">
          {item.backdropPath && (
            <img
              src={`https://image.tmdb.org/t/p/w780${item.backdropPath}`}
              alt=""
              className="w-full h-full object-cover opacity-50"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-dark-800 to-transparent" />
          <div className="absolute bottom-3 left-4 right-4">
            <span className="text-accent-primary text-sm font-semibold">
              Request {mediaType === 'movie' ? 'Movie' : 'TV Series'}
            </span>
            <h3 className="text-white font-bold text-lg truncate">{title}</h3>
            <span className="text-gray-400 text-xs">{year}</span>
          </div>
          <button onClick={onClose} className="absolute top-3 right-3 p-1.5 bg-black/50 rounded-lg hover:bg-black/70 transition-colors">
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4">
          {loadingProfiles ? (
            <div className="text-center py-6">
              <Loader className="w-6 h-6 text-accent-primary mx-auto animate-spin" />
              <p className="text-sm text-gray-400 mt-2">Loading quality options...</p>
            </div>
          ) : (
            <>
              {servers.length > 1 && (
                <div>
                  <label className="text-xs text-gray-500 mb-1 block flex items-center gap-1">
                    <Settings2 className="w-3 h-3" /> Server
                  </label>
                  <select
                    value={selectedServer?.id || ''}
                    onChange={e => handleServerChange(e.target.value)}
                    className="input w-full text-sm"
                  >
                    {servers.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name}{s.isDefault ? ' (Default)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {profiles.length > 0 && (
                <div>
                  <label className="text-xs text-gray-500 mb-1 block flex items-center gap-1">
                    <Star className="w-3 h-3" /> Quality Profile
                  </label>
                  <select
                    value={selectedProfile}
                    onChange={e => setSelectedProfile(e.target.value)}
                    className="input w-full text-sm"
                  >
                    {profiles.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {rootFolders.length > 0 && (
                <div>
                  <label className="text-xs text-gray-500 mb-1 block flex items-center gap-1">
                    <FolderOpen className="w-3 h-3" /> Root Folder
                  </label>
                  <select
                    value={selectedRootFolder}
                    onChange={e => setSelectedRootFolder(e.target.value)}
                    className="input w-full text-sm"
                  >
                    {rootFolders.map(f => (
                      <option key={f.id} value={f.path}>{f.path}</option>
                    ))}
                  </select>
                </div>
              )}

              {profiles.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-2">
                  Request will use default quality settings
                </p>
              )}
            </>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button onClick={onClose} className="btn-secondary flex-1 justify-center">
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              className="btn-primary flex-1 justify-center"
              disabled={submitting || loadingProfiles}
            >
              {submitting ? (
                <Loader className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Request
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const currentYear = new Date().getFullYear();

function Search() {
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState('all');
  const [results, setResults] = useState([]);
  const [discover, setDiscover] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingDiscover, setLoadingDiscover] = useState(true);
  const [requesting, setRequesting] = useState(null);
  const [requestModal, setRequestModal] = useState(null);
  const [detailModal, setDetailModal] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searched, setSearched] = useState(false);
  const [discoverPage, setDiscoverPage] = useState(1);
  const [discoverTotalPages, setDiscoverTotalPages] = useState(1);
  const { addNotification } = useStore();

  // Filters
  const [showFilters, setShowFilters] = useState(false);
  const [discoverType, setDiscoverType] = useState('movie');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [sortBy, setSortBy] = useState('popularity.desc');
  const [language, setLanguage] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [ratingMin, setRatingMin] = useState('');
  const [ratingMax, setRatingMax] = useState('');

  const buildParams = useCallback((pg = 1) => {
    const params = { page: pg };
    if (sortBy) params.sortBy = sortBy;
    if (selectedGenre) params.genre = selectedGenre;
    if (language) params.language = language;
    if (ratingMin) params.voteAverageGte = ratingMin;
    if (ratingMax) params.voteAverageLte = ratingMax;

    if (discoverType === 'movie') {
      if (yearFrom) params.primaryReleaseDateGte = `${yearFrom}-01-01`;
      if (yearTo) params.primaryReleaseDateLte = `${yearTo}-12-31`;
    } else {
      if (yearFrom) params.firstAirDateGte = `${yearFrom}-01-01`;
      if (yearTo) params.firstAirDateLte = `${yearTo}-12-31`;
    }
    return params;
  }, [discoverType, selectedGenre, sortBy, language, yearFrom, yearTo, ratingMin, ratingMax]);

  useEffect(() => {
    loadDiscover(1);
  }, [discoverType, selectedGenre, sortBy, language, yearFrom, yearTo, ratingMin, ratingMax]);

  const loadDiscover = async (loadPage = 1) => {
    setLoadingDiscover(true);
    try {
      const params = buildParams(loadPage);
      let data;
      if (discoverType === 'tv') {
        data = await overseerr.discoverTv(params);
      } else {
        data = await overseerr.discoverMovies(params);
      }
      const items = (data.results || []).map(item => ({
        ...item,
        mediaType: discoverType
      }));
      setDiscover(items);
      setDiscoverPage(loadPage);
      setDiscoverTotalPages(data.totalPages || 1);
    } catch (error) {
      console.error('Failed to load discover:', error);
    } finally {
      setLoadingDiscover(false);
    }
  };

  const handleSearch = async (e, searchPage = 1) => {
    if (e) e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    setLoading(true);
    setSearched(true);
    try {
      const data = await overseerr.search(trimmed, searchPage);
      let items = (data.results || []).filter(r => r.mediaType === 'movie' || r.mediaType === 'tv');

      if (items.length === 0 && searchPage === 1) {
        const alternates = [];
        const stripped = trimmed.replace(/^(the|a|an)\s+/i, '');
        if (stripped !== trimmed) alternates.push(stripped);
        if (!/^the\s/i.test(trimmed)) alternates.push(`the ${trimmed}`);

        for (const alt of alternates) {
          const fallback = await overseerr.search(alt, 1);
          const fallbackItems = (fallback.results || []).filter(r => r.mediaType === 'movie' || r.mediaType === 'tv');
          if (fallbackItems.length > 0) {
            items = fallbackItems;
            break;
          }
        }
      }

      if (searchType === 'movie') {
        items = items.filter(r => r.mediaType === 'movie');
      } else if (searchType === 'tv') {
        items = items.filter(r => r.mediaType === 'tv');
      }

      setResults(items);
      setPage(data.page || 1);
      setTotalPages(data.totalPages || 1);
    } catch (error) {
      addNotification({ type: 'error', message: 'Search failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = (item) => {
    setRequestModal(item);
  };

  const handleDetail = (item) => {
    setDetailModal(item);
  };

  const submitRequest = async (item, opts = {}) => {
    setRequesting(item.id);
    try {
      const mediaType = item.mediaType;
      const requestBody = { mediaType, mediaId: item.id, ...opts };

      if (mediaType === 'tv') {
        const tvDetails = await overseerr.getTv(item.id);
        const seasons = tvDetails.seasons
          ?.filter(s => s.seasonNumber > 0)
          .map(s => s.seasonNumber) || [1];
        requestBody.seasons = seasons;
      }

      await overseerr.createRequest(requestBody);
      addNotification({ type: 'success', message: `Requested "${item.title || item.name}"` });
      setRequestModal(null);

      const updateStatus = (list) =>
        list.map(r =>
          r.id === item.id
            ? { ...r, mediaInfo: { ...r.mediaInfo, status: MEDIA_STATUS.PENDING } }
            : r
        );
      setResults(updateStatus);
      setDiscover(updateStatus);
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to create request';
      addNotification({ type: 'error', message: msg });
    } finally {
      setRequesting(null);
    }
  };

  const clearFilters = () => {
    setSelectedGenre('');
    setSortBy('popularity.desc');
    setLanguage('');
    setYearFrom('');
    setYearTo('');
    setRatingMin('');
    setRatingMax('');
  };

  const hasActiveFilters = selectedGenre || language || yearFrom || yearTo || ratingMin || ratingMax || sortBy !== 'popularity.desc';

  const visibleGenres = GENRES.filter(g => {
    if (discoverType === 'movie') return g.type === 'movie' || g.type === 'both';
    if (discoverType === 'tv') return g.type === 'tv' || g.type === 'both';
    return true;
  });

  const showResults = searched && !loading;
  const showDiscover = !searched && !loading;

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <h1 className="text-3xl font-display font-bold text-white">Search & Discover</h1>
        <p className="text-gray-400 mt-1">Find content and make requests via Overseerr</p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
          <input
            type="text"
            placeholder="Search for movies or TV shows..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!e.target.value.trim()) {
                setSearched(false);
                setResults([]);
              }
            }}
            className="input w-full pl-12 py-3 text-lg"
          />
        </div>
        <div className="flex items-center gap-2">
          {['all', 'movie', 'tv'].map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setSearchType(t)}
              className={clsx(
                'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                searchType === t
                  ? 'bg-accent-primary text-white'
                  : 'bg-dark-700 text-gray-400 hover:text-white'
              )}
            >
              {t === 'all' ? 'All' : t === 'movie' ? 'Movies' : 'TV Shows'}
            </button>
          ))}
          <button type="submit" className="btn-primary py-3" disabled={loading}>
            {loading ? <Loader className="w-5 h-5 animate-spin" /> : <SearchIcon className="w-5 h-5" />}
            <span className="hidden sm:inline">Search</span>
          </button>
        </div>
      </form>

      {/* Loading */}
      {loading && (
        <div className="text-center py-12">
          <Loader className="w-8 h-8 text-accent-primary mx-auto animate-spin" />
          <p className="text-gray-400 mt-4">Searching...</p>
        </div>
      )}

      {/* Search Results */}
      {showResults && results.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <SearchIcon className="w-5 h-5 text-accent-primary" />
            Results for "{query}"
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {results.map(item => (
              <ResultCard key={`${item.mediaType}-${item.id}`} item={item} onRequest={handleRequest} onDetail={handleDetail} requesting={requesting === item.id} />
            ))}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-4">
              <button onClick={() => handleSearch(null, page - 1)} disabled={page <= 1} className="btn-secondary text-sm py-1.5 disabled:opacity-30">
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <span className="text-sm text-gray-400">Page {page} of {totalPages}</span>
              <button onClick={() => handleSearch(null, page + 1)} disabled={page >= totalPages} className="btn-secondary text-sm py-1.5 disabled:opacity-30">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {showResults && results.length === 0 && (
        <div className="text-center py-12">
          <SearchIcon className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-500">No results found for "{query}"</p>
        </div>
      )}

      {/* ========= DISCOVER SECTION ========= */}
      {showDiscover && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-accent-primary" />
              Discover
            </h2>
            <div className="flex items-center gap-2">
              {['movie', 'tv'].map(t => (
                <button
                  key={t}
                  onClick={() => { setDiscoverType(t); clearFilters(); }}
                  className={clsx(
                    'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                    discoverType === t ? 'bg-accent-primary text-white' : 'bg-dark-700 text-gray-400 hover:text-white'
                  )}
                >
                  {t === 'movie' ? 'Movies' : 'TV Shows'}
                </button>
              ))}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={clsx(
                  'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5',
                  showFilters || hasActiveFilters ? 'bg-accent-secondary text-white' : 'bg-dark-700 text-gray-400 hover:text-white'
                )}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filters
                {hasActiveFilters && (
                  <span className="w-2 h-2 rounded-full bg-accent-warning" />
                )}
              </button>
            </div>
          </div>

          {/* Filter Panel */}
          {showFilters && (
            <div className="card space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-accent-primary" />
                  Filter & Sort
                </h3>
                {hasActiveFilters && (
                  <button onClick={clearFilters} className="text-xs text-gray-400 hover:text-white flex items-center gap-1">
                    <X className="w-3 h-3" /> Clear all
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Sort By</label>
                  <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="input w-full text-sm py-1.5">
                    {SORT_OPTIONS.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Year From</label>
                  <input
                    type="number" min="1900" max={currentYear + 5} placeholder="e.g. 2020"
                    value={yearFrom} onChange={e => setYearFrom(e.target.value)}
                    className="input w-full text-sm py-1.5"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Year To</label>
                  <input
                    type="number" min="1900" max={currentYear + 5} placeholder={`e.g. ${currentYear}`}
                    value={yearTo} onChange={e => setYearTo(e.target.value)}
                    className="input w-full text-sm py-1.5"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Min Rating</label>
                  <input
                    type="number" min="0" max="10" step="0.5" placeholder="e.g. 7"
                    value={ratingMin} onChange={e => setRatingMin(e.target.value)}
                    className="input w-full text-sm py-1.5"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Max Rating</label>
                  <input
                    type="number" min="0" max="10" step="0.5" placeholder="e.g. 10"
                    value={ratingMax} onChange={e => setRatingMax(e.target.value)}
                    className="input w-full text-sm py-1.5"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Language</label>
                  <select value={language} onChange={e => setLanguage(e.target.value)} className="input w-full text-sm py-1.5">
                    {LANGUAGES.map(l => (
                      <option key={l.code} value={l.code}>{l.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Genre Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <Tag className="w-4 h-4 text-gray-500 flex-shrink-0" />
            <button
              onClick={() => setSelectedGenre('')}
              className={clsx(
                'px-3 py-1 rounded-full text-xs font-medium transition-colors',
                !selectedGenre ? 'bg-accent-secondary text-white' : 'bg-dark-700 text-gray-400 hover:text-white'
              )}
            >
              All Genres
            </button>
            {visibleGenres.map(genre => (
              <button
                key={genre.id}
                onClick={() => setSelectedGenre(String(genre.id))}
                className={clsx(
                  'px-3 py-1 rounded-full text-xs font-medium transition-colors',
                  selectedGenre === String(genre.id) ? 'bg-accent-secondary text-white' : 'bg-dark-700 text-gray-400 hover:text-white'
                )}
              >
                {genre.name}
              </button>
            ))}
          </div>

          {/* Results */}
          {loadingDiscover ? (
            <div className="text-center py-12">
              <Loader className="w-8 h-8 text-accent-primary mx-auto animate-spin" />
              <p className="text-gray-400 mt-4">Loading...</p>
            </div>
          ) : discover.length > 0 ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {discover.map(item => (
                  <ResultCard key={`${item.mediaType}-${item.id}`} item={item} onRequest={handleRequest} onDetail={handleDetail} requesting={requesting === item.id} />
                ))}
              </div>

              {discoverTotalPages > 1 && (
                <div className="flex items-center justify-center gap-4 pt-4">
                  <button onClick={() => loadDiscover(discoverPage - 1)} disabled={discoverPage <= 1} className="btn-secondary text-sm py-1.5 disabled:opacity-30">
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </button>
                  <span className="text-sm text-gray-400">Page {discoverPage} of {Math.min(discoverTotalPages, 500)}</span>
                  <button onClick={() => loadDiscover(discoverPage + 1)} disabled={discoverPage >= discoverTotalPages} className="btn-secondary text-sm py-1.5 disabled:opacity-30">
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12">
              <TrendingUp className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-500">No content found for these filters</p>
            </div>
          )}
        </div>
      )}

      {/* Detail Modal */}
      {detailModal && (
        <DetailModal
          item={detailModal}
          onClose={() => setDetailModal(null)}
          onRequest={handleRequest}
        />
      )}

      {/* Request Modal */}
      {requestModal && (
        <RequestModal
          item={requestModal}
          onClose={() => setRequestModal(null)}
          onSubmit={submitRequest}
          submitting={requesting === requestModal.id}
        />
      )}
    </div>
  );
}

export default Search;
