# KhattVirtualGallery

A contemporary, pure-white **3D Grand Mosque virtual art museum** unified with the **Khatt Studio** computational Arabic–English interwoven typography engine and wallpaper studio.

## Highlights

- **Monumental Pure-White Grand Mosque (`apps/gallery`)**
  - Continuous 52 m × 70 m architectural complex: sunlit Outer Courtyard (*Sahn*) with reflecting pool and *Riwaq* arches → 3 open walk-through pointed portals → hypostyle pillar sanctuary with Mihrab, stepped Minbar, prayer-row carpet, central dome, Ottoman globe chandelier, and circular calligraphic medallions.
  - **4 Time-of-Day lighting presets** (`Dawn`, `Midday`, `Golden`, `Night`) with cached static shadows and procedural `<Environment>` IBL (zero CDN fetches).
  - **Matterport-style footprint walkthrough**: Hover-tracking teal/white footprint disc, 8 curated hotspots, smooth ease-out camera glide, Guided Walk tour, and an **interactive top-down Mosque Floorplan** (`Map`).
  - **Apple-inspired minimalist frosted-white UI**: Floating side-sheet `ArtworkInspector` with **Prev/Next gallery tour** (`←`/`→` keyboard shortcuts), verified Arabic identity badges, live thumbnail-backed `HallDirectoryModal`, and opt-in procedural Web Audio ambient soundscape.
  - **Deterministic wing-aware 3D wall placement**: Visitor creations hang cleanly in their exact chosen mosque wing (`Outer Courtyard`, `West Colonnade`, `East Colonnade`, or `Qibla Alcove`).

- **Unified Khatt Studio & Dual Typography Engine**
  - **Python Backend (`services/typography-engine`)**: FastAPI + HarfBuzz (`uharfbuzz`) + FontTools (`DecomposingRecordingPen`) + Shapely boolean knockout weaving + SQLite persistence (`Artwork v1` contract).
  - **Offline Browser Engine (`apps/gallery/src/engine/wasmWeaveEngine.ts`)**: Client-side **HarfBuzz WASM** outline shaping and weaving so the Creation Studio works even when the Python API is offline.
  - **Full Khatt Studio Library (`apps/gallery/src/data/khattStudioData.ts`)**: 140+ verified Arabic names with auto-lookup & phonetic validation, **99 Names of Allah**, 14 **Quranic verses**, 12 **Arabic phrases**, **12 signature wallpaper palettes**, **Kashida elongation** (automatically locked for sacred text), and SIL OFL fonts (`Amiri Bold`, `Montserrat`, `Bebas Neue`, `Playfair Display`).
  - **Finishes, Borders & Device-Sized Exports**: Metallic Arabic ink finishes (`Flat`, `Gold Leaf`, `Rose Gold`, `Silver Foil`), vector Islamic watermarks (`Arabesque`, `Lattice`, `Starfield`), `Mihrab Arch` / `Minimal Hairline` / geometric frames, **Phone Lockscreen preview** with Hijri date, and true wallpaper exports (**Phone `1290×2796`**, **iPad `2048×2732`**, **Desktop 4K `3840×2160`**, **Square `2048×2048`**) in **PNG, JPG, WebP, and SVG**.

## Project Structure

```text
khattvirtualgallery/
├── apps/gallery/                 # React 19 + TypeScript + Vite + R3F 3D Museum & Studio
│   ├── public/fonts/             # SIL OFL TTF fonts & licenses for browser HarfBuzz WASM
│   ├── public/vendor/harfbuzzjs/ # Bundled HarfBuzz WASM runtime
│   └── src/
│       ├── components/           # HUD, FloorplanPopover, ArtworkInspector, Directory, Studio
│       ├── contracts/            # Canonical ArtworkV1 TypeScript contract
│       ├── data/                 # Halls, curated artworks, woven SVGs, Khatt Studio library
│       ├── engine/               # Client-side HarfBuzz WASM weaving engine
│       ├── repositories/         # Decoupled API + local repository
│       ├── three/                # Grand Mosque architecture, slots, lighting, walkthrough
│       └── utils/                # Device-sized wallpaper exporter
├── services/typography-engine/   # Python 3.13 + FastAPI + HarfBuzz + FontTools + Shapely
│   ├── app/engine/               # Shaper (Kashida), Vectorizer (detached dots), Weaver, Exporter
│   ├── assets/fonts/             # Static display TTFs & OFL licenses
│   ├── scripts/                  # Font instantiation & curated SVG generator
│   └── tests/                    # pytest unit & API integration tests
└── contracts/artwork/v1/         # Shared JSON Schema contract
```

## Quick Start

### 1. Frontend (3D Mosque + Studio + Offline HarfBuzz WASM)

```powershell
cd apps/gallery
npm install
npm run dev      # http://localhost:5173
npm test         # Vitest unit tests
npm run build    # Type-check + production bundle
```

### 2. Backend Typography Engine (Optional for API Weaving & SQLite Persistence)

```powershell
cd services/typography-engine
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
.\.venv\Scripts\python.exe -m pytest -v
```

API docs are available at `http://127.0.0.1:8000/docs`.

## Production Deployment

### Option 1: Docker Compose (Gallery + Nginx + FastAPI + Persistent Volume)

```bash
docker compose up --build -d
```

- Gallery & reverse-proxied API: `http://localhost:8080`
- Direct Typography Engine health check: `http://localhost:8000/api/v1/health`

### Option 2: Vercel (Frontend) + Render/Railway/Fly.io (Backend)

- **Frontend**: Deploy `apps/gallery` on Vercel (uses [vercel.json](apps/gallery/vercel.json) with SPA rewrites and immutable asset caching). Set `VITE_API_BASE_URL` to your backend URL, or leave it pointed at offline **HarfBuzz WASM** mode.
- **Backend**: Deploy `services/typography-engine` using [Dockerfile](services/typography-engine/Dockerfile) and configure `DATABASE_URL`, `KHATT_ALLOWED_ORIGINS`, and `KHATT_RATE_LIMIT_PER_MIN` (see [.env.example](.env.example)).

## Documentation

- [PROJECT_VISION.md](PROJECT_VISION.md)
- [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md)
- [TECHNICAL_ROADMAP.md](TECHNICAL_ROADMAP.md)
- [GALLERY_SPECIFICATION.md](GALLERY_SPECIFICATION.md)
- [TYPOGRAPHY_ENGINE_SPECIFICATION.md](TYPOGRAPHY_ENGINE_SPECIFICATION.md)
- [API_CONTRACTS.md](API_CONTRACTS.md)
- [DATABASE_DESIGN.md](DATABASE_DESIGN.md)
- [TESTING_STRATEGY.md](TESTING_STRATEGY.md)
- [CONTRIBUTING.md](CONTRIBUTING.md)
