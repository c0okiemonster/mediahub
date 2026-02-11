import { WebSocketServer } from 'ws';
import axios from 'axios';
import { verifyToken } from './auth.js';
import { logEvent, getEvents } from './activity.js';

let wss;
let previousHealth = {};
let previousTorrentStates = {};

function broadcast(type, data) {
  if (!wss) return;
  const message = JSON.stringify({ type, data, timestamp: Date.now() });
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(message);
    }
  });
}

function broadcastActivity(event) {
  broadcast('activity', event);
}

export function setupWebSocket(server, config) {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', async (ws, req) => {
    const url = new URL(req.url, 'http://localhost');
    const token = url.searchParams.get('token');

    if (!token || !verifyToken(token)) {
      ws.close(4001, 'Unauthorized');
      return;
    }

    // Send initial state
    const initData = await gatherFullState(config);
    ws.send(JSON.stringify({ type: 'init', data: initData, timestamp: Date.now() }));
  });

  // Start polling loops
  startPolling(config);

  return wss;
}

async function gatherFullState(config) {
  const [health, torrents, queues, calendar, plexSessions, requests] = await Promise.all([
    fetchHealth(config),
    fetchTorrents(config),
    fetchQueues(config),
    fetchCalendar(config),
    fetchPlexSessions(config),
    fetchRequests(config)
  ]);
  return { health, torrents, queues, calendar, plexSessions, requests, activity: getEvents({ limit: 50 }) };
}

function startPolling(config) {
  // Health: every 30s
  setInterval(async () => {
    const health = await fetchHealth(config);
    // Detect changes for activity logging
    for (const [service, isUp] of Object.entries(health)) {
      if (previousHealth[service] !== undefined && previousHealth[service] !== isUp) {
        const event = logEvent({
          service,
          type: 'health',
          title: `${service} ${isUp ? 'recovered' : 'went down'}`,
          message: `${service} is now ${isUp ? 'online' : 'offline'}`
        });
        broadcastActivity(event);
      }
    }
    previousHealth = { ...health };
    broadcast('health', health);
  }, 30000);

  // Torrents: every 5s
  setInterval(async () => {
    const torrents = await fetchTorrents(config);
    // Detect completed downloads
    for (const t of torrents) {
      const prev = previousTorrentStates[t.hash];
      if (prev && prev < 1 && t.progress >= 1) {
        const event = logEvent({
          service: 'qbittorrent',
          type: 'download',
          title: 'Download complete',
          message: t.name
        });
        broadcastActivity(event);
      }
      previousTorrentStates[t.hash] = t.progress;
    }
    broadcast('torrents', torrents);
  }, 5000);

  // Queues: every 15s
  setInterval(async () => {
    const queues = await fetchQueues(config);
    broadcast('queues', queues);
  }, 15000);

  // Calendar: every 60s
  setInterval(async () => {
    const calendar = await fetchCalendar(config);
    broadcast('calendar', calendar);
  }, 60000);

  // Plex sessions: every 10s
  setInterval(async () => {
    const plexSessions = await fetchPlexSessions(config);
    broadcast('plex:sessions', plexSessions);
  }, 10000);

  // Requests: every 30s
  setInterval(async () => {
    const requests = await fetchRequests(config);
    broadcast('requests', requests);
  }, 30000);
}

// Store qBit cookie for WebSocket polling (shared with main server)
let qbitCookie = null;
export function setQbitCookie(cookie) { qbitCookie = cookie; }

async function fetchHealth(config) {
  const status = { sonarr: false, radarr: false, overseerr: false, bazarr: false, qbittorrent: false, plex: false };
  await Promise.all([
    axios.get(`${config.sonarr.url}/api/v3/system/status`, {
      headers: { 'X-Api-Key': config.sonarr.apiKey }, timeout: 5000
    }).then(() => status.sonarr = true).catch(() => {}),
    axios.get(`${config.radarr.url}/api/v3/system/status`, {
      headers: { 'X-Api-Key': config.radarr.apiKey }, timeout: 5000
    }).then(() => status.radarr = true).catch(() => {}),
    axios.get(`${config.overseerr.url}/api/v1/status`, {
      headers: { 'X-Api-Key': config.overseerr.apiKey }, timeout: 5000
    }).then(() => status.overseerr = true).catch(() => {}),
    axios.get(`${config.bazarr.url}/api/system/status`, {
      headers: { 'X-API-KEY': config.bazarr.apiKey }, timeout: 5000
    }).then(() => status.bazarr = true).catch(() => {}),
    axios.get(`${config.qbittorrent.url}/api/v2/app/version`, {
      headers: { Cookie: qbitCookie, Referer: config.qbittorrent.url }, timeout: 5000
    }).then(() => status.qbittorrent = true).catch(() => {}),
    axios.get(`${config.plex.url}/identity`, {
      headers: { 'X-Plex-Token': config.plex.token }, timeout: 5000
    }).then(() => status.plex = true).catch(() => {})
  ]);
  return status;
}

async function fetchTorrents(config) {
  try {
    const r = await axios.get(`${config.qbittorrent.url}/api/v2/torrents/info`, {
      headers: { Cookie: qbitCookie, Referer: config.qbittorrent.url }, timeout: 5000
    });
    return r.data || [];
  } catch { return []; }
}

async function fetchQueues(config) {
  const [sonarr, radarr] = await Promise.all([
    axios.get(`${config.sonarr.url}/api/v3/queue`, {
      headers: { 'X-Api-Key': config.sonarr.apiKey }, timeout: 5000
    }).then(r => r.data?.records || []).catch(() => []),
    axios.get(`${config.radarr.url}/api/v3/queue`, {
      headers: { 'X-Api-Key': config.radarr.apiKey }, timeout: 5000
    }).then(r => r.data?.records || []).catch(() => [])
  ]);
  return { sonarr, radarr };
}

async function fetchCalendar(config) {
  const now = new Date().toISOString();
  const weekLater = new Date(Date.now() + 7 * 86400000).toISOString();
  const monthLater = new Date(Date.now() + 30 * 86400000).toISOString();
  const [tv, movies] = await Promise.all([
    axios.get(`${config.sonarr.url}/api/v3/calendar`, {
      headers: { 'X-Api-Key': config.sonarr.apiKey },
      params: { start: now, end: weekLater, includeSeries: true }, timeout: 5000
    }).then(r => r.data).catch(() => []),
    axios.get(`${config.radarr.url}/api/v3/calendar`, {
      headers: { 'X-Api-Key': config.radarr.apiKey },
      params: { start: now, end: monthLater }, timeout: 5000
    }).then(r => r.data).catch(() => [])
  ]);
  return { tv, movies };
}

async function fetchPlexSessions(config) {
  try {
    const r = await axios.get(`${config.plex.url}/status/sessions`, {
      headers: { 'X-Plex-Token': config.plex.token, Accept: 'application/json' }, timeout: 5000
    });
    return r.data?.MediaContainer?.Metadata || [];
  } catch { return []; }
}

async function fetchRequests(config) {
  try {
    const r = await axios.get(`${config.overseerr.url}/api/v1/request`, {
      headers: { 'X-Api-Key': config.overseerr.apiKey },
      params: { take: 20, skip: 0 }, timeout: 5000
    });
    return r.data?.results || [];
  } catch { return []; }
}
