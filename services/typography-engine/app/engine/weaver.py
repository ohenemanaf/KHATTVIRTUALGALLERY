"""Geometric intersection detection, over/under knockout weaving, and canonical SVG assembly."""

from dataclasses import dataclass
from typing import Literal

from shapely import make_valid
from shapely.geometry import MultiPolygon, Polygon
from shapely.geometry.base import BaseGeometry
from shapely.ops import unary_union

WeaveRhythm = Literal["alternating", "arabic-over", "english-over"]


@dataclass
class WeaveResult:
    svg: str
    intersection_count: int
    raw_intersection_area: float
    woven_intersection_area: float
    arabic_geom: BaseGeometry
    english_geom: BaseGeometry


def _iter_polygons(geom: BaseGeometry) -> list[Polygon]:
    if geom.is_empty:
        return []
    if isinstance(geom, Polygon):
        return [geom] if geom.area > 1e-2 else []
    if hasattr(geom, "geoms"):
        polys: list[Polygon] = []
        for sub in geom.geoms:
            polys.extend(_iter_polygons(sub))
        return polys
    return []


def weave_geometries(
    arabic_geom: BaseGeometry,
    english_geom: BaseGeometry,
    weave_gap: float = 7.0,
    rhythm: WeaveRhythm = "alternating",
) -> tuple[BaseGeometry, BaseGeometry, int, float, float]:
    """Perform true geometric over/under knockout weaving at crossing regions.

    Returns:
        (arabic_final, english_final, intersection_count, raw_area, woven_area)
    """
    ar = make_valid(arabic_geom) if not arabic_geom.is_valid else arabic_geom
    en = make_valid(english_geom) if not english_geom.is_valid else english_geom

    if ar.is_empty or en.is_empty:
        return ar, en, 0, 0.0, 0.0

    raw_cross = make_valid(ar.intersection(en))
    raw_area = float(raw_cross.area)
    if raw_cross.is_empty or raw_area < 1.0:
        return ar, en, 0, raw_area, raw_area

    # Group tiny adjacent fragments of the same crossing into coherent weaving zones
    zone_union = unary_union(raw_cross.buffer(max(weave_gap * 1.15, 6.0)))
    zones = _iter_polygons(zone_union)
    zones.sort(key=lambda z: (z.centroid.x, z.centroid.y))

    arabic_cutouts: list[BaseGeometry] = []
    english_cutouts: list[BaseGeometry] = []

    for idx, zone in enumerate(zones):
        if rhythm == "arabic-over":
            arabic_on_top = True
        elif rhythm == "english-over":
            arabic_on_top = False
        else:
            arabic_on_top = idx % 2 == 0

        local_region = zone.buffer(weave_gap * 2.1, join_style="round")
        if arabic_on_top:
            halo = ar.buffer(weave_gap, join_style="round").intersection(local_region)
            if not halo.is_empty:
                english_cutouts.append(halo)
        else:
            halo = en.buffer(weave_gap, join_style="round").intersection(local_region)
            if not halo.is_empty:
                arabic_cutouts.append(halo)

    ar_final = make_valid(ar.difference(unary_union(arabic_cutouts))) if arabic_cutouts else ar
    en_final = make_valid(en.difference(unary_union(english_cutouts))) if english_cutouts else en
    woven_area = float(ar_final.intersection(en_final).area) if (not ar_final.is_empty and not en_final.is_empty) else 0.0

    return ar_final, en_final, len(zones), raw_area, woven_area


def _ring_to_d(coords: list[tuple[float, ...]]) -> str:
    if len(coords) < 3:
        return ""
    pts = [f"{c[0]:.1f},{c[1]:.1f}" for c in coords[:-1]]
    return "M" + "L".join(pts) + "Z"


def geometry_to_svg_path(geom: BaseGeometry) -> str:
    """Serialize a Shapely geometry (with exterior & interior hole rings) into an SVG path d string."""
    parts: list[str] = []
    for poly in _iter_polygons(geom):
        ext = _ring_to_d(list(poly.exterior.coords))
        if ext:
            parts.append(ext)
        for interior in poly.interiors:
            hole = _ring_to_d(list(interior.coords))
            if hole:
                parts.append(hole)
    return " ".join(parts)


def _geometric_frame_svg(weaving_style: str, accent: str) -> str:
    key = weaving_style.lower().strip()
    if "kufic" in key:
        return (
            f'<g stroke="{accent}" stroke-width="2.5" fill="none" opacity="0.34">'
            f'<polygon points="500,115 885,500 500,885 115,500"/>'
            f'<rect x="235" y="235" width="530" height="530"/>'
            f"</g>"
        )
    if "concentric" in key:
        return (
            f'<g stroke="{accent}" stroke-width="2.5" fill="none" opacity="0.38">'
            f'<circle cx="500" cy="500" r="375"/>'
            f'<circle cx="500" cy="500" r="300" stroke-width="1.4"/>'
            f"</g>"
        )
    if "horizon" in key:
        return (
            f'<g stroke="{accent}" stroke-width="2.6" fill="none" opacity="0.38">'
            f'<line x1="110" y1="500" x2="890" y2="500"/>'
            f'<circle cx="500" cy="500" r="335" stroke-width="1.5"/>'
            f"</g>"
        )
    if "astrolabe" in key:
        return (
            f'<g stroke="{accent}" stroke-width="2" fill="none" opacity="0.38">'
            f'<circle cx="500" cy="500" r="375"/>'
            f'<circle cx="500" cy="500" r="265"/>'
            f'<line x1="125" y1="500" x2="875" y2="500"/>'
            f'<line x1="500" y1="125" x2="500" y2="875"/>'
            f"</g>"
        )
    # Default: Octagonal Halo Braid
    return (
        f'<g stroke="{accent}" stroke-width="2.2" fill="none" opacity="0.34">'
        f'<rect x="195" y="195" width="610" height="610"/>'
        f'<rect x="195" y="195" width="610" height="610" transform="rotate(45 500 500)"/>'
        f'<circle cx="500" cy="500" r="365"/>'
        f"</g>"
    )


def compose_artwork_svg(
    arabic_geom: BaseGeometry,
    english_geom: BaseGeometry,
    weaving_style: str,
    background: str,
    arabic_fill: str,
    english_fill: str,
    accent: str | None = None,
    weave_gap: float = 7.0,
    rhythm: WeaveRhythm = "alternating",
) -> WeaveResult:
    """Weave Arabic and English vector geometries and emit canonical layered SVG."""
    ar_woven, en_woven, count, raw_area, woven_area = weave_geometries(
        arabic_geom,
        english_geom,
        weave_gap=weave_gap,
        rhythm=rhythm,
    )

    ar_d = geometry_to_svg_path(ar_woven)
    en_d = geometry_to_svg_path(en_woven)
    frame = _geometric_frame_svg(weaving_style, accent or arabic_fill)

    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">'
        f'<g id="background-layer"><rect width="1000" height="1000" fill="{background}"/></g>'
        f'<g id="geometry-layer">{frame}</g>'
        f'<g id="english-layer"><path d="{en_d}" fill="{english_fill}" fill-rule="evenodd"/></g>'
        f'<g id="arabic-layer"><path d="{ar_d}" fill="{arabic_fill}" fill-rule="evenodd"/></g>'
        "</svg>"
    )

    return WeaveResult(
        svg=svg,
        intersection_count=count,
        raw_intersection_area=raw_area,
        woven_intersection_area=woven_area,
        arabic_geom=ar_woven,
        english_geom=en_woven,
    )
