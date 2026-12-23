"""OpenType text shaping via HarfBuzz (uharfbuzz)."""

from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Literal

import uharfbuzz as hb


@dataclass(frozen=True)
class ShapedGlyph:
    glyph_id: int
    x_offset: int
    y_offset: int
    x_advance: int
    y_advance: int
    cluster: int


@dataclass(frozen=True)
class ShapedRun:
    glyphs: list[ShapedGlyph]
    units_per_em: int
    total_advance: int


@lru_cache(maxsize=8)
def _load_hb_font(font_path_str: str) -> tuple[hb.Font, int]:
    blob = hb.Blob.from_file_path(font_path_str)
    face = hb.Face(blob)
    font = hb.Font(face)
    upem = int(face.upem)
    font.scale = (upem, upem)
    return font, upem


def shape_text(
    text: str,
    font_path: Path,
    direction: Literal["rtl", "ltr"],
    script: str,
    language: str,
) -> ShapedRun:
    """Shape a Unicode text run using HarfBuzz OpenType shaping tables.

    Handles Arabic contextual forms (isolated/initial/medial/final), ligatures
    (e.g. Lam-Alif), diacritic positioning, and Latin kerning.
    """
    font, upem = _load_hb_font(str(font_path.resolve()))
    buf = hb.Buffer()
    buf.add_str(text)
    buf.direction = direction
    buf.script = script
    buf.language = language

    features: dict[str, bool] = {"liga": True, "kern": True}
    if script == "Arab":
        features.update({"init": True, "medi": True, "fina": True, "isol": True, "rlig": True, "calt": True})

    hb.shape(font, buf, features)

    infos = buf.glyph_infos
    positions = buf.glyph_positions
    glyphs: list[ShapedGlyph] = []
    total_advance = 0
    for info, pos in zip(infos, positions):
        glyphs.append(
            ShapedGlyph(
                glyph_id=int(info.codepoint),
                x_offset=int(pos.x_offset),
                y_offset=int(pos.y_offset),
                x_advance=int(pos.x_advance),
                y_advance=int(pos.y_advance),
                cluster=int(info.cluster),
            )
        )
        total_advance += int(pos.x_advance)

    return ShapedRun(glyphs=glyphs, units_per_em=upem, total_advance=total_advance)
