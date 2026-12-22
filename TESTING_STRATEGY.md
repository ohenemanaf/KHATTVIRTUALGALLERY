# Testing Strategy

## 1. Philosophy

Every module must have automated, deterministic tests. No feature is considered complete without passing tests at the appropriate layer.

## 2. Frontend & 3D Gallery (`apps/gallery`)

- **Unit & Component Tests (Vitest + React Testing Library)**:
  - Validate `Artwork v1` contract parsing and schema guards.
  - Test HUD, placard modals, and keyboard navigation state transitions.
- **3D Scene & E2E Tests (Playwright)**:
  - Verify WebGL canvas mounts without console errors.
  - Verify waypoint navigation, keyboard `Tab` cycling through artworks, and placard open/close flows.
  - Run automated `axe-core` accessibility checks on all DOM overlays.

## 3. Typography Engine & Backend (`services/typography-engine`)

- **Unit Tests (`pytest`)**:
  - HarfBuzz shaping tests (verifying RTL direction, ligatures, and glyph counts).
  - Shapely intersection and weaving-gap geometry tests.
- **API Contract Tests (`pytest` + `httpx.AsyncClient`)**:
  - Validate all `/api/v1/*` responses against `contracts/artwork/v1/artwork.schema.json`.
  - Test error handling (400/404/422) for invalid inputs.
