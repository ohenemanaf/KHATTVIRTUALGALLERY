# 3D Virtual Gallery Specification

## 1. Architectural & Aesthetic Direction

The gallery is an **Islamic-inspired contemporary virtual museum**:
- **Spatial Layout**: An octagonal central atrium (*Sahm* / courtyard) with a high clerestory oculus, branching into four cardinal exhibition bays (North, East, South, West).
- **Materiality (Minimalist White Interior)**: All architecture is white only: matte white walls and ceilings, soft white marble floors with faint grey veining, and a thin light-grey shadow-line skirting. Each artwork sits in a shallow white pointed-arch niche, the only Islamic architectural reference. There are no columns, medallions or coloured accents. Colour comes only from the artworks.
- **Lighting**:
  - Soft hemisphere ambient light + directional sunlight through the atrium oculus.
  - Dedicated museum spotlights aimed at each artwork frame (`spotAngle`, soft penumbra).

## 2. Artwork Presentation

- **Artwork Ingestion**: The gallery receives `Artwork v1` objects. It renders the canonical `svg` onto a high-resolution offscreen canvas/texture (`CanvasTexture` with mipmaps and anisotropic filtering) mounted inside a physical 3D museum frame with a subtle depth/bevel.
- **Placards**: Each frame includes an interactive 3D/HTML placard trigger displaying the bilingual title, artist/engine parameters, and curatorial note.

## 3. Navigation & Controls

To ensure both immersion and accessibility:
1. **Waypoint Navigation (Default / Accessible)**: Clicking any artwork frame, floor marker, or HUD waypoint smoothly interpolates (`lerp`) the camera to the ideal viewing distance and angle.
2. **Free-Look / Orbit Hybrid**: Users can drag to look around and use `WASD` / Arrow keys to move through the hall, with collision bounds keeping the camera inside walkable areas.
3. **Keyboard & Screen Reader Support**:
   - `Tab` / `Shift+Tab` cycles through exhibition artworks in tour order.
   - `Enter` focuses the selected artwork and opens its accessible HTML placard modal.
   - `Esc` closes overlays and returns focus to the canvas.

## 4. Performance Targets

- **Frame Rate**: 60 FPS on mid-range integrated GPUs at 1080p.
- **Draw Calls**: < 120 draw calls per frame via instanced architectural elements (columns, floor tiles, mashrabiya panels).
- **Responsive**: Adapts cleanly to desktop and tablet viewports.
