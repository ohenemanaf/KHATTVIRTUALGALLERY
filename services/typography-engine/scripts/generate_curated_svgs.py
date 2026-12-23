"""Generates real HarfBuzz + FontTools + Shapely interwoven SVGs for all 10 curated artworks.

Uses Khatt Studio's signature wallpaper palettes, full SIL OFL font pairings
(Amiri Bold + Montserrat ExtraBold / Bebas Neue / Playfair Display Black),
calligraphic Kashida elongation, and detached-dot foreground protection.
"""

import json
import sys
from pathlib import Path

SERVICE_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = SERVICE_ROOT.parents[1]
sys.path.insert(0, str(SERVICE_ROOT))

from app.main import _run_weave_pipeline
from app.schemas import PaletteModel, WeaveRequest

CURATED_SPECS = [
    {
        "id": "art_entrance_01",
        "ar": "ليلى",
        "en": "LAYLA",
        "weavingStyle": "Octagonal Halo Braid",
        "englishFont": "montserrat",
        "kashida": 35,
        "palette": {"background": "#11141C", "arabicFill": "#E6B856", "englishFill": "#D8DEEA", "accent": "#E6B856"},
    },
    {
        "id": "art_turquoise_01",
        "ar": "طارق",
        "en": "TARIQ",
        "weavingStyle": "Kufic Lattice Lock",
        "englishFont": "bebas-neue",
        "kashida": 40,
        "palette": {"background": "#C4DFCE", "arabicFill": "#149E72", "englishFill": "#111111", "accent": "#149E72"},
    },
    {
        "id": "art_gold_01",
        "ar": "آمنة",
        "en": "AMINA",
        "weavingStyle": "Concentric Medallion Weave",
        "englishFont": "playfair-display",
        "kashida": 35,
        "palette": {"background": "#EDE3CF", "arabicFill": "#8A5E14", "englishFill": "#5C4A2C", "accent": "#8A5E14"},
    },
    {
        "id": "art_typography_01",
        "ar": "زيد",
        "en": "ZAYD",
        "weavingStyle": "Horizon Ribbon Interlock",
        "englishFont": "bebas-neue",
        "kashida": 30,
        "palette": {"background": "#879B77", "arabicFill": "#3B4823", "englishFill": "#F4F1DE", "accent": "#3B4823"},
    },
    {
        "id": "art_ivory_01",
        "ar": "نور",
        "en": "NOOR",
        "weavingStyle": "Clean Wallpaper",
        "englishFont": "montserrat",
        "kashida": 55,
        "palette": {"background": "#F7E8DE", "arabicFill": "#9E1919", "englishFill": "#E2AD42", "accent": "#9E1919"},
    },
    {
        "id": "art_night_01",
        "ar": "عمر",
        "en": "OMAR",
        "weavingStyle": "Astrolabe Arc Cross-Weave",
        "englishFont": "playfair-display",
        "kashida": 40,
        "palette": {"background": "#141D47", "arabicFill": "#FFFFFF", "englishFill": "#6A84C8", "accent": "#6A84C8"},
    },
    {
        "id": "art_west_02",
        "ar": "سلام",
        "en": "SALAM",
        "weavingStyle": "Clean Wallpaper",
        "englishFont": "montserrat",
        "kashida": 45,
        "palette": {"background": "#B8D4E3", "arabicFill": "#FFFFFF", "englishFill": "#111111", "accent": "#467198"},
    },
    {
        "id": "art_east_02",
        "ar": "يوسف",
        "en": "YUSUF",
        "weavingStyle": "Kufic Lattice Lock",
        "englishFont": "bebas-neue",
        "kashida": 40,
        "palette": {"background": "#B5A88F", "arabicFill": "#FFFFFF", "englishFill": "#121212", "accent": "#493E34"},
    },
    {
        "id": "art_courtyard_01",
        "ar": "مريم",
        "en": "MARIAM",
        "weavingStyle": "Concentric Medallion Weave",
        "englishFont": "playfair-display",
        "kashida": 45,
        "palette": {"background": "#EBE6DD", "arabicFill": "#493E34", "englishFill": "#7D7463", "accent": "#7D7463"},
    },
    {
        "id": "art_courtyard_02",
        "ar": "خالد",
        "en": "KHALID",
        "weavingStyle": "Octagonal Halo Braid",
        "englishFont": "montserrat",
        "kashida": 40,
        "palette": {"background": "#E7D6B5", "arabicFill": "#141414", "englishFill": "#8F7850", "accent": "#8F7850"},
    },
]

OUT_PATH = REPO_ROOT / "apps" / "gallery" / "src" / "data" / "curatedWovenSvgs.json"


def main() -> None:
    output: dict[str, dict[str, object]] = {}
    for spec in CURATED_SPECS:
        req = WeaveRequest(
            arabicText=spec["ar"],
            englishText=spec["en"],
            weavingStyle=spec["weavingStyle"],
            englishFont=spec["englishFont"],
            kashida=spec["kashida"],
            weaveGap=7.5,
            rhythm="alternating",
            palette=PaletteModel(**spec["palette"]),
        )
        result, ar_count, en_count, en_label = _run_weave_pipeline(req)
        has_marks = 'id="arabic-dots-and-marks"' in result.svg
        output[spec["id"]] = {
            "svg": result.svg,
            "intersectionCount": result.intersection_count,
        }
        print(
            f"{spec['id']:18s} | {spec['en']:6s} ({en_label:16s}) × {spec['ar']} ({ar_count}) | "
            f"cross={result.intersection_count:2d} | marks={str(has_marks):5s} | "
            f"woven={result.woven_intersection_area:4.1f} | svg={len(result.svg):,} B"
        )

    OUT_PATH.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nWrote {OUT_PATH} ({OUT_PATH.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
