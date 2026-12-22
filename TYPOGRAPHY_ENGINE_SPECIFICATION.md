# Computational Typography Engine Specification

## 1. Purpose

The Typography Engine (`services/typography-engine`) transforms a pair of strings—one **Arabic** (RTL) and one **English** (LTR)—into a single interwoven vector composition conforming to the `Artwork v1` contract.

## 2. Processing Pipeline

1. **Text Shaping (`uharfbuzz`)**
   - Shape the Arabic string with `direction="rtl"`, `script="Arab"`, `language="ar"` to resolve contextual forms (initial, medial, final, isolated), ligatures (e.g., *Lam-Alif*), and diacritic positioning.
   - Shape the English string with `direction="ltr"`, `script="Latn"`, `language="en"`.
2. **Glyph Outline Extraction (`fontTools`)**
   - Extract quadratic/cubic Bézier paths for each shaped glyph at its shaped `(x_offset, y_offset)` and `x_advance`.
   - Normalize both scripts into a shared coordinate space (e.g., `1000 x 1000` viewBox) according to the chosen layout mode (e.g., *horizontal braid*, *concentric*, *stacked*).
3. **Geometric Intersection Detection (`Shapely`)**
   - Convert flattened/sampled Bézier curves into `Shapely` `Polygon` / `MultiPolygon` geometries.
   - Compute `arabic_geom.intersection(english_geom)` to locate all crossing regions.
4. **Over/Under Weaving Solver**
   - Assign alternating `over` / `under` states at each crossing region (or user-defined rhythm).
   - For regions where Script A passes *under* Script B, subtract a dilated halo (`buffer(gap_width)`) of Script B from Script A's mask/path, creating clean calligraphic interlacing.
5. **Canonical SVG & Contract Assembly**
   - Emit clean, layered SVG (`<g id="arabic-layer">`, `<g id="english-layer">`, `<g id="weave-masks">`) and package into `Artwork v1`.

## 3. Export Pipeline

- **SVG**: Direct canonical output.
- **PNG**: Rasterized via `CairoSVG` at configurable DPI (72, 150, 300).
- **PDF**: Vector PDF via `CairoSVG` for print-ready output.
