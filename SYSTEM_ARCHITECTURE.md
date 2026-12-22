# System Architecture

## 1. High-Level Architecture

KhattVirtualGallery uses a **modular, contract-driven architecture** with two primary runtime components:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                        Browser (Client)                                 │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  apps/gallery (React 19 + TypeScript + Three.js / R3F)            │  │
│  │  - 3D Museum Renderer & Spatial Navigation                        │  │
│  │  - Exhibition & Placard Overlay UI (Accessible HTML/ARIA)         │  │
│  │  - Creation Studio UI (Phase 3+)                                  │  │
│  └───────────────────────────────┬───────────────────────────────────┘  │
└──────────────────────────────────┼──────────────────────────────────────┘
                                   │ HTTPS / JSON (Artwork v1 Contract)
                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        Backend Services                                 │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  services/typography-engine (Python 3.12 + FastAPI)               │  │
│  │  - REST API (/api/v1/artworks, /api/v1/exhibitions, /api/v1/weave)│  │
│  │  - HarfBuzz Shaping (uharfbuzz) + FontTools Path Extraction       │  │
│  │  - Shapely Geometric Intersection & Weaving Solver                │  │
│  │  - SVG / PNG / PDF Export Pipeline (CairoSVG / WeasyPrint)        │  │
│  └───────────────────────────────┬───────────────────────────────────┘  │
│                                  │                                      │
│  ┌───────────────────────────────▼───────────────────────────────────┐  │
│  │  Persistence Layer                                                │  │
│  │  - SQLite (Dev) / PostgreSQL (Prod) via SQLAlchemy 2.0            │  │
│  │  - Object/File Storage for rendered SVG/PNG assets                │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2. Technology Evaluation & Decisions

| Domain | Selected Technology | Justification |
| :--- | :--- | :--- |
| **3D Rendering** | **Three.js** + **React Three Fiber (R3F)** + **Drei** | Mature WebGL ecosystem, declarative scene graph in React, instancing/LOD support, strong TypeScript types, and zero proprietary lock-in. |
| **Frontend Framework** | **React 19 + TypeScript + Vite** | Fast HMR, strict type safety for contracts, component-based HUD/Studio UI, and clean separation between WebGL canvas and accessible DOM overlays. |
| **Backend API** | **Python 3.12 + FastAPI** | Native ecosystem for computational geometry and typography (`uharfbuzz`, `fonttools`, `shapely`), async I/O, automatic OpenAPI schema generation, and Pydantic v2 validation. |
| **Arabic Shaping** | **HarfBuzz (`uharfbuzz`)** | Industry-standard OpenType shaping engine; handles Arabic contextual forms, ligatures, kerning, and bidirectional glyph positioning accurately. |
| **Vector Path Processing** | **FontTools (`fontTools.pens`) + `svgpathtools`** | Extracts exact quadratic/cubic Bézier outlines from TTF/OTF fonts and normalizes them into SVG path data. |
| **Geometric Intersection** | **Shapely (GEOS)** | Robust computational geometry for polygonization, curve-to-curve intersection detection, and boolean/buffer operations for over/under weaving. |
| **Database** | **PostgreSQL (Prod) / SQLite (Dev)** via **SQLAlchemy 2.0** | Relational integrity for exhibitions, artworks, and users, plus native JSONB support for storing `Artwork v1` payloads. |
| **Authentication** | **Optional / Phase 4 (JWT + OAuth2)** | Gallery browsing is public; user accounts are only introduced when saving personal studio artworks is enabled. |
| **Export** | **CairoSVG + Pillow** | Deterministic, high-DPI PNG and PDF generation directly from canonical SVG output. |

## 3. Module Boundaries & Decoupling

- **Contract-First Integration**: `contracts/artwork/v1/artwork.schema.json` defines the canonical structure of an artwork (metadata, bounding box, canonical SVG string, layer definitions, and exhibition placard text).
- **Zero Engine Coupling in Gallery**: `apps/gallery` fetches or loads `Artwork v1` JSON objects. During Phase 1 (before the typography engine is built), the gallery renders curated static `Artwork v1` fixtures stored locally, proving the contract end-to-end.
