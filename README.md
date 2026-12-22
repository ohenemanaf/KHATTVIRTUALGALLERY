# KhattVirtualGallery

An immersive 3D Islamic-inspired virtual art museum and computational Arabic–English interwoven typography studio.

## Overview

KhattVirtualGallery unites two distinct domains:
1. **3D Virtual Gallery (`apps/gallery`)**: An interactive, accessible, high-performance WebGL/Three.js museum space inspired by Islamic architectural geometry, muqarnas-like light wells, and contemplative exhibition halls.
2. **Computational Typography Engine (`services/typography-engine`)**: A Python/FastAPI service that shapes Arabic and Latin scripts via HarfBuzz, extracts vector outlines, computes geometric intersections, and generates interwoven calligraphic compositions.

Both systems communicate exclusively through a versioned, stable **Artwork Data Contract** (`contracts/artwork/v1`), allowing independent development, testing, and deployment.

## Repository Structure

```text
khattvirtualgallery/
├── apps/
│   └── gallery/                  # React + TypeScript + Three.js 3D Museum & Studio UI
├── services/
│   └── typography-engine/        # Python + FastAPI + HarfBuzz + Shapely Engine
├── contracts/
│   └── artwork/
│       └── v1/                   # JSON Schema & TypeScript/Pydantic contract definitions
├── docs/                         # Supplemental diagrams and architectural notes
├── scripts/                      # Dev, build, and contract-sync utilities
├── README.md
├── PROJECT_VISION.md
├── SYSTEM_ARCHITECTURE.md
├── TECHNICAL_ROADMAP.md
├── DATABASE_DESIGN.md
├── GALLERY_SPECIFICATION.md
├── TYPOGRAPHY_ENGINE_SPECIFICATION.md
├── API_CONTRACTS.md
├── TESTING_STRATEGY.md
└── CONTRIBUTING.md
```

## Documentation Index

- [PROJECT_VISION.md](./PROJECT_VISION.md) — Product vision, artistic direction, and core principles.
- [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) — System boundaries, technology choices, and data flow.
- [TECHNICAL_ROADMAP.md](./TECHNICAL_ROADMAP.md) — Phased delivery plan starting with the 3D Virtual Gallery.
- [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) — Relational schema, artwork storage, and indexing strategy.
- [GALLERY_SPECIFICATION.md](./GALLERY_SPECIFICATION.md) — 3D spatial layout, lighting, navigation, and accessibility.
- [TYPOGRAPHY_ENGINE_SPECIFICATION.md](./TYPOGRAPHY_ENGINE_SPECIFICATION.md) — Shaping, vectorization, intersection, and weaving algorithms.
- [API_CONTRACTS.md](./API_CONTRACTS.md) — REST endpoints and the `Artwork v1` data contract.
- [TESTING_STRATEGY.md](./TESTING_STRATEGY.md) — Unit, integration, visual/3D, and accessibility testing.
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Development workflow, coding standards, and Git conventions.

## Current Status

**Phase 0 — Project Initialisation & Architecture**: Repository initialized, architecture and specifications defined. Implementation begins with **Phase 1: 3D Virtual Gallery** upon approval.
