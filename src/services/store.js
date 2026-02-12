import { create } from 'zustand';
import { getHealth, getDashboard, getActivity, auth, sonarr, radarr, overseerr, qbittorrent, bazarr, plex } from '../services/api';

export const useStore = create((set, get) => ({
  // ============ AUTH ============
  user: JSON.parse(localStorage.getItem('mediahub_user') || 'null'),
  isAuthenticated: !!localStorage.getItem('mediahub_token'),

  login: async (username, password) => {
    const result = await auth.login(username, password);
    localStorage.setItem('mediahub_token', result.token);
    localStorage.setItem('mediahub_user', JSON.stringify(result.user));
    set({ user: result.user, isAuthenticated: true });
  },

  logout: () => {
    localStorage.removeItem('mediahub_token');
    localStorage.removeItem('mediahub_user');
    get().disconnectWebSocket();
    set({ user: null, isAuthenticated: false });
  },

  checkAuth: () => {
    const token = localStorage.getItem('mediahub_token');
    const user = JSON.parse(localStorage.getItem('mediahub_user') || 'null');
    set({ isAuthenticated: !!token, user });
  },

  // ============ WEBSOCKET ============
  wsConnected: false,
  _ws: null,

  connectWebSocket: () => {
    const token = localStorage.getItem('mediahub_token');
    if (!token) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws?token=${token}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      set({ wsConnected: true });
    };

    ws.onclose = () => {
      set({ wsConnected: false, _ws: null });
      // Reconnect after 3 seconds
      setTimeout(() => {
        if (get().isAuthenticated) get().connectWebSocket();
      }, 3000);
    };

    ws.onerror = () => {
      ws.close();
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        get()._handleWsMessage(msg);
      } catch {}
    };

    set({ _ws: ws });
  },

  disconnectWebSocket: () => {
    const ws = get()._ws;
    if (ws) ws.close();
    set({ _ws: null, wsConnected: false });
  },

  _handleWsMessage: (msg) => {
    switch (msg.type) {
      case 'init':
        set({
          health: msg.data.health,
          torrents: msg.data.torrents || [],
          dashboard: {
            queues: msg.data.queues || { sonarr: [], radarr: [] },
            calendar: msg.data.calendar || { tv: [], movies: [] },
            torrents: msg.data.torrents || [],
            requests: msg.data.requests || []
          },
          plexSessions: msg.data.plexSessions || [],
          activityEvents: msg.data.activity || []
        });
        break;
      case 'health':
        set({ health: msg.data });
        break;
      case 'torrents':
        set(state => ({
          torrents: msg.data,
          dashboard: { ...state.dashboard, torrents: msg.data }
        }));
        break;
      case 'queues':
        set(state => ({
          dashboard: { ...state.dashboard, queues: msg.data }
        }));
        break;
      case 'calendar':
        set(state => ({
          dashboard: { ...state.dashboard, calendar: msg.data }
        }));
        break;
      case 'plex:sessions':
        set({ plexSessions: msg.data });
        break;
      case 'requests':
        set(state => ({
          dashboard: { ...state.dashboard, requests: msg.data }
        }));
        break;
      case 'activity':
        set(state => ({
          activityEvents: [msg.data, ...state.activityEvents].slice(0, 200)
        }));
        // Also add as persistent notification
        get().addPersistentNotification({
          title: msg.data.title,
          body: msg.data.message,
          timestamp: msg.data.timestamp
        });
        break;
      case 'notification':
        get().addNotification(msg.data);
        break;
    }
  },

  // ============ PERSISTENT NOTIFICATIONS (Header bell) ============
  persistentNotifications: [],
  unreadNotificationCount: 0,

  addPersistentNotification: (notification) => {
    set(state => ({
      persistentNotifications: [{ ...notification, id: Date.now() }, ...state.persistentNotifications].slice(0, 50),
      unreadNotificationCount: state.unreadNotificationCount + 1
    }));
  },

  markNotificationsRead: () => {
    set({ unreadNotificationCount: 0 });
  },

  // ============ HEALTH ============
  health: {
    sonarr: false,
    radarr: false,
    overseerr: false,
    qbittorrent: false,
    bazarr: false,
    plex: false
  },

  // Dashboard data
  dashboard: {
    queues: { sonarr: [], radarr: [] },
    calendar: { tv: [], movies: [] },
    torrents: [],
    requests: []
  },

  // Loading states
  loading: {
    health: false,
    dashboard: false,
    torrents: false,
    series: false,
    movies: false
  },

  // Data
  series: [],
  movies: [],
  torrents: [],
  requests: [],

  // Selected items for actions
  selectedTorrents: [],

  // Toast notifications
  notifications: [],

  // Discover (Overseerr)
  discoverMovies: [],
  discoverTv: [],

  // Plex
  plexSessions: [],
  plexLibraries: [],

  // Bazarr
  bazarrSeries: [],
  bazarrMovies: [],
  subtitleHistory: [],

  // Activity
  activityEvents: [],

  // Actions
  setLoading: (key, value) => set(state => ({
    loading: { ...state.loading, [key]: value }
  })),

  addNotification: (notification) => {
    const id = Date.now();
    set(state => ({
      notifications: [...state.notifications, { ...notification, id }]
    }));
    setTimeout(() => {
      set(state => ({
        notifications: state.notifications.filter(n => n.id !== id)
      }));
    }, 5000);
  },

  // Health check
  checkHealth: async () => {
    set(state => ({ loading: { ...state.loading, health: true } }));
    try {
      const health = await getHealth();
      set({ health });
    } catch (error) {
      console.error('Health check failed:', error);
    } finally {
      set(state => ({ loading: { ...state.loading, health: false } }));
    }
  },

  // Dashboard
  fetchDashboard: async () => {
    set(state => ({ loading: { ...state.loading, dashboard: true } }));
    try {
      const dashboard = await getDashboard();
      set({ dashboard });
    } catch (error) {
      console.error('Dashboard fetch failed:', error);
    } finally {
      set(state => ({ loading: { ...state.loading, dashboard: false } }));
    }
  },

  // Torrents
  fetchTorrents: async () => {
    set(state => ({ loading: { ...state.loading, torrents: true } }));
    try {
      const torrents = await qbittorrent.getTorrents();
      set({ torrents });
    } catch (error) {
      console.error('Torrents fetch failed:', error);
    } finally {
      set(state => ({ loading: { ...state.loading, torrents: false } }));
    }
  },

  pauseTorrents: async (hashes) => {
    try {
      await qbittorrent.pauseTorrents(hashes);
      get().addNotification({ type: 'success', message: 'Torrents paused' });
      get().fetchTorrents();
    } catch (error) {
      get().addNotification({ type: 'error', message: 'Failed to pause torrents' });
    }
  },

  resumeTorrents: async (hashes) => {
    try {
      await qbittorrent.resumeTorrents(hashes);
      get().addNotification({ type: 'success', message: 'Torrents resumed' });
      get().fetchTorrents();
    } catch (error) {
      get().addNotification({ type: 'error', message: 'Failed to resume torrents' });
    }
  },

  deleteTorrents: async (hashes, deleteFiles = false) => {
    try {
      await qbittorrent.deleteTorrents(hashes, deleteFiles);
      get().addNotification({ type: 'success', message: 'Torrents deleted' });
      get().fetchTorrents();
    } catch (error) {
      get().addNotification({ type: 'error', message: 'Failed to delete torrents' });
    }
  },

  // Series
  fetchSeries: async () => {
    set(state => ({ loading: { ...state.loading, series: true } }));
    try {
      const series = await sonarr.getSeries();
      set({ series });
    } catch (error) {
      console.error('Series fetch failed:', error);
    } finally {
      set(state => ({ loading: { ...state.loading, series: false } }));
    }
  },

  searchSeriesEpisodes: async (seriesId) => {
    try {
      await sonarr.searchEpisodes(seriesId);
      get().addNotification({ type: 'success', message: 'Search started' });
    } catch (error) {
      get().addNotification({ type: 'error', message: 'Failed to start search' });
    }
  },

  // Movies
  fetchMovies: async () => {
    set(state => ({ loading: { ...state.loading, movies: true } }));
    try {
      const movies = await radarr.getMovies();
      set({ movies });
    } catch (error) {
      console.error('Movies fetch failed:', error);
    } finally {
      set(state => ({ loading: { ...state.loading, movies: false } }));
    }
  },

  searchMovie: async (movieId) => {
    try {
      await radarr.searchMovie([movieId]);
      get().addNotification({ type: 'success', message: 'Search started' });
    } catch (error) {
      get().addNotification({ type: 'error', message: 'Failed to start search' });
    }
  },

  // Requests
  fetchRequests: async () => {
    try {
      const data = await overseerr.getRequests();
      const requests = data.results || [];

      const enriched = await Promise.all(
        requests.map(async (req) => {
          try {
            const tmdbId = req.media?.tmdbId;
            const type = req.media?.mediaType || req.type;
            if (!tmdbId) return req;

            const details = type === 'movie'
              ? await overseerr.getMovie(tmdbId)
              : await overseerr.getTv(tmdbId);

            return {
              ...req,
              media: {
                ...req.media,
                title: details.title,
                name: details.name,
                posterPath: details.posterPath,
                releaseDate: details.releaseDate,
                firstAirDate: details.firstAirDate,
                overview: details.overview
              }
            };
          } catch {
            return req;
          }
        })
      );

      set({ requests: enriched });
    } catch (error) {
      console.error('Requests fetch failed:', error);
    }
  },

  approveRequest: async (id) => {
    try {
      await overseerr.approveRequest(id);
      get().addNotification({ type: 'success', message: 'Request approved' });
      get().fetchRequests();
    } catch (error) {
      get().addNotification({ type: 'error', message: 'Failed to approve request' });
    }
  },

  declineRequest: async (id) => {
    try {
      await overseerr.declineRequest(id);
      get().addNotification({ type: 'success', message: 'Request declined' });
      get().fetchRequests();
    } catch (error) {
      get().addNotification({ type: 'error', message: 'Failed to decline request' });
    }
  },

  // Bazarr
  fetchBazarrSeries: async () => {
    try {
      const data = await bazarr.getSeries();
      set({ bazarrSeries: data?.data || data || [] });
    } catch (error) {
      console.error('Bazarr series fetch failed:', error);
    }
  },

  fetchBazarrMovies: async () => {
    try {
      const data = await bazarr.getMovies();
      set({ bazarrMovies: data?.data || data || [] });
    } catch (error) {
      console.error('Bazarr movies fetch failed:', error);
    }
  },

  fetchSubtitleHistory: async () => {
    try {
      const [seriesHistory, moviesHistory] = await Promise.all([
        bazarr.getSeriesHistory().catch(() => ({ data: [] })),
        bazarr.getMoviesHistory().catch(() => ({ data: [] }))
      ]);
      const combined = [
        ...(seriesHistory?.data || seriesHistory || []).map(h => ({ ...h, type: 'series' })),
        ...(moviesHistory?.data || moviesHistory || []).map(h => ({ ...h, type: 'movie' }))
      ].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      set({ subtitleHistory: combined });
    } catch (error) {
      console.error('Subtitle history fetch failed:', error);
    }
  },

  // Activity
  fetchActivity: async () => {
    try {
      const events = await getActivity({ limit: 50 });
      set({ activityEvents: events });
    } catch (error) {
      console.error('Activity fetch failed:', error);
    }
  },

  // Discover (Overseerr)
  fetchDiscoverMovies: async () => {
    try {
      const data = await overseerr.discoverMovies({ page: 1 });
      set({ discoverMovies: data?.results || [] });
    } catch (error) {
      console.error('Discover movies fetch failed:', error);
    }
  },

  fetchDiscoverTv: async () => {
    try {
      const data = await overseerr.discoverTv({ page: 1 });
      set({ discoverTv: data?.results || [] });
    } catch (error) {
      console.error('Discover TV fetch failed:', error);
    }
  },

  // Plex
  fetchPlexSessions: async () => {
    try {
      const data = await plex.getSessions();
      set({ plexSessions: data?.MediaContainer?.Metadata || [] });
    } catch (error) {
      console.error('Plex sessions fetch failed:', error);
    }
  },

  fetchPlexLibraries: async () => {
    try {
      const data = await plex.getLibraries();
      set({ plexLibraries: data?.MediaContainer?.Directory || [] });
    } catch (error) {
      console.error('Plex libraries fetch failed:', error);
    }
  }
}));
