"""Vector glyph outline extraction (fontTools) to valid Shapely geometries."""

from functools import lru_cache
from pathlib import Path

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from shapely import affinity, make_valid
from shapely.geometry import MultiPolygon, Polygon
from shapely.geometry.base import BaseGeometry
from shapely.ops import unary_union

from .shaper import ShapedRun

Point = tuple[float, float]


@lru_cache(maxsize=8)
def _load_ttfont(font_path_str: str) -> TTFont:
    return TTFont(font_path_str)


def _flatten_quadratic(p0: Point, p1: Point, p2: Point, steps: int = 12) -> list[Point]:
    pts: list[Point] = []
    for i in range(1, steps + 1):
        t = i / steps
        mt = 1.0 - t
        x = mt * mt * p0[0] + 2.0 * mt * t * p1[0] + t * t * p2[0]
        y = mt * mt * p0[1] + 2.0 * mt * t * p1[1] + t * t * p2[1]
        pts.append((x, y))
    return pts


def _flatten_cubic(p0: Point, p1: Point, p2: Point, p3: Point, steps: int = 14) -> list[Point]:
    pts: list[Point] = []
    for i in range(1, steps + 1):
        t = i / steps
        mt = 1.0 - t
        x = (
            mt * mt * mt * p0[0]
            + 3.0 * mt * mt * t * p1[0]
            + 3.0 * mt * t * t * p2[0]
            + t * t * t * p3[0]
        )
        y = (
            mt * mt * mt * p0[1]
            + 3.0 * mt * mt * t * p1[1]
            + 3.0 * mt * t * t * p2[1]
            + t * t * t * p3[1]
        )
        pts.append((x, y))
    return pts


def _contours_to_multipolygon(rings: list[list[Point]]) -> BaseGeometry:
    """Convert raw contour rings to a valid MultiPolygon preserving counter holes.

    Uses geometric containment parity rather than winding order so counters in
    glyphs like A, O, R, و, م, and ق are never filled solid regardless of font
    contour direction.
    """
    candidates: list[Polygon] = []
    for ring in rings:
        if len(ring) < 3:
            continue
        poly = Polygon(ring)
        if not poly.is_valid:
            poly = make_valid(poly)
        if poly.is_empty:
            continue
        if isinstance(poly, Polygon):
            if poly.area > 1e-2:
                candidates.append(poly)
        elif hasattr(poly, "geoms"):
            for sub in poly.geoms:
                if isinstance(sub, Polygon) and sub.area > 1e-2:
                    candidates.append(sub)

    if not candidates:
        return MultiPolygon()

    # Sort largest area first so outer shells precede nested counter holes
    candidates.sort(key=lambda p: p.area, reverse=True)
    n = len(candidates)
    depths = [0] * n
    parents: list[int | None] = [None] * n

    for i in range(n):
        rep = candidates[i].representative_point()
        for j in range(i):
            if candidates[j].area > candidates[i].area and candidates[j].contains(rep):
                depths[i] += 1
                parents[i] = j

    shells: list[Polygon] = []
    for i in range(n):
        if depths[i] % 2 == 0:
            hole_coords: list[list[Point]] = []
            for k in range(i + 1, n):
                if depths[k] == depths[i] + 1 and parents[k] == i:
                    hole_coords.append(list(candidates[k].exterior.coords))
            p = Polygon(candidates[i].exterior.coords, hole_coords)
            if not p.is_valid:
                p = make_valid(p)
            if not p.is_empty:
                shells.append(p)

    if not shells:
        return MultiPolygon()
    result = unary_union(shells)
    return make_valid(result) if not result.is_valid else result


def _extract_glyph_rings(font: TTFont, glyph_name: str, curve_steps: int = 12) -> list[list[Point]]:
    glyph_set = font.getGlyphSet()
    if glyph_name not in glyph_set:
        return []

    pen = DecomposingRecordingPen(glyph_set)
    glyph_set[glyph_name].draw(pen)

    rings: list[list[Point]] = []
    current: list[Point] = []
    cur_pt: Point = (0.0, 0.0)

    for op, args in pen.value:
        if op == "moveTo":
            if len(current) >= 3:
                rings.append(current)
            cur_pt = (float(args[0][0]), float(args[0][1]))
            current = [cur_pt]
        elif op == "lineTo":
            pt = (float(args[0][0]), float(args[0][1]))
            current.append(pt)
            cur_pt = pt
        elif op == "qCurveTo":
            pts = [(float(p[0]), float(p[1])) for p in args]
            # TrueType qCurveTo supports implied on-curve midpoints between consecutive off-curve points
            if pts[-1] is None:
                continue
            for idx in range(len(pts) - 1):
                off = pts[idx]
                if idx < len(pts) - 2:
                    nxt = pts[idx + 1]
                    end = ((off[0] + nxt[0]) * 0.5, (off[1] + nxt[1]) * 0.5)
                else:
                    end = pts[-1]
                current.extend(_flatten_quadratic(cur_pt, off, end, curve_steps))
                cur_pt = end
        elif op == "curveTo":
            p1 = (float(args[0][0]), float(args[0][1]))
            p2 = (float(args[1][0]), float(args[1][1]))
            p3 = (float(args[2][0]), float(args[2][1]))
            current.extend(_flatten_cubic(cur_pt, p1, p2, p3, curve_steps + 2))
            cur_pt = p3
        elif op in ("closePath", "endPath"):
            if len(current) >= 3:
                rings.append(current)
            current = []

    if len(current) >= 3:
        rings.append(current)
    return rings


def _is_gdef_mark_glyph(font: TTFont, glyph_name: str) -> bool:
    """Return True if the glyph is classified as a Mark (class 3) in OpenType GDEF."""
    if "GDEF" not in font:
        return False
    gdef = font["GDEF"].table
    if gdef.GlyphClassDef is None:
        return False
    return gdef.GlyphClassDef.classDefs.get(glyph_name) == 3


def _split_body_and_marks(
    rings: list[list[Point]],
    is_mark_glyph: bool,
    upem: int,
) -> tuple[BaseGeometry, BaseGeometry]:
    """Separate a glyph's contours into main body strokes and detached dots/marks.

    Uses containment parity to preserve counter holes, then classifies small
    detached outer shells (dots, hamza, diacritics) onto a dedicated marks layer
    so over/under weaving knockouts never clip Arabic dots.
    """
    if not rings:
        return MultiPolygon(), MultiPolygon()

    if is_mark_glyph:
        return MultiPolygon(), _contours_to_multipolygon(rings)

    candidates: list[Polygon] = []
    for ring in rings:
        if len(ring) < 3:
            continue
        poly = Polygon(ring)
        if not poly.is_valid:
            poly = make_valid(poly)
        if poly.is_empty:
            continue
        if isinstance(poly, Polygon):
            if poly.area > 1e-2:
                candidates.append(poly)
        elif hasattr(poly, "geoms"):
            for sub in poly.geoms:
                if isinstance(sub, Polygon) and sub.area > 1e-2:
                    candidates.append(sub)

    if not candidates:
        return MultiPolygon(), MultiPolygon()

    candidates.sort(key=lambda p: p.area, reverse=True)
    n = len(candidates)
    depths = [0] * n
    parents: list[int | None] = [None] * n

    for i in range(n):
        rep = candidates[i].representative_point()
        for j in range(i):
            if candidates[j].area > candidates[i].area and candidates[j].contains(rep):
                depths[i] += 1
                parents[i] = j

    body_shells: list[Polygon] = []
    mark_shells: list[Polygon] = []
    max_dim = upem * 0.34
    max_bbox_area = upem * upem * 0.075

    # Only classify detached marks when there is a larger body shell present
    outer_shells: list[tuple[Polygon, float, float, float]] = []
    for i in range(n):
        if depths[i] % 2 != 0:
            continue
        hole_coords = [
            list(candidates[k].exterior.coords)
            for k in range(i + 1, n)
            if depths[k] == depths[i] + 1 and parents[k] == i
        ]
        p = Polygon(candidates[i].exterior.coords, hole_coords)
        if not p.is_valid:
            p = make_valid(p)
        if p.is_empty:
            continue
        minx, miny, maxx, maxy = p.bounds
        w = maxx - minx
        h = maxy - miny
        bbox_area = w * h
        outer_shells.append((p, w, h, bbox_area))

    if len(outer_shells) <= 1:
        for p, _, _, _ in outer_shells:
            body_shells.append(p)
    else:
        for p, w, h, bbox_area in outer_shells:
            if w < max_dim and h < max_dim and bbox_area < max_bbox_area:
                mark_shells.append(p)
            else:
                body_shells.append(p)
        if not body_shells:
            # Never leave body empty for a non-mark glyph
            body_shells = mark_shells
            mark_shells = []

    body_geom = unary_union(body_shells) if body_shells else MultiPolygon()
    marks_geom = unary_union(mark_shells) if mark_shells else MultiPolygon()
    if not body_geom.is_valid:
        body_geom = make_valid(body_geom)
    if not marks_geom.is_valid:
        marks_geom = make_valid(marks_geom)
    return body_geom, marks_geom


def vectorize_arabic_separated(
    run: ShapedRun,
    font_path: Path,
    curve_steps: int = 12,
) -> tuple[BaseGeometry, BaseGeometry]:
    """Convert an Arabic HarfBuzz ShapedRun into (body_geom, marks_geom) in Y-down space."""
    font = _load_ttfont(str(font_path.resolve()))
    glyph_order = font.getGlyphOrder()

    body_parts: list[BaseGeometry] = []
    mark_parts: list[BaseGeometry] = []
    cursor_x = 0.0
    cursor_y = 0.0

    for g in run.glyphs:
        if 0 <= g.glyph_id < len(glyph_order):
            glyph_name = glyph_order[g.glyph_id]
            rings = _extract_glyph_rings(font, glyph_name, curve_steps=curve_steps)
            if rings:
                is_mark = _is_gdef_mark_glyph(font, glyph_name)
                b_geom, m_geom = _split_body_and_marks(rings, is_mark, run.units_per_em)
                dx = cursor_x + float(g.x_offset)
                dy = cursor_y + float(g.y_offset)
                if not b_geom.is_empty:
                    b_geom = affinity.translate(b_geom, xoff=dx, yoff=dy)
                    b_geom = affinity.scale(b_geom, xfact=1.0, yfact=-1.0, origin=(0.0, 0.0))
                    body_parts.append(b_geom)
                if not m_geom.is_empty:
                    m_geom = affinity.translate(m_geom, xoff=dx, yoff=dy)
                    m_geom = affinity.scale(m_geom, xfact=1.0, yfact=-1.0, origin=(0.0, 0.0))
                    mark_parts.append(m_geom)
        cursor_x += float(g.x_advance)
        cursor_y += float(g.y_advance)

    body_merged = unary_union(body_parts) if body_parts else MultiPolygon()
    marks_merged = unary_union(mark_parts) if mark_parts else MultiPolygon()
    if not body_merged.is_valid:
        body_merged = make_valid(body_merged)
    if not marks_merged.is_valid:
        marks_merged = make_valid(marks_merged)
    return body_merged, marks_merged


def vectorize_shaped_run(run: ShapedRun, font_path: Path, curve_steps: int = 12) -> BaseGeometry:
    """Convert a HarfBuzz ShapedRun into a Y-down Shapely geometry preserving holes."""
    font = _load_ttfont(str(font_path.resolve()))
    glyph_order = font.getGlyphOrder()

    placed: list[BaseGeometry] = []
    cursor_x = 0.0
    cursor_y = 0.0

    for g in run.glyphs:
        if 0 <= g.glyph_id < len(glyph_order):
            glyph_name = glyph_order[g.glyph_id]
            rings = _extract_glyph_rings(font, glyph_name, curve_steps=curve_steps)
            if rings:
                poly = _contours_to_multipolygon(rings)
                if not poly.is_empty:
                    dx = cursor_x + float(g.x_offset)
                    dy = cursor_y + float(g.y_offset)
                    # Shift in font Y-up space, then flip to SVG Y-down space
                    poly = affinity.translate(poly, xoff=dx, yoff=dy)
                    poly = affinity.scale(poly, xfact=1.0, yfact=-1.0, origin=(0.0, 0.0))
                    placed.append(poly)
        cursor_x += float(g.x_advance)
        cursor_y += float(g.y_advance)

    if not placed:
        return MultiPolygon()
    merged = unary_union(placed)
    return make_valid(merged) if not merged.is_valid else merged


def _compute_fit_transform(
    geom: BaseGeometry,
    max_width: float,
    max_height: float,
    center_x: float,
    center_y: float,
) -> tuple[float, float, float, float, float]:
    minx, miny, maxx, maxy = geom.bounds
    gw = max(maxx - minx, 1e-6)
    gh = max(maxy - miny, 1e-6)
    scale = min(max_width / gw, max_height / gh)
    cx = (minx + maxx) * 0.5
    cy = (miny + maxy) * 0.5
    return cx, cy, scale, center_x, center_y


def _apply_fit_transform(
    geom: BaseGeometry,
    params: tuple[float, float, float, float, float],
    rotation_deg: float = 0.0,
) -> BaseGeometry:
    if geom.is_empty:
        return geom
    cx, cy, scale, center_x, center_y = params
    out = affinity.translate(geom, xoff=-cx, yoff=-cy)
    out = affinity.scale(out, xfact=scale, yfact=scale, origin=(0.0, 0.0))
    if rotation_deg != 0.0:
        out = affinity.rotate(out, rotation_deg, origin=(0.0, 0.0))
    return affinity.translate(out, xoff=center_x, yoff=center_y)


def _fit_and_center(
    geom: BaseGeometry,
    max_width: float,
    max_height: float,
    center_x: float,
    center_y: float,
    rotation_deg: float = 0.0,
) -> BaseGeometry:
    if geom.is_empty:
        return geom
    params = _compute_fit_transform(geom, max_width, max_height, center_x, center_y)
    return _apply_fit_transform(geom, params, rotation_deg=rotation_deg)


def normalize_and_compose_with_marks(
    arabic_body: BaseGeometry,
    arabic_marks: BaseGeometry,
    english_geom: BaseGeometry,
    style_id: str,
    canvas_size: float = 1000.0,
) -> tuple[BaseGeometry, BaseGeometry, BaseGeometry]:
    """Scale and position Arabic body + detached marks together against English geometry."""
    mid = canvas_size * 0.5
    norm = style_id.lower().strip()
    ar_union = unary_union([g for g in (arabic_body, arabic_marks) if not g.is_empty])

    if norm in ("kufic-lattice-lock", "kufic lattice lock"):
        ar_max_w, ar_max_h, ar_cy = 650.0, 310.0, mid - 12.0
        en_max_w, en_max_h, en_cy, en_rot = 680.0, 175.0, mid + 14.0, -5.0
    elif norm in (
        "concentric-medallion-weave",
        "concentric medallion weave",
        "astrolabe-arc-cross-weave",
        "astrolabe arc cross-weave",
    ):
        ar_max_w, ar_max_h, ar_cy = 610.0, 290.0, mid - 24.0
        en_max_w, en_max_h, en_cy, en_rot = 620.0, 165.0, mid + 32.0, 0.0
    elif norm in ("none", "clean-wallpaper", "clean wallpaper"):
        ar_max_w, ar_max_h, ar_cy = 720.0, 340.0, mid - 18.0
        en_max_w, en_max_h, en_cy, en_rot = 740.0, 195.0, mid + 24.0, 0.0
    else:
        ar_max_w, ar_max_h, ar_cy = 650.0, 300.0, mid - 18.0
        en_max_w, en_max_h, en_cy, en_rot = 690.0, 180.0, mid + 24.0, 0.0

    if not ar_union.is_empty:
        params = _compute_fit_transform(ar_union, ar_max_w, ar_max_h, mid, ar_cy)
        ar_body_out = _apply_fit_transform(arabic_body, params)
        ar_marks_out = _apply_fit_transform(arabic_marks, params)
    else:
        ar_body_out, ar_marks_out = arabic_body, arabic_marks

    en_out = _fit_and_center(english_geom, en_max_w, en_max_h, mid, en_cy, rotation_deg=en_rot)
    return ar_body_out, ar_marks_out, en_out


def normalize_and_compose(
    arabic_geom: BaseGeometry,
    english_geom: BaseGeometry,
    style_id: str,
    canvas_size: float = 1000.0,
) -> tuple[BaseGeometry, BaseGeometry]:
    """Scale and position Arabic and English vector geometries so strokes genuinely overlap."""
    mid = canvas_size * 0.5
    norm = style_id.lower().strip()

    if norm in ("kufic-lattice-lock", "kufic lattice lock"):
        ar = _fit_and_center(arabic_geom, 650.0, 310.0, mid, mid - 12.0)
        en = _fit_and_center(english_geom, 680.0, 175.0, mid, mid + 14.0, rotation_deg=-5.0)
    elif norm in (
        "concentric-medallion-weave",
        "concentric medallion weave",
        "astrolabe-arc-cross-weave",
        "astrolabe arc cross-weave",
    ):
        ar = _fit_and_center(arabic_geom, 610.0, 290.0, mid, mid - 24.0)
        en = _fit_and_center(english_geom, 620.0, 165.0, mid, mid + 32.0)
    else:
        # Octagonal Halo Braid / Horizon Ribbon Interlock (default)
        ar = _fit_and_center(arabic_geom, 650.0, 300.0, mid, mid - 18.0)
        en = _fit_and_center(english_geom, 690.0, 180.0, mid, mid + 24.0)

    return ar, en
