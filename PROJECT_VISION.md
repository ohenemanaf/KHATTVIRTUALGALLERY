# Project Vision — KhattVirtualGallery

## 1. Purpose

KhattVirtualGallery is a digital museum and computational typography studio dedicated to **Arabic–English interwoven calligraphy** (*Khatt* — خط, meaning line, script, or calligraphy). The platform bridges traditional Islamic geometric and calligraphic heritage with modern computational geometry and real-time 3D web graphics.

## 2. Core Product Pillars

1. **Immersive 3D Islamic-Inspired Virtual Art Museum**
   - A contemplative, architecturally coherent 3D space featuring mashrabiya-inspired light filtering, geometric tilework, vaulted bays, and curated exhibition alcoves.
   - Smooth, accessible navigation (pointer-lock/orbit hybrid, keyboard navigation, click-to-teleport waypoints, and screen-reader-friendly exhibition metadata).

2. **Exhibition System for Interwoven Artwork**
   - Displays high-resolution vector/extruded/textured Arabic–English artworks on gallery walls and plinths with museum-grade lighting, placards, and curatorial context.
   - Supports curated permanent exhibitions as well as user-created works.

3. **Computational Arabic–English Typography Engine**
   - Accurately shapes Arabic (right-to-left, contextual forms, ligatures, diacritics) and English/Latin (left-to-right) text.
   - Converts glyphs into mathematical vector paths, detects geometric intersections, and applies over/under weaving rules to produce unified compositions.

4. **User-Facing Creation Studio**
   - An interactive studio where users pair Arabic and English phrases, select calligraphic/typographic styles, adjust geometric weaving parameters, and preview results in real time.

5. **Artwork Editing, Saving & Export**
   - Persistent saving of artwork compositions, parameter histories, and exhibition placements.
   - High-resolution export to SVG (vector) and PNG/PDF (raster/print-ready).

## 3. Design & Engineering Principles

- **Strict Decoupling**: The 3D Gallery consumes a stable `Artwork v1` data contract. It never depends on HarfBuzz, Shapely, or Python internals.
- **No Fake Functionality**: Every interactive control, exhibition placard, and export action must be backed by real data and deterministic behavior.
- **Performance & Accessibility First**: Target 60 FPS on mid-range hardware, responsive layouts across desktop/tablet, and full keyboard/ARIA support for museum navigation and UI overlays.
