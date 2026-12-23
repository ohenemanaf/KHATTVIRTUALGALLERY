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


def _hex_luminance(hex_color: str) -> float:
    clean = (hex_color or "#ffffff").strip().lstrip("#")
    if len(clean) == 3:
        clean = "".join(c * 2 for c in clean)
    try:
        r = int(clean[0:2], 16) / 255.0
        g = int(clean[2:4], 16) / 255.0
        b = int(clean[4:6], 16) / 255.0
    except ValueError:
        return 1.0
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def _ink_defs_and_fill(ink_style: str, arabic_fill: str) -> tuple[str, str]:
    style = (ink_style or "flat").lower().strip()
    if style == "gold-leaf":
        stops = (
            '<stop offset="0%" stop-color="#F5DF89"/>'
            '<stop offset="28%" stop-color="#C8922A"/>'
            '<stop offset="52%" stop-color="#7B520E"/>'
            '<stop offset="76%" stop-color="#E4BE55"/>'
            '<stop offset="100%" stop-color="#986917"/>'
        )
    elif style == "rose-gold":
        stops = (
            '<stop offset="0%" stop-color="#F7D2C8"/>'
            '<stop offset="30%" stop-color="#D58C7D"/>'
            '<stop offset="56%" stop-color="#8D4942"/>'
            '<stop offset="80%" stop-color="#ECC0B4"/>'
            '<stop offset="100%" stop-color="#A65B52"/>'
        )
    elif style == "silver-foil":
        stops = (
            '<stop offset="0%" stop-color="#F8FAFC"/>'
            '<stop offset="28%" stop-color="#CBD5E1"/>'
            '<stop offset="52%" stop-color="#64748B"/>'
            '<stop offset="76%" stop-color="#E2E8F0"/>'
            '<stop offset="100%" stop-color="#94A3B8"/>'
        )
    else:
        return "", arabic_fill

    grad_def = (
        '<linearGradient id="arabic-ink-grad" x1="15%" y1="10%" x2="85%" y2="90%">'
        f"{stops}"
        "</linearGradient>"
    )
    return grad_def, "url(#arabic-ink-grad)"


def _watermark_defs_and_rect(watermark: str, background: str) -> tuple[str, str]:
    style = (watermark or "none").lower().strip()
    if style == "none":
        return "", ""

    is_light = _hex_luminance(background) > 0.55
    stroke = "rgba(15,23,42,0.055)" if is_light else "rgba(255,255,255,0.075)"
    fill_dot = "rgba(15,23,42,0.04)" if is_light else "rgba(255,255,255,0.055)"

    if style == "arabesque":
        # 8-pointed Khatam rosette star + inner jewel circle
        tile_body = (
            f'<polygon points="70,31 76,54 98,42 86,64 109,70 86,76 98,98 76,86 '
            f'70,109 64,86 42,98 54,76 31,70 54,64 42,42 64,54" '
            f'fill="none" stroke="{stroke}" stroke-width="1.4"/>'
            f'<circle cx="70" cy="70" r="8" fill="none" stroke="{stroke}" stroke-width="1.2"/>'
        )
    elif style == "islamic":
        # Dual rotated squares + enclosing circle
        tile_body = (
            f'<rect x="42" y="42" width="56" height="56" fill="none" stroke="{stroke}" stroke-width="1.4"/>'
            f'<rect x="42" y="42" width="56" height="56" transform="rotate(45 70 70)" fill="none" stroke="{stroke}" stroke-width="1.4"/>'
            f'<circle cx="70" cy="70" r="56" fill="none" stroke="{stroke}" stroke-width="1.1"/>'
        )
    elif style == "starfield":
        # 8-point celestial star lattice
        tile_body = (
            f'<path d="M70,46 L73,67 L94,70 L73,73 L70,94 L67,73 L46,70 L67,67 Z" '
            f'fill="none" stroke="{stroke}" stroke-width="1.3"/>'
            f'<circle cx="70" cy="70" r="2.2" fill="{fill_dot}"/>'
            f'<path d="M0,0 L2,10 L12,12 M140,0 L138,10 L128,12 M0,140 L2,130 L12,128 M140,140 L138,130 L128,128" '
            f'fill="none" stroke="{stroke}" stroke-width="1"/>'
        )
    else:
        return "", ""

    pat_def = (
        '<pattern id="bg-watermark" width="140" height="140" patternUnits="userSpaceOnUse">'
        f"{tile_body}"
        "</pattern>"
    )
    rect = '<rect width="1000" height="1000" fill="url(#bg-watermark)"/>'
    return pat_def, rect


def _geometric_frame_svg(weaving_style: str, accent: str) -> str:
    key = weaving_style.lower().strip()
    if key in ("none", "clean wallpaper", "clean-wallpaper", "wallpaper"):
        return ""
    if "mihrab" in key:
        return (
            f'<g fill="none" stroke="{accent}" stroke-linejoin="round">'
            '<path d="M75,925 L75,390 Q75,180 500,72 Q925,180 925,390 L925,925 Z" stroke-width="2.4" opacity="0.34"/>'
            '<path d="M98,902 L98,398 Q98,204 500,100 Q902,204 902,398 L902,902 Z" stroke-width="1.4" opacity="0.2"/>'
            f'<polygon points="500,56 510,72 500,88 490,72" fill="{accent}" stroke="none" opacity="0.34"/>'
            "</g>"
        )
    if "hairline" in key:
        return (
            f'<g fill="none" stroke="{accent}">'
            '<rect x="65" y="65" width="870" height="870" stroke-width="2.2" opacity="0.3"/>'
            '<rect x="85" y="85" width="830" height="830" stroke-width="1.3" opacity="0.18"/>'
            f'<polygon points="65,55 75,65 65,75 55,65" fill="{accent}" stroke="none" opacity="0.32"/>'
            f'<polygon points="935,55 945,65 935,75 925,65" fill="{accent}" stroke="none" opacity="0.32"/>'
            f'<polygon points="65,925 75,935 65,945 55,935" fill="{accent}" stroke="none" opacity="0.32"/>'
            f'<polygon points="935,925 945,935 935,945 925,935" fill="{accent}" stroke="none" opacity="0.32"/>'
            "</g>"
        )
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
    arabic_marks_geom: BaseGeometry | None = None,
    ink_style: str = "flat",
    watermark: str = "none",
) -> WeaveResult:
    """Weave Arabic body and English vector geometries and emit canonical layered SVG.

    When ``arabic_marks_geom`` is supplied, detached Arabic dots and diacritics
    are placed on a dedicated final foreground layer so knockouts never clip them.
    """
    ar_woven, en_woven, count, raw_area, woven_area = weave_geometries(
        arabic_geom,
        english_geom,
        weave_gap=weave_gap,
        rhythm=rhythm,
    )

    ar_d = geometry_to_svg_path(ar_woven)
    en_d = geometry_to_svg_path(en_woven)
    frame = _geometric_frame_svg(weaving_style, accent or arabic_fill)

    ink_def, resolved_ar_fill = _ink_defs_and_fill(ink_style, arabic_fill)
    wm_def, wm_rect = _watermark_defs_and_rect(watermark, background)
    defs_inner = f"{ink_def}{wm_def}"
    defs_block = f"<defs>{defs_inner}</defs>" if defs_inner else ""

    marks_layer = ""
    ar_combined = ar_woven
    if arabic_marks_geom is not None and not arabic_marks_geom.is_empty:
        marks_d = geometry_to_svg_path(arabic_marks_geom)
        if marks_d:
            marks_layer = (
                f'<g id="arabic-dots-and-marks">'
                f'<path d="{marks_d}" fill="{resolved_ar_fill}" fill-rule="evenodd"/>'
                f"</g>"
            )
            ar_combined = make_valid(unary_union([ar_woven, arabic_marks_geom]))

    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">'
        f"{defs_block}"
        f'<g id="background-layer"><rect width="1000" height="1000" fill="{background}"/>{wm_rect}</g>'
        f'<g id="geometry-layer">{frame}</g>'
        f'<g id="english-layer"><path d="{en_d}" fill="{english_fill}" fill-rule="evenodd"/></g>'
        f'<g id="arabic-layer"><path d="{ar_d}" fill="{resolved_ar_fill}" fill-rule="evenodd"/></g>'
        f"{marks_layer}"
        "</svg>"
    )

    return WeaveResult(
        svg=svg,
        intersection_count=count,
        raw_intersection_area=raw_area,
        woven_intersection_area=woven_area,
        arabic_geom=ar_combined,
        english_geom=en_woven,
    )
