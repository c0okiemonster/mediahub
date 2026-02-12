# Media Hub

A unified dashboard to manage your home media server stack: Sonarr, Radarr, Overseerr, qBittorrent, Bazarr, and Plex.

## Features

- **Dashboard** - Overview of downloads, queues, upcoming content, and active Plex streams
- **Torrents** - Manage qBittorrent downloads with bulk actions (pause/resume/delete)
- **TV Series** - Browse and search your Sonarr library
- **Movies** - Browse and search your Radarr library
- **Requests** - Approve/decline Overseerr media requests
- **Search & Discover** - Find and add new movies/TV shows with advanced filters
- **Subtitles** - Manage subtitles via Bazarr (series, movies, history)
- **Activity** - Real-time event log across all services
- **Authentication** - JWT-based login with user management
- **Real-time Updates** - WebSocket-powered live data (no polling)
- **Notifications** - Bell icon with persistent notification history
- **Mobile Responsive** - Bottom nav, slide-out sidebar, card layouts on mobile
- **Service Health** - Live status indicators for all 6 services

## Screenshots

### Desktop

| | |
|---|---|
| ![Dashboard](screenshots/dashbord_web.png) | ![Torrents](screenshots/torrents_web.png) |
| ![TV Series](screenshots/tv_web.png) | ![Movies](screenshots/movie_web.png) |
| ![Search](screenshots/search.png) | ![Requests](screenshots/requests.png) |
| ![Subtitles](screenshots/subtitles.png) | |

### Mobile

| | | |
|---|---|---|
| ![Dashboard](screenshots/dashboard_mobile.png) | ![Torrents](screenshots/torrents_mobile.png) | ![TV Series](screenshots/tv_mobile.png) |
| ![Movies](screenshots/movie_mobile.png) | | |

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your API keys and service URLs
```

### 3. Run

```bash
# Development (frontend + backend)
npm run dev

# Production
npm run build
npm run server
```

### 4. Login

Default credentials: **admin / admin**

> Change the default password after first login.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `SONARR_URL` | Sonarr server URL | `http://localhost:8989` |
| `RADARR_URL` | Radarr server URL | `http://localhost:7878` |
| `OVERSEERR_URL` | Overseerr server URL | `http://localhost:5055` |
| `QBITTORRENT_URL` | qBittorrent server URL | `http://localhost:8080` |
| `BAZARR_URL` | Bazarr server URL | `http://localhost:6767` |
| `PLEX_URL` | Plex server URL | `http://localhost:32400` |
| `SONARR_API_KEY` | Sonarr API key | - |
| `RADARR_API_KEY` | Radarr API key | - |
| `OVERSEERR_API_KEY` | Overseerr API key | - |
| `BAZARR_API_KEY` | Bazarr API key | - |
| `PLEX_TOKEN` | Plex authentication token | - |
| `QBITTORRENT_USERNAME` | qBittorrent username | `admin` |
| `QBITTORRENT_PASSWORD` | qBittorrent password | `adminadmin` |
| `JWT_SECRET` | Secret for JWT token signing | `mediahub-default-secret-change-me` |
| `AUTH_DATA_DIR` | Directory for user data storage | `./data` |
| `PORT` | Server port | `3001` |

### Getting API Keys

| Service | Where to find |
|---------|---------------|
| Sonarr | Settings > General > API Key |
| Radarr | Settings > General > API Key |
| Overseerr | Settings > General > API Key |
| Bazarr | Settings > General > API Key |
| Plex | [Finding your Plex token](https://support.plex.tv/articles/204059436-finding-an-authentication-token-x-plex-token/) |

## Tech Stack

- **Frontend**: React 18, Tailwind CSS, Zustand, React Router, Lucide Icons
- **Backend**: Express.js, WebSocket (ws), JWT (jsonwebtoken), bcryptjs
- **Build**: Vite 5

## Development

```bash
# Start both frontend (port 5173) and backend (port 3001)
npm run dev

# Frontend only
npm run client

# Backend only
npm run server

# Production build
npm run build
```

## Docker

```yaml
mediahub:
  image: node:20-alpine
  container_name: mediahub
  working_dir: /app
  command: sh -c "npm install && npm run build && node server/index.js"
  restart: unless-stopped
  volumes:
    - ./mediahub:/app
    - ./mediahub/data:/app/data
  env_file:
    - ./mediahub/.env
  ports:
    - 3000:3001
```

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on forking, branching, and submitting pull requests.

## License

[MIT](LICENSE)
