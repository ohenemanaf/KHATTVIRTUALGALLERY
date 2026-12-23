# Deployment Guide — KhattVirtualGallery

KhattVirtualGallery ships as two cleanly separated services:

1. **`gallery`** (`apps/gallery`) — React 19 + Three.js 3D museum & Creation Studio (static bundle served by Nginx or any CDN).
2. **`typography-engine`** (`services/typography-engine`) — Python FastAPI + HarfBuzz + FontTools + Shapely + SQLite backend.

> **Note:** The gallery works completely offline/standalone (with client-side HarfBuzz WASM weaving fallback), so connecting the backend enables persistent exhibition saves and server-side Shapely geometry weaving.

---

## Option 1 — Local Docker Compose

Run the full production stack locally (Nginx proxies `/api/` to FastAPI on the same origin):

```bash
docker compose up --build -d
```

- Gallery: `http://localhost:8080`
- Backend health check: `http://localhost:8000/api/v1/health`
- Persistent SQLite data is stored in the named Docker volume `khatt_data` (`/data/khatt.db`).

Stop without losing saved artworks:

```bash
docker compose down
```

---

## Option 2 — One-Click Render Blueprint (`render.yaml`)

1. Push the repository to GitHub (`origin/master`).
2. In Render, choose **New → Blueprint** and select this repository.
3. Render reads [render.yaml](render.yaml) and provisions:
   - `khatt-typography-engine` (Docker web service with a persistent 1 GB disk mounted at `/data`).
   - `khatt-gallery` (Static site built with `npm ci && npm run build`, SPA rewrite, immutable asset caching, and `no-cache` on `index.html`).
4. Set the two environment variables after initial URLs are assigned:
   - On `khatt-typography-engine`:
     ```text
     KHATT_ALLOWED_ORIGINS=https://<your-gallery-domain>
     ```
   - On `khatt-gallery`:
     ```text
     VITE_API_BASE_URL=https://<your-engine-domain>
     ```
5. Trigger a manual redeploy on `khatt-gallery` so `VITE_API_BASE_URL` is baked into the Vite bundle.

---

## Option 3 — VPS + HTTPS Reverse Proxy (Caddy / Nginx)

1. Clone the repository and run `docker compose up --build -d`.
2. Update `KHATT_ALLOWED_ORIGINS` in `docker-compose.yml` (or `.env`) to your HTTPS origin, e.g.:
   ```env
   KHATT_ALLOWED_ORIGINS=https://gallery.yourdomain.com
   KHATT_RATE_LIMIT_PER_MIN=60
   ```
3. Point Caddy (auto-HTTPS) at port `8080`:
   ```caddy
   gallery.yourdomain.com {
       reverse_proxy 127.0.0.1:8080
   }
   ```
4. **Back up SQLite regularly** (cron example):
   ```bash
   docker exec $(docker compose ps -q typography-engine) \
     python -c "import sqlite3; src=sqlite3.connect('/data/khatt.db'); dst=sqlite3.connect('/data/khatt-backup.db'); src.backup(dst)"
   ```

---

## Environment Reference

| Variable | Service | Default | Description |
| --- | --- | --- | --- |
| `KHATT_DB_URL` | `typography-engine` | `sqlite:////data/khatt.db` | SQLAlchemy database URL |
| `KHATT_ALLOWED_ORIGINS` | `typography-engine` | `http://localhost:8080,http://127.0.0.1:8080` | Comma-separated CORS allow-list |
| `KHATT_RATE_LIMIT_PER_MIN` | `typography-engine` | `60` | Per-client write/weave requests per minute |
| `VITE_API_BASE_URL` | `gallery` (build-time) | `""` (same origin) | Public origin of `typography-engine` |
