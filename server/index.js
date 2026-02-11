import express from 'express';
import cors from 'cors';
import axios from 'axios';
import dotenv from 'dotenv';
import http from 'http';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { initAuth, loginUser, authMiddleware, getUsers, createUser, deleteUser, changePassword } from './auth.js';
import { setupWebSocket, setQbitCookie } from './websocket.js';
import { getEvents } from './activity.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// Serve built frontend in production
app.use(express.static(join(__dirname, '..', 'dist')));

const PORT = process.env.PORT || 3001;

// Store qBittorrent session cookie
let qbitCookie = null;

// Config from environment
const config = {
  sonarr: {
    url: process.env.SONARR_URL || 'http://localhost:8989',
    apiKey: process.env.SONARR_API_KEY
  },
  radarr: {
    url: process.env.RADARR_URL || 'http://localhost:7878',
    apiKey: process.env.RADARR_API_KEY
  },
  overseerr: {
    url: process.env.OVERSEERR_URL || 'http://localhost:5055',
    apiKey: process.env.OVERSEERR_API_KEY
  },
  bazarr: {
    url: process.env.BAZARR_URL || 'http://localhost:6767',
    apiKey: process.env.BAZARR_API_KEY
  },
  qbittorrent: {
    url: process.env.QBITTORRENT_URL || 'http://localhost:8080',
    username: process.env.QBITTORRENT_USERNAME || 'admin',
    password: process.env.QBITTORRENT_PASSWORD || 'adminadmin'
  },
  plex: {
    url: process.env.PLEX_URL || 'http://localhost:32400',
    token: process.env.PLEX_TOKEN
  }
};

// ============ AUTH ROUTES (public) ============
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const result = await loginUser(username, password);
    if (!result) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ AUTH MIDDLEWARE (protect all /api/* except login) ============
app.use('/api', authMiddleware);

// ============ AUTH MANAGEMENT ROUTES ============
app.get('/api/auth/users', (req, res) => {
  res.json(getUsers());
});

app.post('/api/auth/users', async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
    const { username, password, role } = req.body;
    const user = await createUser(username, password, role);
    res.json(user);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/auth/users/:id', (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
    deleteUser(parseInt(req.params.id));
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/auth/users/:id/password', async (req, res) => {
  try {
    const targetId = parseInt(req.params.id);
    if (req.user.role !== 'admin' && req.user.id !== targetId) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    await changePassword(targetId, req.body.password);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ============ ACTIVITY ============
app.get('/api/activity', (req, res) => {
  const filters = {};
  if (req.query.service) filters.service = req.query.service;
  if (req.query.type) filters.type = req.query.type;
  if (req.query.limit) filters.limit = parseInt(req.query.limit);
  res.json(getEvents(filters));
});

// ============ SONARR ============
app.all('/api/sonarr/*', async (req, res) => {
  try {
    const path = req.params[0];
    const response = await axios({
      method: req.method,
      url: `${config.sonarr.url}/api/v3/${path}`,
      headers: { 'X-Api-Key': config.sonarr.apiKey },
      params: req.query,
      data: req.body
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({ error: error.message });
  }
});

// ============ RADARR ============
app.all('/api/radarr/*', async (req, res) => {
  try {
    const path = req.params[0];
    const response = await axios({
      method: req.method,
      url: `${config.radarr.url}/api/v3/${path}`,
      headers: { 'X-Api-Key': config.radarr.apiKey },
      params: req.query,
      data: req.body
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({ error: error.message });
  }
});

// ============ OVERSEERR ============
app.all('/api/overseerr/*', async (req, res) => {
  const path = req.params[0];
  try {
    const response = await axios({
      method: req.method,
      url: `${config.overseerr.url}/api/v1/${path}`,
      headers: {
        'X-Api-Key': config.overseerr.apiKey,
        'Content-Type': 'application/json'
      },
      params: req.query,
      data: req.body
    });
    res.json(response.data);
  } catch (error) {
    console.error(`Overseerr ${req.method} /${path} failed:`, error.response?.status, error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: error.message,
      details: error.response?.data
    });
  }
});

// ============ BAZARR ============
app.all('/api/bazarr/*', async (req, res) => {
  try {
    const path = req.params[0];
    // Pass raw query string through to avoid Express/axios re-serializing
    // array params like seriesid[] incorrectly
    const qs = req.originalUrl.includes('?') ? req.originalUrl.split('?')[1] : '';
    const url = `${config.bazarr.url}/api/${path}${qs ? '?' + qs : ''}`;
    const response = await axios({
      method: req.method,
      url,
      headers: { 'X-API-KEY': config.bazarr.apiKey },
      data: req.body
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({ error: error.message });
  }
});

// ============ QBITTORRENT ============
async function qbitLogin() {
  try {
    let password = config.qbittorrent.password;
    try { password = decodeURIComponent(password); } catch(e) { /* use as-is */ }

    const masked = password.length > 2
      ? password[0] + '*'.repeat(password.length - 2) + password[password.length - 1]
      : '***';
    console.log(`qBittorrent login attempt to ${config.qbittorrent.url} as ${config.qbittorrent.username} (password: ${masked})`);

    const params = new URLSearchParams();
    params.append('username', config.qbittorrent.username);
    params.append('password', password);

    const response = await axios.post(
      `${config.qbittorrent.url}/api/v2/auth/login`,
      params.toString(),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Referer: config.qbittorrent.url
        }
      }
    );
    const cookies = response.headers['set-cookie'];
    if (cookies) {
      qbitCookie = cookies[0].split(';')[0];
    }
    console.log('qBittorrent login:', qbitCookie ? 'success' : `failed — response: ${response.data}`);
    // Share cookie with WebSocket polling
    setQbitCookie(qbitCookie);
    return !!qbitCookie;
  } catch (error) {
    console.error('qBittorrent login failed:', error.message);
    return false;
  }
}

app.all('/api/qbittorrent/*', async (req, res) => {
  try {
    if (!qbitCookie) {
      const ok = await qbitLogin();
      if (!ok) {
        return res.status(502).json({ error: 'qBittorrent login failed — check credentials' });
      }
    }

    const path = req.params[0];
    const response = await axios({
      method: req.method,
      url: `${config.qbittorrent.url}/api/v2/${path}`,
      headers: {
        Cookie: qbitCookie,
        Referer: config.qbittorrent.url
      },
      params: req.query,
      data: req.body
    });
    res.json(response.data);
  } catch (error) {
    // If unauthorized, try to re-login
    if (error.response?.status === 403) {
      qbitCookie = null;
      const ok = await qbitLogin();
      if (!ok) {
        return res.status(502).json({ error: 'qBittorrent re-login failed — check credentials' });
      }
      // Retry once
      try {
        const path = req.params[0];
        const response = await axios({
          method: req.method,
          url: `${config.qbittorrent.url}/api/v2/${path}`,
          headers: {
            Cookie: qbitCookie,
            Referer: config.qbittorrent.url
          },
          params: req.query,
          data: req.body
        });
        return res.json(response.data);
      } catch (retryError) {
        return res.status(retryError.response?.status || 500).json({ error: retryError.message });
      }
    }
    res.status(error.response?.status || 500).json({ error: error.message });
  }
});

// ============ PLEX ============
app.all('/api/plex/*', async (req, res) => {
  try {
    const path = req.params[0];
    const response = await axios({
      method: req.method,
      url: `${config.plex.url}/${path}`,
      headers: {
        'X-Plex-Token': config.plex.token,
        Accept: 'application/json'
      },
      params: req.query,
      data: req.body
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({ error: error.message });
  }
});

// ============ HEALTH CHECK ============
app.get('/api/health', async (req, res) => {
  const status = {
    sonarr: false,
    radarr: false,
    overseerr: false,
    bazarr: false,
    qbittorrent: false,
    plex: false
  };

  const checks = [
    axios.get(`${config.sonarr.url}/api/v3/system/status`, {
      headers: { 'X-Api-Key': config.sonarr.apiKey }
    }).then(() => status.sonarr = true).catch(() => {}),

    axios.get(`${config.radarr.url}/api/v3/system/status`, {
      headers: { 'X-Api-Key': config.radarr.apiKey }
    }).then(() => status.radarr = true).catch(() => {}),

    axios.get(`${config.overseerr.url}/api/v1/status`, {
      headers: { 'X-Api-Key': config.overseerr.apiKey }
    }).then(() => status.overseerr = true).catch(() => {}),

    axios.get(`${config.bazarr.url}/api/system/status`, {
      headers: { 'X-API-KEY': config.bazarr.apiKey }
    }).then(() => status.bazarr = true).catch(() => {}),

    axios.get(`${config.qbittorrent.url}/api/v2/app/version`, {
      headers: { Cookie: qbitCookie, Referer: config.qbittorrent.url }
    }).then(() => status.qbittorrent = true).catch(() => {}),

    axios.get(`${config.plex.url}/identity`, {
      headers: { 'X-Plex-Token': config.plex.token }
    }).then(() => status.plex = true).catch(() => {})
  ];

  await Promise.all(checks);
  res.json(status);
});

// ============ AGGREGATED DASHBOARD DATA ============
app.get('/api/dashboard', async (req, res) => {
  try {
    const [
      sonarrQueue,
      radarrQueue,
      sonarrCalendar,
      radarrCalendar,
      torrents,
      requests
    ] = await Promise.all([
      axios.get(`${config.sonarr.url}/api/v3/queue`, {
        headers: { 'X-Api-Key': config.sonarr.apiKey }
      }).then(r => r.data).catch(() => ({ records: [] })),

      axios.get(`${config.radarr.url}/api/v3/queue`, {
        headers: { 'X-Api-Key': config.radarr.apiKey }
      }).then(r => r.data).catch(() => ({ records: [] })),

      axios.get(`${config.sonarr.url}/api/v3/calendar`, {
        headers: { 'X-Api-Key': config.sonarr.apiKey },
        params: {
          start: new Date().toISOString(),
          end: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          includeSeries: true
        }
      }).then(r => r.data).catch(() => []),

      axios.get(`${config.radarr.url}/api/v3/calendar`, {
        headers: { 'X-Api-Key': config.radarr.apiKey },
        params: { start: new Date().toISOString(), end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() }
      }).then(r => r.data).catch(() => []),

      axios.get(`${config.qbittorrent.url}/api/v2/torrents/info`, {
        headers: { Cookie: qbitCookie, Referer: config.qbittorrent.url }
      }).then(r => r.data).catch(() => []),

      axios.get(`${config.overseerr.url}/api/v1/request`, {
        headers: { 'X-Api-Key': config.overseerr.apiKey },
        params: { take: 10, skip: 0 }
      }).then(r => r.data).catch(() => ({ results: [] }))
    ]);

    res.json({
      queues: {
        sonarr: sonarrQueue.records || [],
        radarr: radarrQueue.records || []
      },
      calendar: {
        tv: sonarrCalendar,
        movies: radarrCalendar
      },
      torrents: torrents || [],
      requests: requests.results || []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// SPA fallback — serve index.html for client-side routes
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, '..', 'dist', 'index.html'));
});

// ============ STARTUP ============
initAuth();

const httpServer = http.createServer(app);
setupWebSocket(httpServer, config);

httpServer.listen(PORT, () => {
  console.log(`Media Hub API running on port ${PORT}`);
  console.log(`WebSocket server available at ws://localhost:${PORT}/ws`);
  qbitLogin();
});
