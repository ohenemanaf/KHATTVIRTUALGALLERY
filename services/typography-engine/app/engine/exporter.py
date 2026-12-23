"""Windows-safe SVG & supersampled PNG export using Pillow (no native Cairo DLL required)."""

from io import BytesIO
from PIL import Image, ImageDraw
from shapely.geometry import Polygon
from shapely.geometry.base import BaseGeometry


def _hex_to_rgb(hex_color: str, fallback: tuple[int, int, int] = (255, 255, 255)) -> tuple[int, int, int]:
    cleaned = hex_color.strip().lstrip("#")
    if len(cleaned) == 3:
        cleaned = "".join(c * 2 for c in cleaned)
    if len(cleaned) != 6:
        return fallback
    try:
        return (int(cleaned[0:2], 16), int(cleaned[2:4], 16), int(cleaned[4:6], 16))
    except ValueError:
        return fallback


def _draw_geometry(
    draw: ImageDraw.ImageDraw,
    geom: BaseGeometry,
    fill_rgb: tuple[int, int, int],
    bg_rgb: tuple[int, int, int],
    scale: float,
) -> None:
    if geom.is_empty:
        return
    polys: list[Polygon] = []
    if isinstance(geom, Polygon):
        polys = [geom]
    elif hasattr(geom, "geoms"):
        for g in geom.geoms:
            if isinstance(g, Polygon):
                polys.append(g)

    for poly in polys:
        ext = [(x * scale, y * scale) for x, y in poly.exterior.coords]
        if len(ext) >= 3:
            draw.polygon(ext, fill=fill_rgb)
        for interior in poly.interiors:
            hole = [(x * scale, y * scale) for x, y in interior.coords]
            if len(hole) >= 3:
                draw.polygon(hole, fill=bg_rgb)


def export_png_bytes(
    arabic_geom: BaseGeometry,
    english_geom: BaseGeometry,
    background: str,
    arabic_fill: str,
    english_fill: str,
    size: int = 1000,
) -> bytes:
    """Render woven Shapely geometries to a 2x supersampled anti-aliased PNG."""
    ss = 2
    hi_size = size * ss
    scale = hi_size / 1000.0
    bg_rgb = _hex_to_rgb(background, (18, 21, 28))
    ar_rgb = _hex_to_rgb(arabic_fill, (212, 175, 55))
    en_rgb = _hex_to_rgb(english_fill, (244, 241, 234))

    img = Image.new("RGB", (hi_size, hi_size), bg_rgb)
    draw = ImageDraw.Draw(img)
    _draw_geometry(draw, english_geom, en_rgb, bg_rgb, scale)
    _draw_geometry(draw, arabic_geom, ar_rgb, bg_rgb, scale)

    final_img = img.resize((size, size), Image.Resampling.LANCZOS)
    buf = BytesIO()
    final_img.save(buf, format="PNG")
    return buf.getvalue()
