"""OpenType text shaping via HarfBuzz (uharfbuzz)."""

import math
import re
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Literal

import uharfbuzz as hb

NON_LEFT_JOINING = frozenset({
    "ا", "أ", "إ", "آ", "د", "ذ", "ر", "ز", "و", "ؤ", "ة", "ى", "ء",
})
_ARABIC_LETTER_RE = re.compile(r"[\u0621-\u064A]")


def apply_kashida(arabic_text: str, percent: int) -> str:
    """Insert calligraphic Kashida (tatweel U+0640) at valid Arabic joining points.

    Ported from Khatt Studio's elongation engine: distributes tatweels across
    the first and last valid joining pairs (68%/32% split when 2+ joints exist).
    """
    clean = re.sub(r"ـ+", "", (arabic_text or "")).strip()
    count = round((max(0, min(100, percent)) / 100.0) * 9)
    if not clean or count <= 0:
        return clean

    words_out: list[str] = []
    for word in clean.split():
        chars = list(word)
        valid_joints: list[int] = []
        for i in range(len(chars) - 1):
            curr = chars[i]
            nxt = chars[i + 1]
            if (
                _ARABIC_LETTER_RE.match(curr)
                and _ARABIC_LETTER_RE.match(nxt)
                and curr not in NON_LEFT_JOINING
            ):
                valid_joints.append(i)
        if not valid_joints:
            words_out.append(word)
            continue

        main_joint = valid_joints[0]
        second_joint = valid_joints[-1] if len(valid_joints) > 1 else -1
        main_len = math.ceil(count * 0.68) if second_joint != -1 else count
        second_len = math.floor(count * 0.32) if second_joint != -1 else 0

        pieces: list[str] = []
        for i, ch in enumerate(chars):
            pieces.append(ch)
            if i == main_joint and main_len > 0:
                pieces.append("ـ" * main_len)
            elif i == second_joint and second_len > 0:
                pieces.append("ـ" * second_len)
        words_out.append("".join(pieces))

    return " ".join(words_out)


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
