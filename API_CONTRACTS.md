# API Contracts

## 1. Artwork Data Contract (`Artwork v1`)

This is the **sole data boundary** between the Typography Engine and the 3D Virtual Gallery.

```json
{
  "contractVersion": "1.0",
  "id": "art_01J...",
  "slug": "light-upon-light",
  "title": {
    "en": "Light Upon Light",
    "ar": "نور على نور"
  },
  "sourceText": {
    "ar": "نور على نور",
    "en": "Light Upon Light"
  },
  "dimensions": {
    "width": 1000,
    "height": 1000,
    "aspectRatio": 1.0
  },
  "svg": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 1000'>...</svg>",
  "pngPreviewUrl": "https://cdn.khattvirtualgallery.example/previews/art_01J.png",
  "styleId": "geometric-interweaving",
  "palette": {
    "background": "#121316",
    "arabicFill": "#D4AF37",
    "englishFill": "#F4F1EA"
  },
  "curatorialNote": "An interwoven study exploring geometric continuity between Naskh and humanist sans-serif forms.",
  "createdAt": "2026-12-22T00:00:00Z"
}
```

## 2. REST API Endpoints (`/api/v1`)

### Exhibitions
- `GET /api/v1/exhibitions` — List active exhibitions.
- `GET /api/v1/exhibitions/{slug}` — Retrieve exhibition details and ordered `exhibition_placements` with embedded `Artwork v1` summaries.

### Artworks
- `GET /api/v1/artworks/{id}` — Retrieve a single `Artwork v1` payload.
- `POST /api/v1/artworks` — Persist a new artwork (Phase 2+).

### Typography Engine
- `POST /api/v1/weave` — Generate an `Artwork v1` composition from `{ arabicText, englishText, style, weaveGap }` (Phase 3+).
- `POST /api/v1/artworks/{id}/export` — Export as `svg`, `png`, or `pdf` (Phase 4+).
