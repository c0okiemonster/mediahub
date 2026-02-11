import axios from 'axios';

const api = axios.create({
  baseURL: '/api'
});

// JWT request interceptor
api.interceptors.request.use(config => {
  const token = localStorage.getItem('mediahub_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 401 response interceptor — redirect to login
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('mediahub_token');
      localStorage.removeItem('mediahub_user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// ============ AUTH ============
export const auth = {
  login: (username, password) => api.post('/auth/login', { username, password }).then(r => r.data),
  getUsers: () => api.get('/auth/users').then(r => r.data),
  createUser: (data) => api.post('/auth/users', data).then(r => r.data),
  deleteUser: (id) => api.delete(`/auth/users/${id}`).then(r => r.data),
  changePassword: (id, password) => api.put(`/auth/users/${id}/password`, { password }).then(r => r.data)
};

// ============ HEALTH ============
export const getHealth = () => api.get('/health').then(r => r.data);
export const getDashboard = () => api.get('/dashboard').then(r => r.data);

// ============ ACTIVITY ============
export const getActivity = (filters = {}) => api.get('/activity', { params: filters }).then(r => r.data);

// ============ SONARR ============
export const sonarr = {
  getSeries: () => api.get('/sonarr/series').then(r => r.data),
  getSeriesById: (id) => api.get(`/sonarr/series/${id}`).then(r => r.data),
  searchSeries: (term) => api.get('/sonarr/series/lookup', { params: { term } }).then(r => r.data),
  addSeries: (data) => api.post('/sonarr/series', data).then(r => r.data),
  deleteSeries: (id, deleteFiles = false) => api.delete(`/sonarr/series/${id}`, { params: { deleteFiles } }).then(r => r.data),

  getEpisodes: (seriesId) => api.get('/sonarr/episode', { params: { seriesId } }).then(r => r.data),

  getQueue: () => api.get('/sonarr/queue').then(r => r.data),
  deleteQueue: (id, removeFromClient = true, blocklist = false) =>
    api.delete(`/sonarr/queue/${id}`, { params: { removeFromClient, blocklist } }).then(r => r.data),

  getCalendar: (start, end) => api.get('/sonarr/calendar', { params: { start, end } }).then(r => r.data),
  getHistory: (page = 1, pageSize = 20) => api.get('/sonarr/history', { params: { page, pageSize } }).then(r => r.data),

  runCommand: (name, data = {}) => api.post('/sonarr/command', { name, ...data }).then(r => r.data),
  searchEpisodes: (seriesId) => sonarr.runCommand('SeriesSearch', { seriesId }),
  refreshSeries: (seriesId) => sonarr.runCommand('RefreshSeries', { seriesId }),

  getProfiles: () => api.get('/sonarr/qualityprofile').then(r => r.data),
  getRootFolders: () => api.get('/sonarr/rootfolder').then(r => r.data),
  getHealth: () => api.get('/sonarr/health').then(r => r.data),
  getStatus: () => api.get('/sonarr/system/status').then(r => r.data)
};

// ============ RADARR ============
export const radarr = {
  getMovies: () => api.get('/radarr/movie').then(r => r.data),
  getMovieById: (id) => api.get(`/radarr/movie/${id}`).then(r => r.data),
  searchMovies: (term) => api.get('/radarr/movie/lookup', { params: { term } }).then(r => r.data),
  addMovie: (data) => api.post('/radarr/movie', data).then(r => r.data),
  deleteMovie: (id, deleteFiles = false) => api.delete(`/radarr/movie/${id}`, { params: { deleteFiles } }).then(r => r.data),

  getQueue: () => api.get('/radarr/queue').then(r => r.data),
  deleteQueue: (id, removeFromClient = true, blocklist = false) =>
    api.delete(`/radarr/queue/${id}`, { params: { removeFromClient, blocklist } }).then(r => r.data),

  getCalendar: (start, end) => api.get('/radarr/calendar', { params: { start, end } }).then(r => r.data),
  getHistory: (page = 1, pageSize = 20) => api.get('/radarr/history', { params: { page, pageSize } }).then(r => r.data),

  runCommand: (name, data = {}) => api.post('/radarr/command', { name, ...data }).then(r => r.data),
  searchMovie: (movieIds) => radarr.runCommand('MoviesSearch', { movieIds }),
  refreshMovie: (movieIds) => radarr.runCommand('RefreshMovie', { movieIds }),

  getProfiles: () => api.get('/radarr/qualityprofile').then(r => r.data),
  getRootFolders: () => api.get('/radarr/rootfolder').then(r => r.data),
  getHealth: () => api.get('/radarr/health').then(r => r.data),
  getStatus: () => api.get('/radarr/system/status').then(r => r.data)
};

// ============ OVERSEERR ============
export const overseerr = {
  getRequests: (take = 20, skip = 0) => api.get('/overseerr/request', { params: { take, skip } }).then(r => r.data),
  getRequestById: (id) => api.get(`/overseerr/request/${id}`).then(r => r.data),
  createRequest: (data) => api.post('/overseerr/request', data).then(r => r.data),
  deleteRequest: (id) => api.delete(`/overseerr/request/${id}`).then(r => r.data),
  approveRequest: (id) => api.post(`/overseerr/request/${id}/approve`).then(r => r.data),
  declineRequest: (id) => api.post(`/overseerr/request/${id}/decline`).then(r => r.data),

  search: (query, page = 1) => api.get('/overseerr/search', { params: { query, page } }).then(r => r.data),
  getMovie: (tmdbId) => api.get(`/overseerr/movie/${tmdbId}`).then(r => r.data),
  getTv: (tmdbId) => api.get(`/overseerr/tv/${tmdbId}`).then(r => r.data),

  discoverMovies: (params = {}) => api.get('/overseerr/discover/movies', { params }).then(r => r.data),
  discoverTv: (params = {}) => api.get('/overseerr/discover/tv', { params }).then(r => r.data),
  discoverMoviesByGenre: (genreId, page = 1) => api.get(`/overseerr/discover/movies/genre/${genreId}`, { params: { page } }).then(r => r.data),
  discoverTvByGenre: (genreId, page = 1) => api.get(`/overseerr/discover/tv/genre/${genreId}`, { params: { page } }).then(r => r.data),

  getRadarrServices: () => api.get('/overseerr/service/radarr').then(r => r.data),
  getSonarrServices: () => api.get('/overseerr/service/sonarr').then(r => r.data),
  getRadarrServiceById: (id) => api.get(`/overseerr/service/radarr/${id}`).then(r => r.data),
  getSonarrServiceById: (id) => api.get(`/overseerr/service/sonarr/${id}`).then(r => r.data),

  getUsers: () => api.get('/overseerr/user').then(r => r.data),
  getStatus: () => api.get('/overseerr/status').then(r => r.data)
};

// ============ QBITTORRENT ============
export const qbittorrent = {
  getTorrents: (filter) => api.get('/qbittorrent/torrents/info', { params: { filter } }).then(r => r.data),
  getTorrentProperties: (hash) => api.get('/qbittorrent/torrents/properties', { params: { hash } }).then(r => r.data),
  getTorrentFiles: (hash) => api.get('/qbittorrent/torrents/files', { params: { hash } }).then(r => r.data),

  addTorrent: (urls) => {
    const formData = new FormData();
    formData.append('urls', urls);
    return api.post('/qbittorrent/torrents/add', formData).then(r => r.data);
  },

  pauseTorrents: (hashes) => api.post('/qbittorrent/torrents/pause', `hashes=${hashes}`).then(r => r.data),
  resumeTorrents: (hashes) => api.post('/qbittorrent/torrents/resume', `hashes=${hashes}`).then(r => r.data),
  deleteTorrents: (hashes, deleteFiles = false) =>
    api.post('/qbittorrent/torrents/delete', `hashes=${hashes}&deleteFiles=${deleteFiles}`).then(r => r.data),
  recheckTorrents: (hashes) => api.post('/qbittorrent/torrents/recheck', `hashes=${hashes}`).then(r => r.data),

  getTransferInfo: () => api.get('/qbittorrent/transfer/info').then(r => r.data),
  getVersion: () => api.get('/qbittorrent/app/version').then(r => r.data),
  getPreferences: () => api.get('/qbittorrent/app/preferences').then(r => r.data)
};

// ============ BAZARR ============
export const bazarr = {
  getSeries: () => api.get('/bazarr/series').then(r => r.data),
  getSeriesById: (id) => api.get(`/bazarr/series/${id}`).then(r => r.data),
  getEpisodes: (seriesId) => api.get(`/bazarr/episodes?seriesid[]=${seriesId}`).then(r => r.data),

  getMovies: () => api.get('/bazarr/movies').then(r => r.data),
  getMovieById: (id) => api.get(`/bazarr/movies/${id}`).then(r => r.data),

  getSeriesHistory: () => api.get('/bazarr/history/series').then(r => r.data),
  getMoviesHistory: () => api.get('/bazarr/history/movies').then(r => r.data),

  searchSubtitles: (id, type, language) => api.post('/bazarr/subtitles', { id, type, language }).then(r => r.data),

  // Trigger wanted subtitle search
  searchWantedSeries: () => api.post('/bazarr/system/tasks?taskid=wanted_search_missing_subtitles_series').then(r => r.data),
  searchWantedMovies: () => api.post('/bazarr/system/tasks?taskid=wanted_search_missing_subtitles_movies').then(r => r.data),

  getProviders: () => api.get('/bazarr/providers').then(r => r.data),
  getLanguages: () => api.get('/bazarr/languages').then(r => r.data),
  getStatus: () => api.get('/bazarr/system/status').then(r => r.data),
  getHealth: () => api.get('/bazarr/system/health').then(r => r.data)
};

// ============ PLEX ============
export const plex = {
  getServerInfo: () => api.get('/plex/').then(r => r.data),
  getLibraries: () => api.get('/plex/library/sections').then(r => r.data),
  getLibraryItems: (sectionId) => api.get(`/plex/library/sections/${sectionId}/all`).then(r => r.data),

  getMetadata: (id) => api.get(`/plex/library/metadata/${id}`).then(r => r.data),
  getChildren: (id) => api.get(`/plex/library/metadata/${id}/children`).then(r => r.data),

  getSessions: () => api.get('/plex/status/sessions').then(r => r.data),
  getActivities: () => api.get('/plex/activities').then(r => r.data),

  refreshLibrary: (sectionId) => api.post(`/plex/library/sections/${sectionId}/refresh`).then(r => r.data),

  search: (query) => api.get('/plex/hubs/search', { params: { query } }).then(r => r.data)
};

export default api;
