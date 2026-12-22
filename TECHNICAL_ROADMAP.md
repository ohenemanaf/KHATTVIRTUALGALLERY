# Technical Roadmap

Development is structured into five sequential phases. **Phase 1 (3D Virtual Gallery)** is our immediate priority.

## Phase 1: 3D Virtual Gallery (Immediate Priority)
- Scaffold `apps/gallery` with Vite, React, TypeScript, Three.js, and React Three Fiber.
- Implement the `Artwork v1` TypeScript types and fixture loader.
- Build the Islamic-inspired 3D museum architecture (central atrium, vaulted exhibition bays, mashrabiya light-filtering screens, procedural geometric floor/wall materials).
- Implement dual-mode navigation: First-Person/Orbit hybrid + click-to-teleport waypoints + keyboard accessibility.
- Build exhibition frames, museum lighting (spotlights + baked/hemisphere ambient), and interactive HTML/ARIA artwork placards.
- Add automated unit tests (Vitest) and E2E/accessibility checks (Playwright).

## Phase 2: Backend Foundation & Persistence
- Scaffold `services/typography-engine` with FastAPI, Pydantic v2, SQLAlchemy 2.0, and Alembic.
- Implement `DATABASE_DESIGN.md` schema (SQLite for local dev, PostgreSQL-ready).
- Expose `GET /api/v1/exhibitions` and `GET /api/v1/artworks/{id}` serving `Artwork v1` payloads.
- Connect `apps/gallery` to the live API with graceful fallback/loading states.

## Phase 3: Computational Typography Engine
- Integrate `uharfbuzz` and `fontTools` for Arabic (RTL) and English (LTR) shaping and glyph outline extraction.
- Implement `Shapely`-based intersection detection and over/under weaving solver.
- Expose `POST /api/v1/weave` to generate valid `Artwork v1` compositions from text + style parameters.

## Phase 4: Creation Studio & Export
- Build the interactive Creation Studio UI in `apps/gallery` (live parameter controls, 2D/3D preview toggle).
- Implement SVG, high-DPI PNG, and PDF export endpoints.
- Add optional user authentication for saving and curating personal artworks.

## Phase 5: Polish, Performance & Production Hardening
- Asset compression (Draco/KTX2 if needed), instanced geometry optimization, and LOD tuning.
- Full cross-browser testing, security audit, and deployment configuration.
